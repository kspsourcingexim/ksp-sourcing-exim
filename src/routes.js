// src/routes.js — all /api routes. JSON only, server-side validation.
// Owner-only routes enforce is_owner server-side (never trust the client).
// bKash/Rocket payment text is returned ONLY to the buyer who created a
// booking or a message pack — never on the public settings endpoint.
// Posting is FREE; chat is $2 per 5-message pack; video is $5, no time limit.
'use strict';

const express = require('express');
const crypto = require('crypto');
const db = require('./db');
const verify = require('./verify');
const { hashPassword, verifyPassword, newToken, requireAuth, requireOwner } = require('./auth');

const router = express.Router();

// Express 4 does not forward rejected promises from async handlers, so
// wrap the final handler of every route to send rejections to next(err).
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
for (const m of ['get', 'post', 'put', 'delete', 'patch']) {
  const orig = router[m].bind(router);
  router[m] = (routePath, ...handlers) => {
    const i = handlers.length - 1;
    if (typeof handlers[i] === 'function') handlers[i] = ah(handlers[i]);
    return orig(routePath, ...handlers);
  };
}

const CATEGORIES = [
  'Garments & Textiles', 'Jute & Eco Handicrafts', 'Leather & Footwear',
  'Agro & Processed Food', 'Frozen Fish & Seafood', 'Plastic & Ceramic',
  'IT & Digital Services',
];

function isEmail(s) { return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }
function isNonEmpty(s) { return typeof s === 'string' && s.trim().length > 0; }
// Normalize a phone number to international form: strip spaces, dashes,
// parentheses and dots, then require "+" followed by 7–15 digits.
// Returns the normalized number, '' for an empty value, or null if invalid.
function normalizePhone(s) {
  if (typeof s !== 'string') return '';
  const cleaned = s.replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  return /^\+[0-9]{7,15}$/.test(cleaned) ? cleaned : null;
}
function code(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}
function paymentInstructions(settings, paymentCode) {
  return {
    payment_code: paymentCode,
    bkash_instructions: settings.bkash_instructions || '',
    rocket_instructions: settings.rocket_instructions || '',
    card_instructions: settings.card_instructions || '',
  };
}
function bookingShape(b) {
  const remaining = b.kind === 'chat'
    ? Math.max(0, (b.msg_allowance || 0) - (b.msg_used || 0)) : null;
  return {
    id: b.id, meeting_code: b.meeting_code, listing_id: b.listing_id,
    buyer_id: b.buyer_id, seller_id: b.seller_id, kind: b.kind,
    fee_cents: b.fee_cents, status: b.status,
    transaction_id: b.transaction_id || '', created_at: b.created_at,
    messages_allowance: b.kind === 'chat' ? (b.msg_allowance || 0) : null,
    messages_used: b.kind === 'chat' ? (b.msg_used || 0) : null,
    messages_remaining: remaining,
  };
}

// ------------------------------------------------------------------ health --
router.get('/health', async (_req, res) => res.json({ ok: true }));

// ------------------------------------------------------- public app config --
// Only non-secret values: whether email/phone verification is set up and
// the Firebase web config (the API key identifies the project; it is not
// a secret). The service account key and Gmail password never leave here.
router.get('/config', async (_req, res) => {
  res.json({
    email_configured: verify.emailConfigured(),
    phone_configured: verify.phoneConfigured(),
    firebase: verify.firebaseWebConfig(),
  });
});

// ------------------------------------------------------------- verification --
// Email: 6-digit code by email (free Gmail SMTP). 10-minute expiry,
// 60-second resend cooldown, max 5 attempts per code.
const EMAIL_CODE_TTL_MS = 10 * 60 * 1000;
const EMAIL_RESEND_MS = 60 * 1000;
const EMAIL_MAX_ATTEMPTS = 5;

