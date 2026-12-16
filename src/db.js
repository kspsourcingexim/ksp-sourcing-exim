// src/db.js — ALL SQL lives in this module.
// It exposes a small data-access API over SQLite so the storage layer can
// later be swapped for Turso/libsql with minimal change: only this file
// (and the driver require at the top) needs to change.
//
// Driver: better-sqlite3 (synchronous). If its native install fails, swap
// the require below for Node's built-in `node:sqlite` (DatabaseSync) — the
// exported functions keep the same signatures.
'use strict';

const fs = require('fs');
const path = require('path');

function resolveDbPath() {
  const raw = process.env.DATABASE_URL || process.env.DB_PATH || './data/ksp.db';
  let p = raw.trim();
  if (p.startsWith('file:')) p = p.slice(5);
  // Reject non-file DATABASE_URLs loudly instead of silently misbehaving.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(p)) {
    throw new Error(`DATABASE_URL must be a file path (got ${raw}). Turso/libsql support is a future step; see README.`);
  }
  return path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
}

const DB_PATH = resolveDbPath();
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const Database = require('better-sqlite3');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------------------------------------------------------------- schema ---
// CREATE TABLE IF NOT EXISTS on every startup.
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('seller','buyer')),
  is_owner INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('offer','request')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  quantity TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  price REAL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  fee_cents INTEGER NOT NULL DEFAULT 0,
  payment_code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  meeting_code TEXT NOT NULL UNIQUE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('chat','video')),
  fee_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment','payment_submitted','confirmed','declined')),
  transaction_id TEXT NOT NULL DEFAULT '',
  -- Chat message packs: a confirmed chat booking grants 5 messages.
  -- Each confirmed $2 pack adds 5 more. Video bookings are unlimited.
  msg_allowance INTEGER NOT NULL DEFAULT 0,
  msg_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Extra $2 chat message packs for an existing (confirmed) chat booking.
-- Same manual payment flow as bookings: buyer pays by bKash/Rocket, submits
-- the transaction ID, owner confirms, and the booking gets 5 more messages.
CREATE TABLE IF NOT EXISTS message_packs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fee_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment','payment_submitted','confirmed','declined')),
  transaction_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  data TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS email_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  post_fee_cents INTEGER NOT NULL DEFAULT 0,
  chat_fee_cents INTEGER NOT NULL DEFAULT 200,
  video_fee_cents INTEGER NOT NULL DEFAULT 500,
  bkash_instructions TEXT NOT NULL DEFAULT '',
  rocket_instructions TEXT NOT NULL DEFAULT '',
  card_instructions TEXT NOT NULL DEFAULT '',
  support_contact TEXT NOT NULL DEFAULT ''
);
`);

// ------------------------------------------------------------- seed (once) ---
// Settings row: posting is FREE (post $0) / chat $2 per 5 messages / video $5.
// bKash/Rocket point at the owner's number; card + support stay EMPTY until
// the owner fills them. No demo users, listings or bookings are ever seeded.
const OWNER_NUMBER = '01851133948';
db.prepare(`
  INSERT INTO settings (id, post_fee_cents, chat_fee_cents, video_fee_cents,
    bkash_instructions, rocket_instructions, card_instructions, support_contact)
  VALUES (1, 0, 200, 500, ?, ?, '', '')
  ON CONFLICT(id) DO NOTHING
