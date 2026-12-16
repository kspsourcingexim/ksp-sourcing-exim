// src/routes.js — all /api routes. JSON only, server-side validation.
// Owner-only routes enforce is_owner server-side (never trust the client).
// bKash/Rocket payment text is returned ONLY to the buyer who created a
// booking or a message pack — never on the public settings endpoint.
// Posting is FREE; chat is $2 per 5-message pack; video is $5, no time limit.
'use strict';

const express = require('express');
const crypto = require('crypto');
const db = require('./db');
const { hashPassword, verifyPassword, newToken, requireAuth, requireOwner } = require('./auth');

const router = express.Router();

const CATEGORIES = [
  'Garments & Textiles', 'Jute & Eco Handicrafts', 'Leather & Footwear',
  'Agro & Processed Food', 'Frozen Fish & Seafood', 'Plastic & Ceramic',
  'IT & Digital Services',
];

function isEmail(s) { return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }
function isNonEmpty(s) { return typeof s === 'string' && s.trim().length > 0; }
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
router.get('/health', (_req, res) => res.json({ ok: true }));

// -------------------------------------------------------------------- auth --
router.post('/auth/signup', (req, res) => {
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
  if (db.getUserByEmail.get(cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  // Never let signup create an owner account.
  const user = db.createUser({ name: name.trim(), email: cleanEmail, password_hash: hashPassword(password), role, is_owner: 0 });
  const token = newToken();
  db.createSession(user.id, token);
  res.status(201).json({ token, user });
});

router.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const row = db.getUserByEmail.get(email.trim().toLowerCase());
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password.' });
  }
  const user = db.publicUser(row);
  const token = newToken();
  db.createSession(user.id, token);
  res.json({ token, user });
});

router.get('/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

router.post('/auth/logout', requireAuth, (req, res) => {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) db.deleteSessionByToken(h.slice(7));
  res.json({ ok: true });
});

// ----------------------------------------------------------------- profiles --
// Public profile page data: no email, no phone — profiles never carry a
// phone number. Only owner-approved (live) listings are shown here.
router.get('/users/:id/profile', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid user id.' });
  const row = db.getUserById.get(id);
  if (!row) return res.status(404).json({ error: 'Profile not found.' });
  res.json({
    profile: db.publicProfile(row),
    listings: db.listApprovedByUser.all(id).map((l) => {
      const { user_id, payment_code, ...rest } = l;
      return { ...rest, seller_id: user_id };
    }),
  });
});

// Update your own profile (name, photo, address, company, about,
// title, bio, description).
// Photo must be an image data URL (client resizes to max 400px JPEG first),
// at most ~500KB of image data.
router.post('/profile', requireAuth, (req, res) => {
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
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const updated = db.updateProfile(req.user.id, {
    name: b.name.trim(),
    photo,
    address: str(b.address, 300),
    company: str(b.company, 120),
    about: str(b.about, 1000),
    title: str(b.title, 120),
    bio: str(b.bio, 500),
    description: str(b.description, 5000),
  });
  res.json({ user: updated });
});

// ---------------------------------------------------------------- listings --
router.get('/listings', (req, res) => {
  const rows = db.searchApproved({
    q: req.query.q || '', category: req.query.category || '', type: req.query.type || '',
  });
  res.json({ listings: rows });
});

router.get('/listings/mine', requireAuth, (req, res) => {
  res.json({ listings: db.listMine.all(req.user.id) });
});