router.post('/verify/email/send', requireAuth, async (req, res) => {
  if (req.user.email_verified) return res.json({ already_verified: true, user: req.user });
  if (!verify.emailConfigured()) {
    return res.status(503).json({
      not_configured: true,
      error: 'Email verification is not set up yet. The owner needs to add the email settings first.',
    });
  }
  const latest = await db.getLatestEmailCode.get(req.user.id);
  if (latest) {
    // SQLite stores created_at as "YYYY-MM-DD HH:MM:SS" (UTC).
    const createdMs = new Date(latest.created_at.replace(' ', 'T') + 'Z').getTime();
    const age = Date.now() - createdMs;
    if (age < EMAIL_RESEND_MS) {
      return res.status(429).json({
        error: `Please wait ${Math.ceil((EMAIL_RESEND_MS - age) / 1000)} seconds before asking for a new code.`,
        retry_after_seconds: Math.ceil((EMAIL_RESEND_MS - age) / 1000),
      });
    }
  }
  const code = verify.newEmailCode();
  const salt = crypto.randomBytes(16).toString('hex');
  const expiresAt = new Date(Date.now() + EMAIL_CODE_TTL_MS).toISOString();
  await db.deleteEmailCodes.run(req.user.id);
  await db.insertEmailCode.run(req.user.id, verify.hashEmailCode(code, salt), salt, expiresAt);
  try {
    await verify.sendEmailCode(req.user.email, code);
  } catch (e) {
    await db.deleteEmailCodes.run(req.user.id);
    if (e && e.code === 'EMAIL_NOT_CONFIGURED') {
      return res.status(503).json({ not_configured: true, error: e.message });
    }
    return res.status(500).json({ error: 'Could not send the email. Please try again in a minute.' });
  }
  res.json({ sent: true, expires_in_seconds: EMAIL_CODE_TTL_MS / 1000 });
});

router.post('/verify/email/confirm', requireAuth, async (req, res) => {
  if (req.user.email_verified) return res.json({ verified: true, user: req.user });
  const code = String((req.body || {}).code || '').trim();
  if (!/^[0-9]{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter the 6-digit code from your email.' });
  }
  const row = await db.getLatestEmailCode.get(req.user.id);
  if (!row) return res.status(400).json({ error: 'No code was sent. Please ask for a code first.' });
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.deleteEmailCodes.run(req.user.id);
    return res.status(400).json({ error: 'This code has expired. Please ask for a new one.' });
  }
  if (row.attempts >= EMAIL_MAX_ATTEMPTS) {
    await db.deleteEmailCodes.run(req.user.id);
    return res.status(400).json({ error: 'Too many wrong attempts. Please ask for a new code.' });
  }
  if (!verify.emailCodeMatches(code, row)) {
    await db.incEmailCodeAttempts.run(row.id);
    const left = EMAIL_MAX_ATTEMPTS - (row.attempts + 1);
    return res.status(400).json({
      error: left > 0 ? `Wrong code. ${left} attempt${left === 1 ? '' : 's'} left.` : 'Wrong code. Please ask for a new code.',
    });
  }
  await db.deleteEmailCodes.run(req.user.id);
  await db.setEmailVerified(req.user.id);
  const fresh = await db.publicUser(await db.getUserById.get(req.user.id));
  res.json({ verified: true, user: fresh });
});

// Phone: the client signs in with Firebase Phone Auth (SMS code + reCAPTCHA)
// and sends the Firebase ID token here. The server checks the token with
// firebase-admin and marks the phone verified when the token's phone number
// matches the number on the user's profile (or saves it when the profile
// has no phone yet).
router.post('/verify/phone/confirm', requireAuth, async (req, res) => {
  if (req.user.phone_verified) return res.json({ verified: true, user: req.user });
  const idToken = (req.body || {}).idToken;
  if (typeof idToken !== 'string' || !idToken) {
    return res.status(400).json({ error: 'Phone sign-in token is required.' });
  }
  let phone;
  try {
    phone = await verify.verifyFirebaseIdToken(idToken);
  } catch (e) {
    if (e && e.code === 'PHONE_NOT_CONFIGURED') {
      return res.status(503).json({ not_configured: true, error: e.message });
    }
    if (e && e.code === 'NO_PHONE_IN_TOKEN') {
      return res.status(400).json({ error: e.message });
    }
    return res.status(401).json({ error: 'Phone sign-in could not be checked. Please try again.' });
  }
  const normalized = normalizePhone(phone);
  if (!normalized) return res.status(400).json({ error: 'The verified phone number is not valid.' });
  if (req.user.phone && req.user.phone !== normalized) {
    return res.status(400).json({
      error: 'This phone number does not match the number on your profile. Update your profile first, then verify.',
    });
  }
  if (!req.user.phone) {
    await db.setUserPhone(req.user.id, normalized);
  }
  await db.setPhoneVerified(req.user.id);
  const fresh = await db.publicUser(await db.getUserById.get(req.user.id));
  res.json({ verified: true, user: fresh });
});

