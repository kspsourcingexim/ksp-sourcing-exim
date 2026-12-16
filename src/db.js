// src/db.js — ALL SQL lives in this module.
// It exposes a small async data-access API. Two backends:
//
//   * Default: local better-sqlite3 file (./data/ksp.db) — exactly as before.
//   * Turso: when TURSO_DATABASE_URL is set (and TURSO_AUTH_TOKEN, unless
//     the URL is a local file: URL), @libsql/client talks to Turso/libsql.
//     This is what keeps data alive across Render restarts/redeploys,
//     because Render's free disk is ephemeral and wipes the local file.
//
// The two backends share one SQL dialect (SQLite) and one API: every
// exported helper returns a Promise, and prepared statements expose async
// .get/.all/.run. Callers never touch the raw driver. libsql returns
// integers as BigInt, so rows are normalized to plain Numbers here.
'use strict';

const fs = require('fs');
const path = require('path');

const TURSO_URL = (process.env.TURSO_DATABASE_URL || '').trim();
const TURSO_TOKEN = (process.env.TURSO_AUTH_TOKEN || '').trim();
// Optional fallback for the support contact (e.g. '✉️mdksp42@gmail.com 📞 01766497853').
// Render's free disk is ephemeral, so a redeploy wipes the settings row;
// seeding from this env var on every start means the contact survives a
// restart even before the database moves to Turso. It only fills an EMPTY
// value — a contact saved in the owner panel is never overwritten.
const SUPPORT_CONTACT = (process.env.SUPPORT_CONTACT || '').trim();
const DB_MODE = TURSO_URL ? 'turso' : 'sqlite';
if (DB_MODE === 'turso' && !TURSO_URL.startsWith('file:') && !TURSO_TOKEN) {
  throw new Error('TURSO_DATABASE_URL is set but TURSO_AUTH_TOKEN is missing.');
}

function resolveDbPath() {
  const raw = process.env.DATABASE_URL || process.env.DB_PATH || './data/ksp.db';
  let p = raw.trim();
  if (p.startsWith('file:')) p = p.slice(5);
  // Reject non-file DATABASE_URLs loudly instead of silently misbehaving.
  // (Remote databases go through TURSO_DATABASE_URL, not DATABASE_URL.)
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(p)) {
    throw new Error(`DATABASE_URL must be a file path (got ${raw}). Use TURSO_DATABASE_URL for a remote libsql database.`);
  }
  return path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
}

// Local path is kept even in Turso mode: server.js writes the generated
// owner-credentials file next to it.
const DB_PATH = resolveDbPath();

let sqliteDb = null;
let libsqlClient = null;
if (DB_MODE === 'sqlite') {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const Database = require('better-sqlite3');
  sqliteDb = new Database(DB_PATH);
  sqliteDb.pragma('journal_mode = WAL');
  sqliteDb.pragma('foreign_keys = ON');
} else {
  const { createClient } = require('@libsql/client');
  libsqlClient = createClient({
    url: TURSO_URL,
    ...(TURSO_TOKEN ? { authToken: TURSO_TOKEN } : {}),
  });
}

// The raw driver (better-sqlite3 Database, or the libsql client). Exported
// for diagnostics only — callers must use the helpers below, never this.
const db = sqliteDb || libsqlClient;

// ------------------------------------------------------------ row helpers ---
// libsql returns integers as BigInt; normalize rows to plain Numbers so
// `=== 1` checks and JSON serialization work identically on both backends.
function toNumber(v) { return typeof v === 'bigint' ? Number(v) : v; }
function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) out[k] = toNumber(v);
  return out;
}

// --------------------------------------------------------- raw primitives ---
// Used by init() (which runs before `ready` resolves, so it must not wait
// on it) and by the statement wrappers below.
async function rawGet(sql, ...args) {
  if (sqliteDb) return normalizeRow(sqliteDb.prepare(sql).get(...args));
  const r = await libsqlClient.execute({ sql, args });
  return r.rows.length ? normalizeRow(r.rows[0]) : undefined;
}
async function rawRun(sql, ...args) {
  if (sqliteDb) {
    const info = sqliteDb.prepare(sql).run(...args);
    return { lastInsertRowid: Number(info.lastInsertRowid), changes: info.changes };
  }
  const r = await libsqlClient.execute({ sql, args });
  return { lastInsertRowid: Number(r.lastInsertRowid ?? 0), changes: r.rowsAffected };
}
async function rawExec(sql) {
  if (sqliteDb) sqliteDb.exec(sql);
  else await libsqlClient.executeMultiple(sql);
}

