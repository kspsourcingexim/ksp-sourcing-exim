# Verification setup — KSP Sourcing EXIM

Users verify their account with their **email** (6-digit code) and their
**phone number** (SMS code). Both are needed before a user can post a
listing or book a chat/video call. Browsing is free for everyone, and the
owner account is always treated as verified.

**Nothing here is a secret value** — this file only names the variables.
Put the real values in Render → your service → Environment. The app
starts and runs even when none of these are set; verification then shows
"being set up" and posting/booking stays blocked until it is configured.

## Environment variables (Render)

| Variable | What it is | Where to get it |
|---|---|---|
| `GMAIL_USER` | The Gmail address that sends the email codes | Any Gmail account the owner controls (e.g. mdksp42@gmail.com) |
| `GMAIL_APP_PASSWORD` | Gmail **app password** (16 characters, no spaces) — NOT the normal Gmail password | Google Account → Security → 2-Step Verification (must be ON) → App passwords → create one for "Mail" |
| `FIREBASE_API_KEY` | Firebase web API key (public — it only identifies the project) | Firebase Console → your project → Project settings → General → "Your apps" → Web app |
| `FIREBASE_AUTH_DOMAIN` | e.g. `your-project.firebaseapp.com` | Same place as above |
| `FIREBASE_PROJECT_ID` | e.g. `your-project` | Same place as above |
| `FIREBASE_APP_ID` | e.g. `1:1234567890:web:abcdef...` | Same place as above |
| `FIREBASE_SERVICE_ACCOUNT` | The **whole service-account JSON** pasted as one line (it is a secret — never share it or commit it) | Firebase Console → Project settings → Service accounts → Generate new private key |

Optional (only if the owner uses their own SMTP server instead of Gmail):

| Variable | What it is |
|---|---|
| `SMTP_HOST` | SMTP server host, e.g. `smtp.example.com` |
| `SMTP_PORT` | SMTP port, default `587` |
| `SMTP_SECURE` | `true` for port 465, otherwise `false` |
| `SMTP_USER` / `SMTP_PASS` | SMTP login (if the server needs one) |
| `SMTP_FROM` | The "from" address shown on the emails |

## Firebase setup steps (free)

