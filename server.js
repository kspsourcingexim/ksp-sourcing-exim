// server.js — KSP Sourcing EXIM backend.
// Run: npm install && npm start   (listens on $PORT, default 3000)
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const db = require('./src/db');
const { hashPassword, authOptional } = require('./src/auth');
const routes = require('./src/routes');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// ------------------------------------------------------------ owner bootstrap
// Owner account is created on first start from OWNER_EMAIL (default
// mdksp42@gmail.com). Password comes from OWNER_PASSWORD; if unset, a random
// secure password is generated, printed ONCE to the console, and written to
// data/owner-credentials.txt (gitignored — never commit it). Change it after
// first login by editing the user row or re-seeding with OWNER_PASSWORD set.
(function bootstrapOwner() {
  const email = (process.env.OWNER_EMAIL || 'mdksp42@gmail.com').trim().toLowerCase();
  if (db.getUserByEmail.get(email)) return; // owner already exists
  let password = process.env.OWNER_PASSWORD;
  let generated = false;
  if (!password) {
    password = crypto.randomBytes(12).toString('base64url');
    generated = true;
  }
  db.createUser({
    name: 'KSP Sourcing EXIM Owner', email, password_hash: hashPassword(password),
    role: 'seller', is_owner: 1,
  });
  if (generated) {
    const file = path.join(path.dirname(db.DB_PATH), 'owner-credentials.txt');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file,
      `KSP Sourcing EXIM — owner credentials (generated on first start)\n` +
      `Email: ${email}\nPassword: ${password}\n\n` +
      `Keep this file private and delete it after saving the password somewhere safe.\n`,
      { mode: 0o600 });
    console.log('==============================================================');
    console.log(`Owner account created: ${email}`);
    console.log(`Owner password (generated, shown once): ${password}`);
    console.log(`Also saved to ${file} — delete it after saving the password.`);
    console.log('==============================================================');
  } else {
    console.log(`Owner account created: ${email} (password from OWNER_PASSWORD)`);
  }
})();

// ------------------------------------------------------------ security headers
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self)');
  next();
});

app.use(express.json({ limit: '1mb' }));

// ------------------------------------------- simple in-memory rate limiting
// Auth endpoints only: 30 attempts per IP per 10 minutes. Enough to slow
// brute force; not a substitute for a WAF on a hostile network.
const authHits = new Map();
function authRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || 'unknown';
  const hits = (authHits.get(key) || []).filter((t) => now - t < 10 * 60 * 1000);
  hits.push(now);
  authHits.set(key, hits);
  if (hits.length > 30) {
    return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
  }
  next();
}
app.use('/api/auth/signup', authRateLimit);
app.use('/api/auth/login', authRateLimit);

// ---------------------------------------------------------------------- API
app.use(authOptional); // populates req.user from Bearer token (or null)
app.use('/api', routes);

// ------------------------------------------------- static frontend + fallback
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  const index = path.join(publicDir, 'index.html');
  if (fs.existsSync(index)) return res.sendFile(index);
  res.status(404).json({ error: 'Not found.' });
});

// ---------------------------------------------------------------- error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`KSP Sourcing EXIM listening on port ${PORT} (DB: ${db.DB_PATH})`);
});