`).run(
  `bKash Personal — Send Money to ${OWNER_NUMBER}. Reference: your meeting code.`,
  `Rocket — Send Money to ${OWNER_NUMBER}. Reference: your meeting code.`,
);
// Posting became free: make sure any DB seeded with the old $1 post fee
// is brought to $0 (the post-fee field is no longer editable in the UI).
db.prepare('UPDATE settings SET post_fee_cents = 0 WHERE id = 1').run();
// Add msg columns to bookings created before they existed (idempotent).
for (const col of ['msg_allowance', 'msg_used']) {
  const exists = db.prepare(`SELECT COUNT(*) AS n FROM pragma_table_info('bookings') WHERE name = ?`).get(col).n;
  if (!exists) db.exec(`ALTER TABLE bookings ADD COLUMN ${col} INTEGER NOT NULL DEFAULT 0`);
}
// Profile columns on users (idempotent): photo is a base64 data URL
// (client-resized to max 400px JPEG), address/company/about are free text.
for (const [col, def] of [
  ['photo', 'TEXT NOT NULL DEFAULT \'\''],
  ['address', 'TEXT NOT NULL DEFAULT \'\''],
  ['company', 'TEXT NOT NULL DEFAULT \'\''],
  ['about', 'TEXT NOT NULL DEFAULT \'\''],
  ['title', 'TEXT NOT NULL DEFAULT \'\''],
  ['bio', 'TEXT NOT NULL DEFAULT \'\''],
  ['description', 'TEXT NOT NULL DEFAULT \'\''],
  ['phone', 'TEXT NOT NULL DEFAULT \'\''],
]) {
  const exists = db.prepare(`SELECT COUNT(*) AS n FROM pragma_table_info('users') WHERE name = ?`).get(col).n;
  if (!exists) db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
}
// Verification flags on users (idempotent). The owner account is always
// treated as verified (see verificationFlags below).
for (const [col, def] of [
  ['email_verified', 'INTEGER NOT NULL DEFAULT 0'],
  ['phone_verified', 'INTEGER NOT NULL DEFAULT 0'],
]) {
  const exists = db.prepare(`SELECT COUNT(*) AS n FROM pragma_table_info('users') WHERE name = ?`).get(col).n;
  if (!exists) db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
}

// ------------------------------------------------------------------ users ---
// Verification state. The owner account is always treated as verified.
function verificationFlags(row) {
  if (!row) return { email_verified: false, phone_verified: false, verified: false };
  const email_verified = row.is_owner === 1 || row.email_verified === 1;
  const phone_verified = row.is_owner === 1 || row.phone_verified === 1;
  return { email_verified, phone_verified, verified: email_verified && phone_verified };
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id, name: row.name, email: row.email, role: row.role, is_owner: row.is_owner === 1,
    photo: row.photo || '', address: row.address || '',
    company: row.company || '', about: row.about || '',
    title: row.title || '', bio: row.bio || '', description: row.description || '',
    phone: row.phone || '',
    ...verificationFlags(row),
  };
}

// Public profile: never includes the email address.
function publicProfile(row) {
  if (!row) return null;
  return {
    id: row.id, name: row.name, role: row.role,
    photo: row.photo || '', address: row.address || '',
    company: row.company || '', about: row.about || '',
    title: row.title || '', bio: row.bio || '', description: row.description || '',
    phone: row.phone || '',
    ...verificationFlags(row),
  };
}

// Profile card for the public profiles list: no email and no phone number
// (the phone shows only on the single profile page).
function publicProfileCard(row) {
  if (!row) return null;
  return {
    id: row.id, name: row.name, role: row.role,
    photo: row.photo || '', address: row.address || '',
    company: row.company || '', title: row.title || '',
    ...verificationFlags(row),
  };
}

const getUserByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const getUserById = db.prepare('SELECT * FROM users WHERE id = ?');
const insertUser = db.prepare(
  'INSERT INTO users (name, email, password_hash, role, is_owner) VALUES (?, ?, ?, ?, ?)');
const countUsers = db.prepare('SELECT COUNT(*) AS n FROM users');
const updateProfileStmt = db.prepare(
  'UPDATE users SET name = ?, photo = ?, address = ?, company = ?, about = ?, title = ?, bio = ?, description = ?, phone = ? WHERE id = ?');

function updateProfile(userId, { name, photo, address, company, about, title, bio, description, phone }) {
  updateProfileStmt.run(name, photo || '', address || '', company || '', about || '',
    title || '', bio || '', description || '', phone || '', userId);
  return publicUser(getUserById.get(userId));
}

function createUser({ name, email, password_hash, role, is_owner = 0 }) {
  const info = insertUser.run(name, email, password_hash, role, is_owner ? 1 : 0);
  return publicUser(getUserById.get(info.lastInsertRowid));
}

// ---------------------------------------------------------- verification ---
const setEmailVerifiedStmt = db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?');
const setPhoneVerifiedStmt = db.prepare('UPDATE users SET phone_verified = 1 WHERE id = ?');
const insertEmailCode = db.prepare(
  'INSERT INTO email_codes (user_id, code_hash, salt, expires_at) VALUES (?, ?, ?, ?)');
const getLatestEmailCode = db.prepare(
  'SELECT * FROM email_codes WHERE user_id = ? ORDER BY id DESC LIMIT 1');
const deleteEmailCodes = db.prepare('DELETE FROM email_codes WHERE user_id = ?');
const incEmailCodeAttempts = db.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?');
// Users who filled in at least one profile field (not just signed up),
// newest first. Used by the public profiles list.
const listProfiledUsers = db.prepare(`
  SELECT * FROM users
  WHERE photo <> '' OR title <> '' OR bio <> '' OR description <> ''
     OR company <> '' OR address <> '' OR phone <> ''
  ORDER BY id DESC`);

function setEmailVerified(userId) { setEmailVerifiedStmt.run(userId); }
function setPhoneVerified(userId) { setPhoneVerifiedStmt.run(userId); }
function listProfiles() { return listProfiledUsers.all().map(publicProfileCard); }

// -------------------------------------------------------------- sessions ---
const insertSession = db.prepare('INSERT INTO sessions (user_id, token) VALUES (?, ?)');
const getSessionUser = db.prepare(`
  SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`);
const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');

function createSession(userId, token) { insertSession.run(userId, token); }
function userForToken(token) { return publicUser(getSessionUser.get(token)) || null; }
function deleteSessionByToken(token) { deleteSession.run(token); }

// -------------------------------------------------------------- listings ---
const listApproved = db.prepare(`
  SELECT l.*, u.name AS seller_name
  FROM listings l JOIN users u ON u.id = l.user_id
  WHERE l.status = 'approved'
  ORDER BY l.id DESC`);
const getListingById = db.prepare('SELECT * FROM listings WHERE id = ?');
const getListingByPaymentCode = db.prepare('SELECT * FROM listings WHERE payment_code = ?');
const insertListing = db.prepare(`
  INSERT INTO listings (user_id, type, category, title, description, quantity, unit,
    price, currency, status, fee_cents, payment_code)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`);
const listMine = db.prepare('SELECT * FROM listings WHERE user_id = ? ORDER BY id DESC');
const listApprovedByUser = db.prepare(`
  SELECT l.*, u.name AS seller_name
  FROM listings l JOIN users u ON u.id = l.user_id
  WHERE l.user_id = ? AND l.status = 'approved'
  ORDER BY l.id DESC`);
const setListingStatus = db.prepare("UPDATE listings SET status = ? WHERE id = ?");
const listPending = db.prepare("SELECT * FROM listings WHERE status = 'pending' ORDER BY id ASC");

function publicListing(row) {
  if (!row) return null;
  const { user_id, payment_code, ...rest } = row; // never leak the payment code publicly
  return { ...rest, seller_id: user_id }; // seller_id is the public profile link target
}

function createListing({ user_id, type, category, title, description, quantity, unit, price, currency, fee_cents, payment_code }) {
  const info = insertListing.run(user_id, type, category, title, description || '', quantity || '', unit || '', price ?? null, currency || 'USD', fee_cents, payment_code);
  return getListingById.get(info.lastInsertRowid);
}

function searchApproved({ q, category, type }) {
  let rows = listApproved.all();
  if (category) rows = rows.filter((r) => r.category === category);
  if (type) rows = rows.filter((r) => r.type === type);
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter((r) => `${r.title} ${r.description} ${r.category}`.toLowerCase().includes(needle));
  }
  return rows.map(publicListing);
}

// -------------------------------------------------------------- bookings ---
const getBookingById = db.prepare('SELECT * FROM bookings WHERE id = ?');
const getBookingByCode = db.prepare('SELECT * FROM bookings WHERE meeting_code = ?');
const insertBooking = db.prepare(`
  INSERT INTO bookings (meeting_code, listing_id, buyer_id, seller_id, kind, fee_cents, status)
  VALUES (?, ?, ?, ?, ?, ?, 'pending_payment')`);
const setBookingStatus = db.prepare('UPDATE bookings SET status = ? WHERE id = ?');
const setBookingPayment = db.prepare("UPDATE bookings SET transaction_id = ?, status = 'payment_submitted' WHERE id = ?");
const listBookingsForUser = db.prepare(`
  SELECT * FROM bookings WHERE buyer_id = ? OR seller_id = ? ORDER BY id DESC`);
const listAllBookings = db.prepare(`
  SELECT * FROM bookings
  ORDER BY CASE status WHEN 'payment_submitted' THEN 0 WHEN 'pending_payment' THEN 1 ELSE 2 END, id DESC`);
const listAwaitingConfirmation = db.prepare(
  "SELECT * FROM bookings WHERE status = 'payment_submitted' ORDER BY id ASC");
const countBookingsByStatus = db.prepare('SELECT status, COUNT(*) AS n FROM bookings GROUP BY status');
const countListingsByStatus = db.prepare('SELECT status, COUNT(*) AS n FROM listings GROUP BY status');

function createBooking({ meeting_code, listing_id, buyer_id, seller_id, kind, fee_cents }) {
  const info = insertBooking.run(meeting_code, listing_id, buyer_id, seller_id, kind, fee_cents);
  return getBookingById.get(info.lastInsertRowid);
}

// ---------------------------------------------------------- message packs ---
const MESSAGES_PER_PACK = 5;
const insertPack = db.prepare(`
  INSERT INTO message_packs (booking_id, buyer_id, fee_cents, status)
  VALUES (?, ?, ?, 'pending_payment')`);
const getPackById = db.prepare('SELECT * FROM message_packs WHERE id = ?');
const setPackStatus = db.prepare('UPDATE message_packs SET status = ? WHERE id = ?');
const setPackPayment = db.prepare("UPDATE message_packs SET transaction_id = ?, status = 'payment_submitted' WHERE id = ?");
const listPacksForBooking = db.prepare('SELECT * FROM message_packs WHERE booking_id = ? ORDER BY id ASC');
const listPacksAwaitingConfirmation = db.prepare(
  "SELECT * FROM message_packs WHERE status = 'payment_submitted' ORDER BY id ASC");
const grantMessages = db.prepare('UPDATE bookings SET msg_allowance = msg_allowance + ? WHERE id = ?');

function createPack({ booking_id, buyer_id, fee_cents }) {
  const info = insertPack.run(booking_id, buyer_id, fee_cents);
  return getPackById.get(info.lastInsertRowid);
}
function packShape(p) {
  return {
    id: p.id, booking_id: p.booking_id, buyer_id: p.buyer_id,
    fee_cents: p.fee_cents, status: p.status,
    transaction_id: p.transaction_id || '', created_at: p.created_at,
  };
}

// -------------------------------------------------------------- messages ---
const insertMessage = db.prepare('INSERT INTO messages (booking_id, sender_id, text) VALUES (?, ?, ?)');
const listMessages = db.prepare('SELECT * FROM messages WHERE booking_id = ? ORDER BY id ASC LIMIT 200');
const listMessagesSince = db.prepare('SELECT * FROM messages WHERE booking_id = ? AND id > ? ORDER BY id ASC LIMIT 200');
const getMessageById = db.prepare('SELECT * FROM messages WHERE id = ?');
const incMsgUsed = db.prepare('UPDATE bookings SET msg_used = msg_used + 1 WHERE id = ?');

// Send a message, enforcing the chat pack allowance atomically.
// Chat bookings: the room's total messages (both sides) may not exceed the
// confirmed allowance; when the pack is used up the error code is PACK_EMPTY.
// Video bookings: unlimited messages.
const createMessageChecked = db.transaction((booking, sender_id, text) => {
  if (booking.kind === 'chat') {
    const row = getBookingById.get(booking.id);
    if (row.msg_used >= row.msg_allowance) {
      const err = new Error('Message pack used up. Buy another $2 pack to send 5 more messages.');
      err.code = 'PACK_EMPTY';
      throw err;
    }
    const info = insertMessage.run(booking.id, sender_id, text);
    incMsgUsed.run(booking.id);
    return getMessageById.get(info.lastInsertRowid);
  }
  const info = insertMessage.run(booking.id, sender_id, text);
  return getMessageById.get(info.lastInsertRowid);
});

function createMessage(booking_id, sender_id, text) {
  const info = insertMessage.run(booking_id, sender_id, text);
  return getMessageById.get(info.lastInsertRowid);
}

// --------------------------------------------------------------- signals ---
const insertSignal = db.prepare('INSERT INTO signals (booking_id, sender_id, type, data) VALUES (?, ?, ?, ?)');
const listSignalsSince = db.prepare('SELECT * FROM signals WHERE booking_id = ? AND id > ? ORDER BY id ASC LIMIT 200');
const getSignalById = db.prepare('SELECT * FROM signals WHERE id = ?');

function createSignal(booking_id, sender_id, type, data) {
  const info = insertSignal.run(booking_id, sender_id, type, JSON.stringify(data ?? {}));
  return getSignalById.get(info.lastInsertRowid);
}

// -------------------------------------------------------------- settings ---
const getSettings = db.prepare('SELECT * FROM settings WHERE id = 1');
const updateSettings = db.prepare(`
  UPDATE settings SET post_fee_cents = ?, chat_fee_cents = ?, video_fee_cents = ?,
    bkash_instructions = ?, rocket_instructions = ?, card_instructions = ?, support_contact = ?
  WHERE id = 1`);

function publicSettings(row) {
  // NEVER expose bkash/rocket numbers here.
  return {
    post_fee_cents: row.post_fee_cents,
    chat_fee_cents: row.chat_fee_cents,
    video_fee_cents: row.video_fee_cents,
    card_instructions: row.card_instructions || '',
    support_contact: row.support_contact || '',
  };
}

module.exports = {
  db,
  DB_PATH,
  MESSAGES_PER_PACK,
  // users / sessions
  getUserByEmail, getUserById, countUsers, createUser, publicUser, publicProfile,
  publicProfileCard, verificationFlags, listProfiles,
  updateProfile,
  // email verification codes
  setEmailVerified, setPhoneVerified,
  insertEmailCode, getLatestEmailCode, deleteEmailCodes, incEmailCodeAttempts,
  createSession, userForToken, deleteSessionByToken,
  // listings
  getListingById, getListingByPaymentCode, createListing, searchApproved,
  listMine, listApprovedByUser, setListingStatus, listPending,
  // bookings
  getBookingById, getBookingByCode, createBooking, setBookingStatus,
  setBookingPayment, listBookingsForUser, listAllBookings,
  listAwaitingConfirmation, countBookingsByStatus, countListingsByStatus,
  // message packs
  createPack, getPackById, setPackStatus, setPackPayment,
  listPacksForBooking, listPacksAwaitingConfirmation, grantMessages, packShape,
  // messages / signals
  createMessage, createMessageChecked, listMessages, listMessagesSince,
  createSignal, listSignalsSince,
  // settings
  getSettings, updateSettings, publicSettings,
};
