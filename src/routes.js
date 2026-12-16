// src/routes.js — all /api routes. JSON only, server-side validation.
// Owner-only routes enforce is_owner server-side (never trust the client).
// bKash/Rocket payment text is returned ONLY to the seller who created a
// listing (post fee) or the buyer who created a booking — never on the
// public settings endpoint.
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
  return {
    id: b.id, meeting_code: b.meeting_code, listing_id: b.listing_id,
    buyer_id: b.buyer_id, seller_id: b.seller_id, kind: b.kind,
    fee_cents: b.fee_cents, status: b.status,
    transaction_id: b.transaction_id || '', created_at: b.created_at,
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
  // Unique payment code; retry on the (very unlikely) collision.
  let listing;
  for (let i = 0; i < 5; i++) {
    try {
      listing = db.createListing({
        user_id: req.user.id, type: b.type, category: b.category,
        title: b.title.trim(), description: (b.description || '').slice(0, 5000),
        quantity: String(b.quantity ?? '').slice(0, 100), unit: String(b.unit ?? '').slice(0, 50),
        price: b.price ?? null, currency: String(b.currency || 'USD').slice(0, 10),
        fee_cents: settings.post_fee_cents, payment_code: code('KSP'),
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
    fee_cents: settings.post_fee_cents,
    ...paymentInstructions(settings, listing.payment_code),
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
  res.json({ booking: bookingShape(booking), listing, messages: db.listMessages.all(booking.id) });
});

router.get('/bookings/:code/messages', requireAuth, (req, res) => {
  const booking = loadBookingByCode(req, res);
  if (!booking) return;
  if (!isParticipant(booking, req.user)) {
    return res.status(403).json({ error: 'You are not part of this meeting.' });
  }
  if (!requireConfirmed(booking, res)) return;
  const since = parseInt(req.query.since || '0', 10) || 0;
  res.json({ messages: db.listMessagesSince.all(booking.id, since) });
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
  res.status(201).json({ message: db.createMessage(booking.id, req.user.id, text.trim()) });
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
  });
});

router.get('/admin/bookings', requireAuth, requireOwner, (_req, res) => {
  res.json({ bookings: db.listAllBookings.all().map(bookingShape) });
});

module.exports = router;