// Prepared-statement wrapper with the better-sqlite3 shape (.get/.all/.run),
// but async on both backends. Statements wait for init() to finish first.
let readySettled = Promise.resolve();
function prepare(sql) {
  return {
    get: async (...args) => { await readySettled; return rawGet(sql, ...args); },
    all: async (...args) => {
      await readySettled;
      if (sqliteDb) return sqliteDb.prepare(sql).all(...args).map(normalizeRow);
      const r = await libsqlClient.execute({ sql, args });
      return r.rows.map(normalizeRow);
    },
    run: async (...args) => { await readySettled; return rawRun(sql, ...args); },
  };
}

// ---------------------------------------------------------------- schema ---
const SCHEMA_SQL = `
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
`;

// ------------------------------------------------------------- seed (once) ---
// Settings row: posting is FREE (post $0) / chat $2 per 5 messages / video $5.
// bKash/Rocket point at the owner's number; card + support stay EMPTY until
// the owner fills them. No demo users, listings or bookings are ever seeded.
const OWNER_NUMBER = '01851133948';

async function hasColumn(table, col) {
  const row = await rawGet(
    `SELECT COUNT(*) AS n FROM pragma_table_info('${table}') WHERE name = ?`, col);
  return !!row && row.n > 0;
}

async function init() {
  try {
    await rawExec(SCHEMA_SQL);
    await rawRun(`
      INSERT INTO settings (id, post_fee_cents, chat_fee_cents, video_fee_cents,
        bkash_instructions, rocket_instructions, card_instructions, support_contact)
      VALUES (1, 0, 200, 500, ?, ?, '', '')
      ON CONFLICT(id) DO NOTHING`,
      `bKash Personal — Send Money to ${OWNER_NUMBER}. Reference: your meeting code.`,
      `Rocket — Send Money to ${OWNER_NUMBER}. Reference: your meeting code.`,
    );
    // Posting became free: make sure any DB seeded with the old $1 post fee
    // is brought to $0 (the post-fee field is no longer editable in the UI).
    await rawRun('UPDATE settings SET post_fee_cents = 0 WHERE id = 1');
    // C2(b): seed the support contact from the SUPPORT_CONTACT env var when
    // the stored value is empty (fresh DB after a redeploy/restart). The
    // owner panel's saved value always wins — this never overwrites it.
    if (SUPPORT_CONTACT) {
      await rawRun(
        "UPDATE settings SET support_contact = ? WHERE id = 1 AND (support_contact IS NULL OR support_contact = '')",
        SUPPORT_CONTACT);
    }
    // Add msg columns to bookings created before they existed (idempotent).
    for (const col of ['msg_allowance', 'msg_used']) {
      if (!(await hasColumn('bookings', col))) {
        await rawExec(`ALTER TABLE bookings ADD COLUMN ${col} INTEGER NOT NULL DEFAULT 0`);
      }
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
      if (!(await hasColumn('users', col))) {
        await rawExec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
      }
    }
    // Verification flags on users (idempotent). The owner account is always
    // treated as verified (see verificationFlags below).
    for (const [col, def] of [
      ['email_verified', 'INTEGER NOT NULL DEFAULT 0'],
      ['phone_verified', 'INTEGER NOT NULL DEFAULT 0'],
    ]) {
      if (!(await hasColumn('users', col))) {
        await rawExec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
      }
    }
  } catch (e) {
    console.error(`Database init failed (${DB_MODE}):`, e.message);
    if (DB_MODE === 'sqlite') throw e;
    // Turso: do not crash the process on a bad/ unreachable URL — the
    // server still starts so the failure is visible, and every DB call
    // surfaces the error until the Turso settings are fixed.
  }
}

// Resolves when init() finished (successfully or, on Turso, after logging
// the failure). server.js awaits this before creating the owner account.
const ready = init();
readySettled = ready.catch(() => {});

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