// Posting and booking need BOTH email and phone verified (the owner is
// always treated as verified — see db.verificationFlags).
function requireVerified(req, res) {
  if (req.user && req.user.email_verified && req.user.phone_verified) return true;
  res.status(403).json({
    not_verified: true,
    error: 'Please verify your email and phone number first. Open My profile to verify.',
  });
  return false;
}

// -------------------------------------------------------------------- auth --
router.post('/auth/signup', async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!isNonEmpty(name)) return res.status(400).json({ error: 'Name is required.' });
  if (!isEmail(email)) return res.status(400).json({ error: 'A valid email is required.' });
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (role !== 'seller' && role !== 'buyer') {
    return res.status(400).json({ error: "Role must be 'seller' or 'buyer'." });
  }
  const cleanEmail = email.trim().toLowerCase();
  if (await db.getUserByEmail.get(cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  // Never let signup create an owner account.
  const user = await db.createUser({ name: name.trim(), email: cleanEmail, password_hash: hashPassword(password), role, is_owner: 0 });
  const token = newToken();
  await db.createSession(user.id, token);
  res.status(201).json({ token, user });
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const row = await db.getUserByEmail.get(email.trim().toLowerCase());
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password.' });
  }
  const user = await db.publicUser(row);
  const token = newToken();
  await db.createSession(user.id, token);
  res.json({ token, user });
});

router.get('/auth/me', requireAuth, async (req, res) => res.json({ user: req.user }));

router.post('/auth/logout', requireAuth, async (req, res) => {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) await db.deleteSessionByToken(h.slice(7));
  res.json({ ok: true });
});

// ----------------------------------------------------------------- profiles --
// Public profiles list: everyone who filled in a profile, newest first.
// No emails and no phone numbers in the list response (the phone shows
// only on the single profile page).
router.get('/profiles', async (_req, res) => {
  res.json({ profiles: await db.listProfiles() });
});

// Public profile page data: no email, but the phone number is public when
// the user added one. Only owner-approved (live) listings are shown here.
router.get('/users/:id/profile', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid user id.' });
  const row = await db.getUserById.get(id);
  if (!row) return res.status(404).json({ error: 'Profile not found.' });
  res.json({
    profile: await db.publicProfile(row),
    listings: (await db.listApprovedByUser.all(id)).map((l) => {
      const { user_id, payment_code, ...rest } = l;
      return { ...rest, seller_id: user_id };
    }),
  });
});

// Update your own profile (name, photo, address, company, about,
// title, bio, description, phone).
// Photo must be an image data URL (client resizes to max 400px JPEG first),
// at most ~500KB of image data. Phone is optional but, when given, must be
// an international number starting with "+" (7–15 digits).
router.post('/profile', requireAuth, async (req, res) => {
  const b = req.body || {};
  if (!isNonEmpty(b.name)) return res.status(400).json({ error: 'Name is required.' });
  if (b.name.trim().length > 120) return res.status(400).json({ error: 'Name is too long (max 120 characters).' });
  const photo = typeof b.photo === 'string' ? b.photo : '';
  if (photo) {
    if (!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(photo)) {
      return res.status(400).json({ error: 'Photo must be an image (JPEG, PNG, WebP or GIF).' });
    }
    if (photo.length > 700000) {
      return res.status(400).json({ error: 'Photo is too large (max about 500KB).' });
    }
  }
  const phone = normalizePhone(b.phone);
  if (phone === null) {
    return res.status(400).json({ error: 'Phone must be an international number, e.g. +8801XXXXXXXXX.' });
  }
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const updated = await db.updateProfile(req.user.id, {
    name: b.name.trim(),
    photo,
    address: str(b.address, 300),
    company: str(b.company, 120),
    about: str(b.about, 1000),
    title: str(b.title, 120),
    bio: str(b.bio, 500),
    description: str(b.description, 5000),
    phone,
  });
  res.json({ user: updated });
});

// ---------------------------------------------------------------- listings --
router.get('/listings', async (req, res) => {
  const rows = await db.searchApproved({
    q: req.query.q || '', category: req.query.category || '', type: req.query.type || '',
  });
  res.json({ listings: rows });
});

