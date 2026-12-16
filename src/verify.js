// src/verify.js — email + phone verification helpers.
// Everything here degrades gracefully: if the credentials are not set in
// the environment, the app still starts and runs, and the routes report
// clearly that verification is not configured yet. No secret is ever
// hardcoded here — all of it comes from environment variables (see
// SETUP-VERIFICATION.md).
'use strict';

const crypto = require('crypto');

let nodemailer = null;
let fbApp = null; // { initializeApp, cert, getApps } from firebase-admin/app
let getAuthFn = null;
try { nodemailer = require('nodemailer'); } catch (e) { /* optional dep missing */ }
try {
  fbApp = require('firebase-admin/app');
  ({ getAuth: getAuthFn } = require('firebase-admin/auth'));
} catch (e) { /* optional dep missing */ }

// ------------------------------------------------------------------ email --
// Custom SMTP wins when set (handy for a self-hosted SMTP server or tests);
// otherwise Gmail with an app password. Both need env vars — nothing is
// hardcoded.
function emailConfigured() {
  if (process.env.SMTP_HOST) return true;
  return !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

let transporter; // undefined = not tried yet; null = not configured
function mailTransport() {
  if (transporter !== undefined) return transporter;
  if (!nodemailer) { transporter = null; return transporter; }
  try {
    if (process.env.SMTP_HOST) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
          : undefined,
      });
    } else if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      });
    } else {
      transporter = null;
    }
  } catch (e) {
    console.error('Email transport setup failed:', e.message);
    transporter = null;
  }
  return transporter;
}

function emailFrom() {
  if (process.env.SMTP_HOST) return process.env.SMTP_FROM || process.env.SMTP_USER || 'KSP Sourcing EXIM';
  return process.env.GMAIL_USER || 'KSP Sourcing EXIM';
}

async function sendEmailCode(to, code) {
  const t = mailTransport();
  if (!t) {
    const err = new Error('Email verification is not set up yet. The owner needs to add the email settings first.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }
  await t.sendMail({
    from: `"KSP Sourcing EXIM" <${emailFrom()}>`,
    to,
    subject: `Your KSP Sourcing EXIM verification code: ${code}`,
    text: `Your KSP Sourcing EXIM email verification code is: ${code}\n\nIt expires in 10 minutes. Do not share this code with anyone.`,
    html: `<p>Your KSP Sourcing EXIM email verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p><p>It expires in 10 minutes. Do not share this code with anyone.</p>`,
  });
}

// ------------------------------------------------------------------ phone --
// Firebase web config for the browser (public values only — the API key is
// not a secret, it only identifies the project; the service account key is
// the secret and never leaves the server).
function firebaseWebConfig() {
  const { FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, FIREBASE_APP_ID } = process.env;
  if (!FIREBASE_API_KEY || !FIREBASE_AUTH_DOMAIN || !FIREBASE_PROJECT_ID || !FIREBASE_APP_ID) return null;
  return {
    apiKey: FIREBASE_API_KEY,
    authDomain: FIREBASE_AUTH_DOMAIN,
    projectId: FIREBASE_PROJECT_ID,
    appId: FIREBASE_APP_ID,
  };
}
function phoneConfigured() { return !!firebaseWebConfig(); }

let adminAuth; // undefined = not tried yet; null = not configured/failed
function firebaseAdminAuth() {
  if (adminAuth !== undefined) return adminAuth;
  adminAuth = null;
  if (!fbApp || !getAuthFn) return adminAuth;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return adminAuth;
  try {
    const creds = JSON.parse(raw);
    const app = fbApp.getApps().length
      ? fbApp.getApps()[0]
      : fbApp.initializeApp({ credential: fbApp.cert(creds) });
    adminAuth = getAuthFn(app);
  } catch (e) {
    console.error('Firebase Admin init failed:', e.message);
    adminAuth = null;
  }
  return adminAuth;
}

// Verify a Firebase ID token (from the phone sign-in on the client) and
// return the phone number it was issued for, or throw.
async function verifyFirebaseIdToken(idToken) {
  const auth = firebaseAdminAuth();
  if (!auth) {
    const err = new Error('Phone verification is not set up yet. The owner needs to add the Firebase settings first.');
    err.code = 'PHONE_NOT_CONFIGURED';
    throw err;
  }
  const decoded = await auth.verifyIdToken(idToken);
  if (!decoded.phone_number) {
    const err = new Error('This sign-in has no phone number attached. Please sign in with your phone number.');
    err.code = 'NO_PHONE_IN_TOKEN';
    throw err;
  }
  return decoded.phone_number;
}

// ------------------------------------------------------------ code helpers --
// 6-digit codes, stored as salted SHA-256 hashes (never plain text).
function newEmailCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}
function hashEmailCode(code, salt) {
  return crypto.createHash('sha256').update(`${salt}:${code}`).digest('hex');
}
function emailCodeMatches(code, row) {
  if (!row) return false;
  const expect = Buffer.from(hashEmailCode(code, row.salt), 'hex');
  const actual = Buffer.from(row.code_hash, 'hex');
  if (expect.length !== actual.length) return false;
  return crypto.timingSafeEqual(expect, actual);
}

module.exports = {
  emailConfigured,
  sendEmailCode,
  firebaseWebConfig,
  phoneConfigured,
  verifyFirebaseIdToken,
  newEmailCode,
  hashEmailCode,
  emailCodeMatches,
};
