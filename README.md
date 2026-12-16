# KSP Sourcing EXIM — Backend

Standalone deployable Node.js backend for **KSP Sourcing EXIM**, a Bangladesh
export marketplace (Bangladeshi sellers + foreign buyers: post offers, book a
chat/video meeting, pay manually via bKash/Rocket, owner confirms, then chat
and WebRTC video open).

Stack: **Node.js 24, Express, better-sqlite3** (synchronous SQLite) by
default, or **Turso/libsql** (`@libsql/client`) when `TURSO_DATABASE_URL`
and `TURSO_AUTH_TOKEN` are set. No other heavy dependencies. All SQL lives
in `src/db.js` (one async data-access API over both backends). The server
also serves the frontend statically from `public/` (built by a separate
agent — this repo only owns the backend plus a placeholder if `public/` is
absent).

## Run locally

```bash
npm install
npm start
# listening on http://localhost:3000 (or $PORT)
```

Data is stored in `./data/ksp.db` (SQLite). First start creates the tables,
seeds the settings row, and bootstraps the owner account (see below).

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `DATABASE_URL` or `DB_PATH` | `./data/ksp.db` | SQLite file path (`file:` prefix accepted) |
| `TURSO_DATABASE_URL` | *(unset = local SQLite)* | Turso libsql URL, e.g. `libsql://<db>-<user>.turso.io` — set this to use Turso instead of the local file |
| `TURSO_AUTH_TOKEN` | *(required with Turso)* | Turso auth token (secret) — not needed for `file:` URLs used in local testing |
| `SUPPORT_CONTACT` | *(empty)* | Support contact shown on the Support/Policy pages (e.g. `✉️mdksp42@gmail.com 📞 01766497853`). Seeds the setting only when the stored value is empty, so a redeploy/restart never wipes it; the owner panel's saved value always wins |
| `OWNER_EMAIL` | `mdksp42@gmail.com` | Owner account email (first start only) |
| `OWNER_PASSWORD` | *(generated)* | Owner account password (first start only) |

## Owner bootstrap

On first start the owner account (`OWNER_EMAIL`, `is_owner=1`) is created.

- If `OWNER_PASSWORD` is set, that password is used.
- If it is **not** set, a random secure password is generated, printed **once**
  to the console, and written to `data/owner-credentials.txt` (gitignored —
  never commit it). **Save that password somewhere safe and delete the file.**
  The owner can change the password later by logging in and updating the
  account (or by resetting it directly in the DB).

Owner-only routes (`/api/admin/*`, approve/reject, confirm-payment) enforce
`is_owner` server-side — the client is never trusted.

## Pricing & payments (manual, no gateway)

| Action | Fee |
|---|---|
| Account (seller or buyer) | Free |
| Post a listing | Free (owner approval still required before it goes live) |
| Chat meeting | $2 (200¢) per 5-message pack |
| Video meeting | $5 (500¢), no time limit |

Payment is manual: after creating a booking the API returns the bKash/Rocket
instructions and a payment code (the `meeting_code`). The buyer sends money
and submits the transaction ID; the owner confirms in the admin panel, and
only then does the chat/video room open. A confirmed chat booking grants 5
messages in the room; when they are used up the buyer buys another $2 pack
(`POST /api/bookings/:id/buy-pack`, same manual payment flow, owner confirms
and the room gets 5 more messages). Video rooms have unlimited messages.
Card instructions are empty until the owner adds a payment link (e.g.
Payoneer) in Fee & payment settings.

**Privacy:** the owner's bKash/Rocket number (`01851133948`) is returned only
to the buyer who created a booking or a message pack. `GET /api/settings`
(public) exposes fees, card instructions and support contact only — never the
bKash/Rocket number.

## API summary

- `GET /api/health` → `{ok:true}`
- Auth: `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`,
  `POST /api/auth/logout` — Bearer token sessions, scrypt password hashing.
- Listings: `GET /api/listings?q=&category=&type=` (approved only, public),
  `POST /api/listings` (auth; free, starts `pending`, no payment), `GET /api/listings/mine`,
  `POST /api/listings/:id/approve` / `:id/reject` (owner).
- Bookings: `POST /api/bookings` (auth buyer; chat $2 / video $5, returns
  meeting code + payment instructions), `POST /api/bookings/:id/submit-payment`
  (buyer), `GET /api/bookings/mine`, `GET /api/admin/bookings` (owner),
  `POST /api/bookings/:id/confirm-payment` / `:id/decline` (owner). A
  confirmed chat booking grants 5 messages.
- Message packs ($2 = 5 messages, chat rooms only): `POST
  /api/bookings/:id/buy-pack` (buyer), `POST
  /api/message-packs/:id/submit-payment` (buyer), `POST
  /api/message-packs/:id/confirm-payment` / `:id/decline` (owner — confirming
  adds 5 messages to the room).
- Deal room (confirmed bookings only, participants + owner):
  `GET /api/bookings/:code/room`, `GET|POST /api/bookings/:code/messages?since=`,
  `GET|POST /api/bookings/:code/signals?since=` (plain HTTP polling for
  WebRTC offer/answer/ice-candidate — no WebSocket dependency).
- Settings: `GET /api/settings` (public subset),
  `GET /api/admin/settings`, `PUT /api/admin/settings`,
  `GET /api/admin/overview` (owner).

No demo/fake data is ever seeded — the market starts empty.

## Deploy (Render free tier)

`render.yaml` defines a free web service: build `npm install`, start
`npm start`. Set `OWNER_EMAIL` / `OWNER_PASSWORD` in the Render dashboard
before first deploy (otherwise a random owner password is generated and
printed in the deploy logs — check them once, then save it).

> **Ephemeral disk warning:** Render's free tier has no persistent disk —
> `data/ksp.db` resets on every redeploy/restart. For real use, set
> `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (see
> `SETUP-VERIFICATION.md` — Turso free tier) so data survives restarts;
> a paid Render persistent disk is the alternative.

## Project layout

```
server.js            entry point (headers, rate limit, static + SPA fallback)
src/db.js            ALL SQL + schema + seed + data-access API
src/auth.js          scrypt hashing, Bearer tokens, auth middleware
src/routes.js        all /api routes
public/              frontend (static; built separately)
data/                SQLite DB + owner-credentials.txt (gitignored)
render.yaml          Render free web service
```