1. Go to [Firebase Console](https://console.firebase.google.com) → Add project
   (any name, e.g. `ksp-sourcing-exim`). Google Analytics is optional.
2. Build → Authentication → Get started → Sign-in method → enable
   **Phone**. This is the free tier: **10 SMS per day** for phone sign-in.
   If the site grows past that, Firebase's paid Blaze plan is needed.
3. Authentication → Settings → **Authorized domains** → add
   `ksp-sourcing-exim.onrender.com` (and `localhost` for local testing).
   Without this, the SMS step fails in the browser with "unauthorized domain".
4. Project settings → General → "Your apps" → Web app ( `</>` ) → copy the
   four web values into the `FIREBASE_*` variables above.
5. Project settings → Service accounts → Generate new private key → paste
   the whole JSON file content as `FIREBASE_SERVICE_ACCOUNT`.

## Gmail setup steps (free)

1. Turn on 2-Step Verification for the Gmail account
   (Google Account → Security → 2-Step Verification).
2. Security → App passwords → select app "Mail", device "Other" → copy the
   16-character password (no spaces) into `GMAIL_APP_PASSWORD`.
3. Gmail's free sending limit is about 500 emails per day — far above what
   verification codes need.

## Owner manual verification (when automatic verification is not set up yet)

Until `GMAIL_USER` + `GMAIL_APP_PASSWORD` are set, email codes cannot be
sent — so a new user could never become verified and could never post or
book. The owner can unblock them manually instead:

- **Owner panel → "Users & verification"** lists every user with their
  email/phone verification state and **Verify email** / **Verify phone**
  buttons (shown only for the flags that are still missing).
- API: `GET /api/admin/users` (owner only) and
  `POST /api/admin/users/:id/verify` with `{ "email": true }` and/or
  `{ "phone": true }` (owner only; 400 when neither flag is given,
  404 for an unknown user). Non-owners get `403`.
- Manual verification does **not** replace the automatic code paths —
  `/api/verify/email/send|confirm` and `/api/verify/phone/confirm` keep
  working exactly as before, and a user verified manually shows the same
  ✓ Verified badge as one verified by code.

## How verification works

- **Email:** the user opens My profile → "Send code". The server creates a
  random 6-digit code, stores only its salted SHA-256 hash (never the plain
  code), and emails it. The code expires in **10 minutes**, a new code can
  be requested after **60 seconds**, and **5 wrong attempts** lock that
  code (a new code must be requested).
- **Phone:** the user opens My profile → "Send SMS code". The browser loads
  the Firebase SDK from Google's CDN, shows an invisible reCAPTCHA, and
  Firebase texts a code to the phone number on the user's profile. The
  user types the code, the browser gets a Firebase ID token, and the
  server checks the token with firebase-admin. The phone number in the
  token must match the number on the profile.
- **Badges:** the public profile shows a green **✓ Verified** badge only
  when both email and phone are verified; otherwise it shows small
  "Email verified" / "Phone verified" badges for whichever one is done.
- **Gates:** posting a listing (`POST /api/listings`) and booking
  (`POST /api/bookings`) return `403 not_verified` until both are done.
  The owner account (mdksp42@gmail.com) is always treated as verified.

## What works without configuration

- The site starts, browsing, signup/login, profiles and the market all work.
- `/api/config` reports `email_configured: false` / `phone_configured: false`.
- Email send returns `503 not_configured` with a clear message; the profile
  page shows "Email verification is being set up".
- Phone confirm returns `503 not_configured`; the profile page shows
  "Phone verification is being set up" and the Firebase SDK is never loaded.

---

## Persistent database — Turso (free tier)

Render's free disk is **ephemeral**: the local SQLite file (`./data/ksp.db`)
is wiped on every redeploy/restart — that is how the saved support contact
was lost. The app now supports **Turso** (libsql, free tier) so accounts,
listings, bookings and settings survive restarts. When the two variables
below are set, the app uses Turso; when they are absent it uses the local
SQLite file exactly as before (local development and tests are unchanged).

| Variable | What it is | Where to get it |
|---|---|---|
| `TURSO_DATABASE_URL` | The database URL, e.g. `libsql://ksp-sourcing-exim-username.turso.io` | Turso dashboard → your database → URL (or `turso db show <name> --url`) |
| `TURSO_AUTH_TOKEN` | The auth token (a secret — never share it or commit it) | Turso dashboard → your database → "Create token" (or `turso db tokens create <name>`) |

### Turso setup steps (free)

1. Create a free account at [turso.tech](https://turso.tech) (no card needed
   for the free tier) and create a database, e.g. `ksp-sourcing-exim`.
   (Or with the Turso CLI: `turso db create ksp-sourcing-exim`.)
2. Copy the database URL into `TURSO_DATABASE_URL` and create a token
   into `TURSO_AUTH_TOKEN` in Render → your service → Environment.
3. Save in Render — the service redeploys and connects to Turso. The
   tables are created automatically on first start (same schema as the
   local SQLite file).
4. **Migrating existing data:** the local `./data/ksp.db` does NOT move
   itself. If the local file already has accounts/listings/settings worth
   keeping, dump it once and load it into Turso before the first Turso
   start, e.g. `sqlite3 data/ksp.db .dump > dump.sql` then
   `turso db shell ksp-sourcing-exim < dump.sql`. Or simply re-enter the
   few settings (support contact, payment instructions) in the owner
   panel after switching. The owner account is re-created from
   `OWNER_EMAIL` / `OWNER_PASSWORD` on first Turso start if it does not
   exist yet.

### Behavior notes

- Without these two variables the app behaves exactly as before (local
  SQLite file). Nothing else needs to change.
- If the variables are set but Turso is unreachable (wrong URL/token),
  the server still starts and serves the homepage and `/api/health`, but
  every database call returns a 500 error and the startup log says
  `Database init failed (turso)` — fix the two variables and redeploy.
- Turso's free tier has usage limits (rows read/written and storage);
  this marketplace's traffic is far below them at launch.