const getUserByEmail = prepare('SELECT * FROM users WHERE email = ?');
const getUserById = prepare('SELECT * FROM users WHERE id = ?');
const listAllUsersStmt = prepare('SELECT * FROM users ORDER BY id DESC');
const insertUser = prepare(
  'INSERT INTO users (name, email, password_hash, role, is_owner) VALUES (?, ?, ?, ?, ?)');
const countUsers = prepare('SELECT COUNT(*) AS n FROM users');
const updateProfileStmt = prepare(
  'UPDATE users SET name = ?, photo = ?, address = ?, company = ?, about = ?, title = ?, bio = ?, description = ?, phone = ? WHERE id = ?');
const setPhoneStmt = prepare('UPDATE users SET phone = ? WHERE id = ?');

async function updateProfile(userId, { name, photo, address, company, about, title, bio, description, phone }) {
  await updateProfileStmt.run(name, photo || '', address || '', company || '', about || '',
    title || '', bio || '', description || '', phone || '', userId);
  return publicUser(await getUserById.get(userId));
}

async function createUser({ name, email, password_hash, role, is_owner = 0 }) {
  const info = await insertUser.run(name, email, password_hash, role, is_owner ? 1 : 0);
  return publicUser(await getUserById.get(info.lastInsertRowid));
}

// Set the phone number directly (used when phone verification confirms a
// number the profile did not have yet).
async function setUserPhone(userId, phone) {
  await setPhoneStmt.run(phone, userId);
}

// ---------------------------------------------------------- verification ---
const setEmailVerifiedStmt = prepare('UPDATE users SET email_verified = 1 WHERE id = ?');
const setPhoneVerifiedStmt = prepare('UPDATE users SET phone_verified = 1 WHERE id = ?');
const insertEmailCode = prepare(
  'INSERT INTO email_codes (user_id, code_hash, salt, expires_at) VALUES (?, ?, ?, ?)');
const getLatestEmailCode = prepare(
  'SELECT * FROM email_codes WHERE user_id = ? ORDER BY id DESC LIMIT 1');
const deleteEmailCodes = prepare('DELETE FROM email_codes WHERE user_id = ?');
const incEmailCodeAttempts = prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?');
// Users who filled in at least one profile field (not just signed up),
// newest first. Used by the public profiles list.
const listProfiledUsers = prepare(`
  SELECT * FROM users
  WHERE photo <> '' OR title <> '' OR bio <> '' OR description <> ''
     OR company <> '' OR address <> '' OR phone <> ''
  ORDER BY id DESC`);

async function setEmailVerified(userId) { await setEmailVerifiedStmt.run(userId); }
async function setPhoneVerified(userId) { await setPhoneVerifiedStmt.run(userId); }
async function listProfiles() { return (await listProfiledUsers.all()).map(publicProfileCard); }
// All users, newest first — owner panel only (manual verification).
async function listAllUsers() { return (await listAllUsersStmt.all()).map(publicUser); }

// -------------------------------------------------------------- sessions ---
const insertSession = prepare('INSERT INTO sessions (user_id, token) VALUES (?, ?)');
const getSessionUser = prepare(`
  SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`);
const deleteSession = prepare('DELETE FROM sessions WHERE token = ?');

async function createSession(userId, token) { await insertSession.run(userId, token); }
async function userForToken(token) { return publicUser(await getSessionUser.get(token)) || null; }
async function deleteSessionByToken(token) { await deleteSession.run(token); }

// -------------------------------------------------------------- listings ---
const listApproved = prepare(`
  SELECT l.*, u.name AS seller_name
  FROM listings l JOIN users u ON u.id = l.user_id
  WHERE l.status = 'approved'
  ORDER BY l.id DESC`);
const getListingById = prepare('SELECT * FROM listings WHERE id = ?');
const getListingByPaymentCode = prepare('SELECT * FROM listings WHERE payment_code = ?');
const insertListing = prepare(`
  INSERT INTO listings (user_id, type, category, title, description, quantity, unit,
    price, currency, status, fee_cents, payment_code)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`);
const listMine = prepare('SELECT * FROM listings WHERE user_id = ? ORDER BY id DESC');
const listApprovedByUser = prepare(`
  SELECT l.*, u.name AS seller_name
  FROM listings l JOIN users u ON u.id = l.user_id
  WHERE l.user_id = ? AND l.status = 'approved'
  ORDER BY l.id DESC`);