router.post('/listings', requireAuth, (req, res) => {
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
  const settings = db.getSettings.get();
  // Posting is FREE — no payment instructions, no fee. The listing still
  // starts 'pending' and goes live only after owner approval.
  // Unique payment code; retry on the (very unlikely) collision.
  let listing;
  for (let i = 0; i < 5; i++) {
    try {
      listing = db.createListing({
        user_id: req.user.id, type: b.type, category: b.category,
        title: b.title.trim(), description: (b.description || '').slice(0, 5000),
        quantity: String(b.quantity ?? '').slice(0, 100), unit: String(b.unit ?? '').slice(0, 50),
        price: b.price ?? null, currency: String(b.currency || 'USD').slice(0, 10),
        fee_cents: 0, payment_code: code('KSP'),
      });
      break;
    } catch (e) {
      if (e && /UNIQUE constraint failed: listings.payment_code/.test(e.message)) continue;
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

router.post('/listings/:id/approve', requireAuth, requireOwner, (req, res) => {
  const listing = db.getListingById.get(req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  db.setListingStatus.run('approved', listing.id);
  res.json({ listing: db.getListingById.get(listing.id) });
});

router.post('/listings/:id/reject', requireAuth, requireOwner, (req, res) => {
  const listing = db.getListingById.get(req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  db.setListingStatus.run('rejected', listing.id);
  res.json({ listing: db.getListingById.get(listing.id) });
});

// ---------------------------------------------------------------- bookings --
router.post('/bookings', requireAuth, (req, res) => {
  const { listing_id, kind } = req.body || {};
  if (kind !== 'chat' && kind !== 'video') {
    return res.status(400).json({ error: "Kind must be 'chat' or 'video'." });
  }
  const listing = db.getListingById.get(listing_id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  if (listing.status !== 'approved') {
    return res.status(400).json({ error: 'This listing is not approved yet, so it cannot be booked.' });
  }
  if (listing.user_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot book your own listing.' });
  }
  const settings = db.getSettings.get();
  const fee_cents = kind === 'chat' ? settings.chat_fee_cents : settings.video_fee_cents;
  let booking;
  for (let i = 0; i < 5; i++) {
    try {
      booking = db.createBooking({
        meeting_code: code('MTG'), listing_id: listing.id,
        buyer_id: req.user.id, seller_id: listing.user_id, kind, fee_cents,
      });
      break;
    } catch (e) {
      if (e && /UNIQUE constraint failed: bookings.meeting_code/.test(e.message)) continue;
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

router.get('/bookings/mine', requireAuth, (req, res) => {
  res.json({ bookings: db.listBookingsForUser.all(req.user.id, req.user.id).map(bookingShape) });
});

router.post('/bookings/:id/submit-payment', requireAuth, (req, res) => {
  const booking = db.getBookingById.get(req.params.id);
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
  db.setBookingPayment.run(transaction_id.trim().slice(0, 200), booking.id);
  res.json({ booking: bookingShape(db.getBookingById.get(booking.id)) });
});

router.post('/bookings/:id/confirm-payment', requireAuth, requireOwner, (req, res) => {
  const booking = db.getBookingById.get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.status !== 'payment_submitted') {
    return res.status(400).json({ error: `Only a payment_submitted booking can be confirmed (current: ${booking.status}).` });
  }
  db.setBookingStatus.run('confirmed', booking.id);
  // A confirmed chat booking grants its first 5-message pack.
  if (booking.kind === 'chat') db.grantMessages.run(db.MESSAGES_PER_PACK, booking.id);
  res.json({ booking: bookingShape(db.getBookingById.get(booking.id)) });
});

router.post('/bookings/:id/decline', requireAuth, requireOwner, (req, res) => {
  const booking = db.getBookingById.get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.status === 'confirmed') {
    return res.status(400).json({ error: 'A confirmed booking cannot be declined.' });
  }
  db.setBookingStatus.run('declined', booking.id);
  res.json({ booking: bookingShape(db.getBookingById.get(booking.id)) });
});

// ------------------------------------------- chat message packs ($2 / 5) ---
// Buy another 5-message pack for a confirmed chat booking. Same manual
// payment flow as bookings: buyer pays by bKash/Rocket, submits the
// transaction ID, owner confirms, and the room gets 5 more messages.
router.post('/bookings/:id/buy-pack', requireAuth, (req, res) => {
  const booking = db.getBookingById.get(req.params.id);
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
  const settings = db.getSettings.get();
  const pack = db.createPack({
    booking_id: booking.id, buyer_id: req.user.id, fee_cents: settings.chat_fee_cents,
  });
  res.status(201).json({
    pack: db.packShape(pack),
    fee_cents: settings.chat_fee_cents,
    messages_per_pack: db.MESSAGES_PER_PACK,
    ...paymentInstructions(settings, booking.meeting_code),
    note: 'Pay the $2 pack fee, then submit your transaction ID. The owner confirms it and the room gets 5 more messages.',
  });
});

router.post('/message-packs/:id/submit-payment', requireAuth, (req, res) => {
  const pack = db.getPackById.get(req.params.id);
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
  db.setPackPayment.run(transaction_id.trim().slice(0, 200), pack.id);
  res.json({ pack: db.packShape(db.getPackById.get(pack.id)) });
});

router.post('/message-packs/:id/confirm-payment', requireAuth, requireOwner, (req, res) => {
  const pack = db.getPackById.get(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Message pack not found.' });
  if (pack.status !== 'payment_submitted') {
    return res.status(400).json({ error: `Only a payment_submitted pack can be confirmed (current: ${pack.status}).` });
  }
  db.setPackStatus.run('confirmed', pack.id);
  db.grantMessages.run(db.MESSAGES_PER_PACK, pack.booking_id);
  res.json({ pack: db.packShape(db.getPackById.get(pack.id)) });
});

router.post('/message-packs/:id/decline', requireAuth, requireOwner, (req, res) => {
  const pack = db.getPackById.get(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Message pack not found.' });
  if (pack.status === 'confirmed') {
    return res.status(400).json({ error: 'A confirmed pack cannot be declined.' });
  }
  db.setPackStatus.run('declined', pack.id);
  res.json({ pack: db.packShape(db.getPackById.get(pack.id)) });
});

// ------------------------------------------------------- room / messages ---
function loadBookingByCode(req, res) {
  const booking = db.getBookingByCode.get(req.params.code);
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

router.get('/bookings/:code/room', requireAuth, (req, res) => {
  const booking = loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipant(booking, req.user)) {
    return res.status(403).json({ error: 'You are not part of this meeting.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const listing = db.getListingById.get(booking.listing_id);
  const packs = db.listPacksForBooking.all(booking.id);
  // If the buyer has a pack waiting for payment, hand them the instructions
  // again (they may have left before submitting the transaction ID).
  const pendingPack = packs.find((p) => p.status === 'pending_payment' && p.buyer_id === req.user.id);
  res.json({
    booking: bookingShape(booking), listing,
    messages: db.listMessages.all(booking.id),
    packs: packs.map(db.packShape),
    pack_payment: pendingPack
      ? paymentInstructions(db.getSettings.get(), booking.meeting_code) : null,
  });
});

router.get('/bookings/:code/messages', requireAuth, (req, res) => {
  const booking = loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipant(booking, req.user)) {
    return res.status(403).json({ error: 'You are not part of this meeting.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const since = parseInt(req.query.since || '0', 10) || 0;
  const fresh = db.getBookingById.get(booking.id);
  res.json({
    messages: db.listMessagesSince.all(booking.id, since),
    messages_remaining: fresh.kind === 'chat'
      ? Math.max(0, (fresh.msg_allowance || 0) - (fresh.msg_used || 0)) : null,
  });
});

router.post('/bookings/:code/messages', requireAuth, (req, res) => {
  const booking = loadBookingByCode(req, res);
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
    message = db.createMessageChecked(booking, req.user.id, text.trim());
  } catch (e) {
    if (e && e.code === 'PACK_EMPTY') {
      return res.status(402).json({ error: e.message, pack_empty: true });
    }
    throw e;
  }
  res.status(201).json({ message });
});

router.post('/bookings/:code/signals', requireAuth, (req, res) => {
  const booking = loadBookingByCode(req, res);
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
  const row = db.createSignal(booking.id, req.user.id, type, data || {});
  res.status(201).json({ signal: { ...row, data: JSON.parse(row.data) } });
});

router.get('/bookings/:code/signals', requireAuth, (req, res) => {
  const booking = loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipantOnly(booking, req.user)) {
    return res.status(403).json({ error: 'Only the buyer and seller of this meeting can read signals.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const since = parseInt(req.query.since || '0', 10) || 0;
  const rows = db.listSignalsSince.all(booking.id, since)
    .map((r) => ({ ...r, data: JSON.parse(r.data) }));
  res.json({ signals: rows });
});

// ---------------------------------------------------------------- settings --
router.get('/settings', (_req, res) => {
  res.json(db.publicSettings(db.getSettings.get()));
});

router.get('/admin/settings', requireAuth, requireOwner, (_req, res) => {
  res.json(db.getSettings.get());
});

router.put('/admin/settings', requireAuth, requireOwner, (req, res) => {
  const b = req.body || {};
  const cur = db.getSettings.get();
  const intField = (v, fallback) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const strField = (v, fallback) => (typeof v === 'string' ? v.slice(0, 2000) : fallback);
  db.updateSettings.run(
    intField(b.post_fee_cents, cur.post_fee_cents),
    intField(b.chat_fee_cents, cur.chat_fee_cents),
    intField(b.video_fee_cents, cur.video_fee_cents),
    strField(b.bkash_instructions, cur.bkash_instructions),
    strField(b.rocket_instructions, cur.rocket_instructions),
    strField(b.card_instructions, cur.card_instructions),
    strField(b.support_contact, cur.support_contact),
  );
  res.json(db.getSettings.get());
});

router.get('/admin/overview', requireAuth, requireOwner, (_req, res) => {
  const listings = Object.fromEntries(
    db.countListingsByStatus.all().map((r) => [r.status, r.n]));
  const bookings = Object.fromEntries(
    db.countBookingsByStatus.all().map((r) => [r.status, r.n]));
  res.json({
    users: db.countUsers.get().n,
    listings: { pending: listings.pending || 0, approved: listings.approved || 0, rejected: listings.rejected || 0 },
    bookings: {
      pending_payment: bookings.pending_payment || 0,
      payment_submitted: bookings.payment_submitted || 0,
      confirmed: bookings.confirmed || 0, declined: bookings.declined || 0,
    },
    pending_listings: db.listPending.all(),
    bookings_awaiting_confirmation: db.listAwaitingConfirmation.all().map(bookingShape),
    packs_awaiting_confirmation: db.listPacksAwaitingConfirmation.all().map(db.packShape),
  });
});

router.get('/admin/bookings', requireAuth, requireOwner, (_req, res) => {
  res.json({ bookings: db.listAllBookings.all().map(bookingShape) });
});

module.exports = router;