router.get('/listings/mine', requireAuth, async (req, res) => {
  res.json({ listings: await db.listMine.all(req.user.id) });
});

router.post('/listings', requireAuth, async (req, res) => {
  if (!requireVerified(req, res)) return;
  const b = req.body || {};
  if (b.type !== 'offer' && b.type !== 'request') {
    return res.status(400).json({ error: "Type must be 'offer' or 'request'." });
  }
  if (!isNonEmpty(b.category)) return res.status(400).json({ error: 'Category is required.' });
  if (!CATEGORIES.includes(b.category)) {
    return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(', ')}` });
  }
  if (!isNonEmpty(b.title)) return res.status(400).json({ error: 'Title is required.' });
  if (b.title.length > 200) return res.status(400).json({ error: 'Title is too long (max 200 characters).' });
  if (b.price !== undefined && b.price !== null && (typeof b.price !== 'number' || b.price < 0)) {
    return res.status(400).json({ error: 'Price must be a non-negative number.' });
  }
  const settings = await db.getSettings.get();
  // Posting is FREE — no payment instructions, no fee. The listing still
  // starts 'pending' and goes live only after owner approval.
  // Unique payment code; retry on the (very unlikely) collision.
  let listing;
  for (let i = 0; i < 5; i++) {
    try {
      listing = await db.createListing({
        user_id: req.user.id, type: b.type, category: b.category,
        title: b.title.trim(), description: (b.description || '').slice(0, 5000),
        quantity: String(b.quantity ?? '').slice(0, 100), unit: String(b.unit ?? '').slice(0, 50),
        price: b.price ?? null, currency: String(b.currency || 'USD').slice(0, 10),
        fee_cents: 0, payment_code: code('KSP'),
      });
      break;
    } catch (e) {
      if (e && (/UNIQUE constraint failed/.test(e.message || '') || e.code === 'SQLITE_CONSTRAINT_UNIQUE')) continue;
      throw e;
    }
  }
  if (!listing) return res.status(500).json({ error: 'Could not create listing. Please try again.' });
  res.status(201).json({
    listing,
    fee_cents: 0,
    note: 'Your listing is pending owner approval. It will appear in the market after approval.',
  });
});

router.post('/listings/:id/approve', requireAuth, requireOwner, async (req, res) => {
  const listing = await db.getListingById.get(req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  await db.setListingStatus.run('approved', listing.id);
  res.json({ listing: await db.getListingById.get(listing.id) });
});

router.post('/listings/:id/reject', requireAuth, requireOwner, async (req, res) => {
  const listing = await db.getListingById.get(req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  await db.setListingStatus.run('rejected', listing.id);
  res.json({ listing: await db.getListingById.get(listing.id) });
});

// ---------------------------------------------------------------- bookings --
router.post('/bookings', requireAuth, async (req, res) => {
  if (!requireVerified(req, res)) return;
  const { listing_id, kind } = req.body || {};
  if (kind !== 'chat' && kind !== 'video') {
    return res.status(400).json({ error: "Kind must be 'chat' or 'video'." });
  }
  const listing = await db.getListingById.get(listing_id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  if (listing.status !== 'approved') {
    return res.status(400).json({ error: 'This listing is not approved yet, so it cannot be booked.' });
  }
  if (listing.user_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot book your own listing.' });
  }
  const settings = await db.getSettings.get();
  const fee_cents = kind === 'chat' ? settings.chat_fee_cents : settings.video_fee_cents;
  let booking;
  for (let i = 0; i < 5; i++) {
    try {
      booking = await db.createBooking({
        meeting_code: code('MTG'), listing_id: listing.id,
        buyer_id: req.user.id, seller_id: listing.user_id, kind, fee_cents,
      });
      break;
    } catch (e) {
      if (e && (/UNIQUE constraint failed/.test(e.message || '') || e.code === 'SQLITE_CONSTRAINT_UNIQUE')) continue;
      throw e;
    }
  }
  if (!booking) return res.status(500).json({ error: 'Could not create booking. Please try again.' });
  res.status(201).json({
    booking: bookingShape(booking),
    fee_cents,
    ...paymentInstructions(settings, booking.meeting_code),
    note: 'Pay the fee, then submit your transaction ID. The chat/video room opens after the owner confirms your payment.',
  });
});

router.get('/bookings/mine', requireAuth, async (req, res) => {
  res.json({ bookings: (await db.listBookingsForUser.all(req.user.id, req.user.id)).map(bookingShape) });
});

router.post('/bookings/:id/submit-payment', requireAuth, async (req, res) => {
  const booking = await db.getBookingById.get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.buyer_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the buyer of this booking can submit its payment.' });
  }
  if (booking.status !== 'pending_payment') {
    return res.status(400).json({ error: `Payment cannot be submitted while the booking is ${booking.status}.` });
  }
  const { transaction_id } = req.body || {};
  if (!isNonEmpty(transaction_id)) {
    return res.status(400).json({ error: 'transaction_id is required.' });
  }
  await db.setBookingPayment.run(transaction_id.trim().slice(0, 200), booking.id);
  res.json({ booking: bookingShape(await db.getBookingById.get(booking.id)) });
});

router.post('/bookings/:id/confirm-payment', requireAuth, requireOwner, async (req, res) => {
  const booking = await db.getBookingById.get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.status !== 'payment_submitted') {
    return res.status(400).json({ error: `Only a payment_submitted booking can be confirmed (current: ${booking.status}).` });
  }
  await db.setBookingStatus.run('confirmed', booking.id);
  // A confirmed chat booking grants its first 5-message pack.
  if (booking.kind === 'chat') await db.grantMessages.run(db.MESSAGES_PER_PACK, booking.id);
  res.json({ booking: bookingShape(await db.getBookingById.get(booking.id)) });
});

router.post('/bookings/:id/decline', requireAuth, requireOwner, async (req, res) => {
  const booking = await db.getBookingById.get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.status === 'confirmed') {
    return res.status(400).json({ error: 'A confirmed booking cannot be declined.' });
  }
  await db.setBookingStatus.run('declined', booking.id);
  res.json({ booking: bookingShape(await db.getBookingById.get(booking.id)) });
});

// ------------------------------------------- chat message packs ($2 / 5) ---
// Buy another 5-message pack for a confirmed chat booking. Same manual
// payment flow as bookings: buyer pays by bKash/Rocket, submits the
// transaction ID, owner confirms, and the room gets 5 more messages.
router.post('/bookings/:id/buy-pack', requireAuth, async (req, res) => {
  const booking = await db.getBookingById.get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.buyer_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the buyer of this booking can buy a message pack.' });
  }
  if (booking.kind !== 'chat') {
    return res.status(400).json({ error: 'Message packs are only for chat bookings — video calls have unlimited messages.' });
  }
  if (booking.status !== 'confirmed') {
    return res.status(400).json({ error: 'Buy a pack only after the booking is confirmed and the room is open.' });
  }
  const settings = await db.getSettings.get();
  const pack = await db.createPack({
    booking_id: booking.id, buyer_id: req.user.id, fee_cents: settings.chat_fee_cents,
  });
  res.status(201).json({
    pack: await db.packShape(pack),
    fee_cents: settings.chat_fee_cents,
    messages_per_pack: db.MESSAGES_PER_PACK,
    ...paymentInstructions(settings, booking.meeting_code),
    note: 'Pay the $2 pack fee, then submit your transaction ID. The owner confirms it and the room gets 5 more messages.',
  });
});

router.post('/message-packs/:id/submit-payment', requireAuth, async (req, res) => {
  const pack = await db.getPackById.get(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Message pack not found.' });
  if (pack.buyer_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the buyer of this pack can submit its payment.' });
  }
  if (pack.status !== 'pending_payment') {
    return res.status(400).json({ error: `Payment cannot be submitted while the pack is ${pack.status}.` });
  }
  const { transaction_id } = req.body || {};
  if (!isNonEmpty(transaction_id)) {
    return res.status(400).json({ error: 'transaction_id is required.' });
  }
  await db.setPackPayment.run(transaction_id.trim().slice(0, 200), pack.id);
  res.json({ pack: await db.packShape(await db.getPackById.get(pack.id)) });
});

router.post('/message-packs/:id/confirm-payment', requireAuth, requireOwner, async (req, res) => {
  const pack = await db.getPackById.get(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Message pack not found.' });
  if (pack.status !== 'payment_submitted') {
    return res.status(400).json({ error: `Only a payment_submitted pack can be confirmed (current: ${pack.status}).` });
  }
  await db.setPackStatus.run('confirmed', pack.id);
  await db.grantMessages.run(db.MESSAGES_PER_PACK, pack.booking_id);
  res.json({ pack: await db.packShape(await db.getPackById.get(pack.id)) });
});

router.post('/message-packs/:id/decline', requireAuth, requireOwner, async (req, res) => {
  const pack = await db.getPackById.get(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Message pack not found.' });
  if (pack.status === 'confirmed') {
    return res.status(400).json({ error: 'A confirmed pack cannot be declined.' });
  }
  await db.setPackStatus.run('declined', pack.id);
  res.json({ pack: await db.packShape(await db.getPackById.get(pack.id)) });
});

// ------------------------------------------------------- room / messages ---
async function loadBookingByCode(req, res) {
  const booking = await db.getBookingByCode.get(req.params.code);
  if (!booking) { res.status(404).json({ error: 'Meeting not found.' }); return null; }
  return booking;
}
function isParticipant(booking, user) {
  return user && (booking.buyer_id === user.id || booking.seller_id === user.id || user.is_owner);
}
function isParticipantOnly(booking, user) {
  return user && (booking.buyer_id === user.id || booking.seller_id === user.id);
}
function requireConfirmed(booking, res) {
  if (booking.status !== 'confirmed') {
    res.status(403).json({
      error: 'This meeting is not open yet. Pay the fee and wait for the owner to confirm your payment.',
      status: booking.status,
    });
    return false;
  }
  return true;
}

router.get('/bookings/:code/room', requireAuth, async (req, res) => {
  const booking = await loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipant(booking, req.user)) {
    return res.status(403).json({ error: 'You are not part of this meeting.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const listingRow = await db.getListingById.get(booking.listing_id);
  // m9 fix: never leak the listing's internal payment_code (or user_id)
  // in the room response — strip them like the public endpoints do.
  const listing = listingRow
    ? (({ user_id, payment_code, ...rest }) => ({ ...rest, seller_id: user_id }))(listingRow)
    : null;
  const packs = await db.listPacksForBooking.all(booking.id);
  // If the buyer has a pack waiting for payment, hand them the instructions
  // again (they may have left before submitting the transaction ID).
  const pendingPack = packs.find((p) => p.status === 'pending_payment' && p.buyer_id === req.user.id);
  res.json({
    booking: bookingShape(booking), listing,
    messages: await db.listMessages.all(booking.id),
    packs: packs.map(db.packShape),
    pack_payment: pendingPack
      ? paymentInstructions(await db.getSettings.get(), booking.meeting_code) : null,
  });
});

router.get('/bookings/:code/messages', requireAuth, async (req, res) => {
  const booking = await loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipant(booking, req.user)) {
    return res.status(403).json({ error: 'You are not part of this meeting.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const since = parseInt(req.query.since || '0', 10) || 0;
  const fresh = await db.getBookingById.get(booking.id);
  res.json({
    messages: await db.listMessagesSince.all(booking.id, since),
    messages_remaining: fresh.kind === 'chat'
      ? Math.max(0, (fresh.msg_allowance || 0) - (fresh.msg_used || 0)) : null,
  });
});

router.post('/bookings/:code/messages', requireAuth, async (req, res) => {
  const booking = await loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipantOnly(booking, req.user)) {
    return res.status(403).json({ error: 'Only the buyer and seller of this meeting can send messages.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const { text } = req.body || {};
  if (!isNonEmpty(text)) return res.status(400).json({ error: 'Message text is required.' });
  if (text.length > 5000) return res.status(400).json({ error: 'Message is too long (max 5000 characters).' });
  let message;
  try {
    message = await db.createMessageChecked(booking, req.user.id, text.trim());
  } catch (e) {
    if (e && e.code === 'PACK_EMPTY') {
      return res.status(402).json({ error: e.message, pack_empty: true });
    }
    throw e;
  }
  res.status(201).json({ message });
});

router.post('/bookings/:code/signals', requireAuth, async (req, res) => {
  const booking = await loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipantOnly(booking, req.user)) {
    return res.status(403).json({ error: 'Only the buyer and seller of this meeting can send signals.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const { type, data } = req.body || {};
  if (!isNonEmpty(type)) return res.status(400).json({ error: 'Signal type is required.' });
  if (!['offer', 'answer', 'ice-candidate'].includes(type)) {
    return res.status(400).json({ error: "Signal type must be 'offer', 'answer' or 'ice-candidate'." });
  }
  const row = await db.createSignal(booking.id, req.user.id, type, data || {});
  res.status(201).json({ signal: { ...row, data: JSON.parse(row.data) } });
});

router.get('/bookings/:code/signals', requireAuth, async (req, res) => {
  const booking = await loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipantOnly(booking, req.user)) {
    return res.status(403).json({ error: 'Only the buyer and seller of this meeting can read signals.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const since = parseInt(req.query.since || '0', 10) || 0;
  const rows = (await db.listSignalsSince.all(booking.id, since))
    .map((r) => ({ ...r, data: JSON.parse(r.data) }));
  res.json({ signals: rows });
});

// ---------------------------------------------------------------- settings --
router.get('/settings', async (_req, res) => {
  res.json(await db.publicSettings(await db.getSettings.get()));
});

router.get('/admin/settings', requireAuth, requireOwner, async (_req, res) => {
  res.json(await db.getSettings.get());
});

router.put('/admin/settings', requireAuth, requireOwner, async (req, res) => {
  const b = req.body || {};
  const cur = await db.getSettings.get();
  const intField = (v, fallback) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const strField = (v, fallback) => (typeof v === 'string' ? v.slice(0, 2000) : fallback);
  await db.updateSettings.run(
    intField(b.post_fee_cents, cur.post_fee_cents),
    intField(b.chat_fee_cents, cur.chat_fee_cents),
    intField(b.video_fee_cents, cur.video_fee_cents),
    strField(b.bkash_instructions, cur.bkash_instructions),
    strField(b.rocket_instructions, cur.rocket_instructions),
    strField(b.card_instructions, cur.card_instructions),
    strField(b.support_contact, cur.support_contact),
  );
  res.json(await db.getSettings.get());
});

router.get('/admin/overview', requireAuth, requireOwner, async (_req, res) => {
  const listings = Object.fromEntries(
    (await db.countListingsByStatus.all()).map((r) => [r.status, r.n]));
  const bookings = Object.fromEntries(
    (await db.countBookingsByStatus.all()).map((r) => [r.status, r.n]));
  res.json({
    users: (await db.countUsers.get()).n,
    listings: { pending: listings.pending || 0, approved: listings.approved || 0, rejected: listings.rejected || 0 },
    bookings: {
      pending_payment: bookings.pending_payment || 0,
      payment_submitted: bookings.payment_submitted || 0,
      confirmed: bookings.confirmed || 0, declined: bookings.declined || 0,
    },
    pending_listings: await db.listPending.all(),
    bookings_awaiting_confirmation: (await db.listAwaitingConfirmation.all()).map(bookingShape),
    packs_awaiting_confirmation: (await db.listPacksAwaitingConfirmation.all()).map(db.packShape),
  });
});

router.get('/admin/bookings', requireAuth, requireOwner, async (_req, res) => {
  res.json({ bookings: (await db.listAllBookings.all()).map(bookingShape) });
});

// ------------------------------------------------- owner manual verification --
// C1 fix: until automatic email verification is configured (Gmail app
// password), the owner can verify a user's email and/or phone with one
// click, so nobody is permanently blocked from posting or booking.
// This does NOT replace the automatic code paths (/verify/email/*,
// /verify/phone/confirm) — those keep working as before.
router.get('/admin/users', requireAuth, requireOwner, async (_req, res) => {
  res.json({ users: await db.listAllUsers() });
});

router.post('/admin/users/:id/verify', requireAuth, requireOwner, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid user id.' });
  const row = await db.getUserById.get(id);
  if (!row) return res.status(404).json({ error: 'User not found.' });
  const b = req.body || {};
  const wantEmail = b.email === true;
  const wantPhone = b.phone === true;
  if (!wantEmail && !wantPhone) {
    return res.status(400).json({ error: 'Nothing to verify — pass { "email": true } and/or { "phone": true }.' });
  }
  if (wantEmail) await db.setEmailVerified(id);
  if (wantPhone) await db.setPhoneVerified(id);
  res.json({ user: await db.publicUser(await db.getUserById.get(id)) });
});

module.exports = router;