const setListingStatus = prepare("UPDATE listings SET status = ? WHERE id = ?");
const listPending = prepare("SELECT * FROM listings WHERE status = 'pending' ORDER BY id ASC");

function publicListing(row) {
  if (!row) return null;
  const { user_id, payment_code, ...rest } = row; // never leak the payment code publicly
  return { ...rest, seller_id: user_id }; // seller_id is the public profile link target
}

async function createListing({ user_id, type, category, title, description, quantity, unit, price, currency, fee_cents, payment_code }) {
  const info = await insertListing.run(user_id, type, category, title, description || '', quantity || '', unit || '', price ?? null, currency || 'USD', fee_cents, payment_code);
  return getListingById.get(info.lastInsertRowid);
}

async function searchApproved({ q, category, type }) {
  let rows = await listApproved.all();
  if (category) rows = rows.filter((r) => r.category === category);
  if (type) rows = rows.filter((r) => r.type === type);
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter((r) => `${r.title} ${r.description} ${r.category}`.toLowerCase().includes(needle));
  }
  return rows.map(publicListing);
}

// -------------------------------------------------------------- bookings ---
const getBookingById = prepare('SELECT * FROM bookings WHERE id = ?');
const getBookingByCode = prepare('SELECT * FROM bookings WHERE meeting_code = ?');
const insertBooking = prepare(`
  INSERT INTO bookings (meeting_code, listing_id, buyer_id, seller_id, kind, fee_cents, status)
  VALUES (?, ?, ?, ?, ?, ?, 'pending_payment')`);
const setBookingStatus = prepare('UPDATE bookings SET status = ? WHERE id = ?');
const setBookingPayment = prepare("UPDATE bookings SET transaction_id = ?, status = 'payment_submitted' WHERE id = ?");
const listBookingsForUser = prepare(`
  SELECT * FROM bookings WHERE buyer_id = ? OR seller_id = ? ORDER BY id DESC`);
const listAllBookings = prepare(`
  SELECT * FROM bookings
  ORDER BY CASE status WHEN 'payment_submitted' THEN 0 WHEN 'pending_payment' THEN 1 ELSE 2 END, id DESC`);
const listAwaitingConfirmation = prepare(
  "SELECT * FROM bookings WHERE status = 'payment_submitted' ORDER BY id ASC");
const countBookingsByStatus = prepare('SELECT status, COUNT(*) AS n FROM bookings GROUP BY status');
const countListingsByStatus = prepare('SELECT status, COUNT(*) AS n FROM listings GROUP BY status');

async function createBooking({ meeting_code, listing_id, buyer_id, seller_id, kind, fee_cents }) {
  const info = await insertBooking.run(meeting_code, listing_id, buyer_id, seller_id, kind, fee_cents);
  return getBookingById.get(info.lastInsertRowid);
}

// ---------------------------------------------------------- message packs ---
const MESSAGES_PER_PACK = 5;
const insertPack = prepare(`
  INSERT INTO message_packs (booking_id, buyer_id, fee_cents, status)
  VALUES (?, ?, ?, 'pending_payment')`);
const getPackById = prepare('SELECT * FROM message_packs WHERE id = ?');
const setPackStatus = prepare('UPDATE message_packs SET status = ? WHERE id = ?');
const setPackPayment = prepare("UPDATE message_packs SET transaction_id = ?, status = 'payment_submitted' WHERE id = ?");
const listPacksForBooking = prepare('SELECT * FROM message_packs WHERE booking_id = ? ORDER BY id ASC');
const listPacksAwaitingConfirmation = prepare(
  "SELECT * FROM message_packs WHERE status = 'payment_submitted' ORDER BY id ASC");
const grantMessages = prepare('UPDATE bookings SET msg_allowance = msg_allowance + ? WHERE id = ?');

