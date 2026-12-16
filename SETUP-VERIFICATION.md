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