async function createPack({ booking_id, buyer_id, fee_cents }) {
  const info = await insertPack.run(booking_id, buyer_id, fee_cents);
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
const insertMessage = prepare('INSERT INTO messages (booking_id, sender_id, text) VALUES (?, ?, ?)');
const listMessages = prepare('SELECT * FROM messages WHERE booking_id = ? ORDER BY id ASC LIMIT 200');
const listMessagesSince = prepare('SELECT * FROM messages WHERE booking_id = ? AND id > ? ORDER BY id ASC LIMIT 200');
const getMessageById = prepare('SELECT * FROM messages WHERE id = ?');
const incMsgUsed = prepare('UPDATE bookings SET msg_used = msg_used + 1 WHERE id = ?');

// Send a message, enforcing the chat pack allowance atomically.
// Chat bookings: the room's total messages (both sides) may not exceed the
// confirmed allowance; when the pack is used up the error code is PACK_EMPTY.
// Video bookings: unlimited messages.
async function createMessageChecked(booking, sender_id, text) {
  if (DB_MODE === 'turso') {
    const tx = await libsqlClient.transaction('write');
    try {
      const r = await tx.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [booking.id] });
      const row = r.rows.length ? normalizeRow(r.rows[0]) : null;
      if (booking.kind === 'chat') {
        if (!row || row.msg_used >= row.msg_allowance) {
          const err = new Error('Message pack used up. Buy another $2 pack to send 5 more messages.');
          err.code = 'PACK_EMPTY';
          throw err;
        }
      }
      const ins = await tx.execute({
        sql: 'INSERT INTO messages (booking_id, sender_id, text) VALUES (?, ?, ?)',
        args: [booking.id, sender_id, text],
      });
      if (booking.kind === 'chat') {
        await tx.execute({ sql: 'UPDATE bookings SET msg_used = msg_used + 1 WHERE id = ?', args: [booking.id] });
      }
      const m = await tx.execute({
        sql: 'SELECT * FROM messages WHERE id = ?',
        args: [Number(ins.lastInsertRowid)],
      });
      await tx.commit();
      return normalizeRow(m.rows[0]);
    } catch (e) {
      try { await tx.rollback(); } catch {}
      throw e;
    }
  }
  // Local SQLite: the original synchronous transaction, wrapped.
  return sqliteCreateMessageChecked(booking, sender_id, text);
}

const sqliteCreateMessageChecked = (booking, sender_id, text) => {
  if (booking.kind === 'chat') {
    const row = sqliteDb.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
    if (row.msg_used >= row.msg_allowance) {
      const err = new Error('Message pack used up. Buy another $2 pack to send 5 more messages.');
      err.code = 'PACK_EMPTY';
      throw err;
    }
    const info = sqliteDb.prepare('INSERT INTO messages (booking_id, sender_id, text) VALUES (?, ?, ?)').run(booking.id, sender_id, text);
    sqliteDb.prepare('UPDATE bookings SET msg_used = msg_used + 1 WHERE id = ?').run(booking.id);
    return normalizeRow(sqliteDb.prepare('SELECT * FROM messages WHERE id = ?').get(Number(info.lastInsertRowid)));
  }
  const info = sqliteDb.prepare('INSERT INTO messages (booking_id, sender_id, text) VALUES (?, ?, ?)').run(booking.id, sender_id, text);
  return normalizeRow(sqliteDb.prepare('SELECT * FROM messages WHERE id = ?').get(Number(info.lastInsertRowid)));
};

async function createMessage(booking_id, sender_id, text) {
  const info = await insertMessage.run(booking_id, sender_id, text);
  return getMessageById.get(info.lastInsertRowid);
}

// --------------------------------------------------------------- signals ---
const insertSignal = prepare('INSERT INTO signals (booking_id, sender_id, type, data) VALUES (?, ?, ?, ?)');
const listSignalsSince = prepare('SELECT * FROM signals WHERE booking_id = ? AND id > ? ORDER BY id ASC LIMIT 200');
const getSignalById = prepare('SELECT * FROM signals WHERE id = ?');

async function createSignal(booking_id, sender_id, type, data) {
  const info = await insertSignal.run(booking_id, sender_id, type, JSON.stringify(data ?? {}));
  return getSignalById.get(info.lastInsertRowid);
}

// -------------------------------------------------------------- settings ---
const getSettings = prepare('SELECT * FROM settings WHERE id = 1');
const updateSettings = prepare(`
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
  DB_MODE,
  ready,
  MESSAGES_PER_PACK,
  // users / sessions
  getUserByEmail, getUserById, countUsers, createUser, publicUser, publicProfile,
  publicProfileCard, verificationFlags, listProfiles, listAllUsers,
  updateProfile, setUserPhone,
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
