<<<<<<< HEAD
# BankTech: a full-stack digital bank built on Laravel 12

A digital bank built from scratch, with no third-party banking API behind it. People apply online, a bank employee reviews the application, and approved customers get a German IBAN, virtual and physical debit cards, SEPA / SEPA Instant / SWIFT payments, a real-time ledger, notifications and a support desk. Every euro moves through a **double-entry ledger**. Every money action needs a **single-use, PIN-unlocked token**. One **versioned JSON API** serves both the web app and a future mobile app.

> **Portfolio project, not a licensed bank.** No real money moves. The euro amounts, IBANs and card numbers are generated, though they are generated to the real formats (mod-97 IBANs, Luhn-valid card numbers).

| | |
|---|---|
| **Backend** | PHP 8.2+, Laravel 12, MySQL 8 / MariaDB 10.6+, database queue |
| **Auth** | RS256 JWT (firebase/php-jwt) with `kid` and a JWKS endpoint, rotating refresh tokens with reuse detection, PIN step-up tokens |
| **Frontend** | React 19 + TypeScript, Tailwind CSS v4, TanStack Query, Motion, GSAP + Lenis, Recharts |
| **Tests** | PHPUnit feature and unit tests on in-memory SQLite (`php artisan test`) |
| **API** | 97 endpoints under `/api/v1`, plus `/.well-known/jwks.json` |

---

## Contents

1. [What it does](#1-what-it-does)
2. [Run it locally](#2-run-it-locally)
3. [Architecture](#3-architecture)
4. [Authentication: RS256 JWT, rotating refresh tokens, step-up](#4-authentication-rs256-jwt-rotating-refresh-tokens-step-up)
5. [Money: double-entry ledger, holds, state machine](#5-money-double-entry-ledger-holds-state-machine)
6. [Concurrency, consistency and idempotency](#6-concurrency-consistency-and-idempotency)
7. [Database design](#7-database-design)
8. [Notifications, announcements and support](#8-notifications-announcements-and-support)
9. [Security](#9-security)
10. [API design](#10-api-design)
11. [Frontend](#11-frontend)
12. [Testing](#12-testing)
13. [Project structure](#13-project-structure)
14. [Interview questions this project answers](#14-interview-questions-this-project-answers)
15. [Trade-offs and what production would add](#15-trade-offs-and-what-production-would-add)

---

## 1. What it does

### Guests (public website)
- Animated landing page with scroll-driven sections, a 3D card that tilts with the cursor and has a mirror reflection, and smooth scrolling. Also About and Contact pages.
- **Apply for an account** (personal or business). The applicant fills in KYC data and uploads an ID document. Guests can only apply; they cannot sign in until an employee approves the application.

### Bank staff (admin back office)
- **Review queues** with live badge counts: applications, pending payments, new payees, card requests, support tickets, contact messages.
- **Approve an application.** Creates the user, opens an account with a freshly generated IBAN, optionally issues a virtual card, and emails the customer. **Decline** deletes the application and its ID document (GDPR data minimisation) and emails the reason.
- **Payments:** approve, reject, cancel or reverse transactions. Reversal posts a compensating journal; the ledger is never edited.
- **Customers:** suspend or reactivate, unlock a locked PIN, sign the customer out of every device, open more accounts, book deposits, issue cards directly.
- **Cards and payees:** issue, reject or block cards; approve or reject new payees.
- **Fees and limits:** an editable fee table (flat + basis points, with min/max) and risk settings (auto-approval thresholds, daily limits, document requirement).
- **Announcements:** a message written here is delivered to the notification bell of **every active customer**.
- **Support desk:** ticket threads with staff replies, priorities and attachments.
- **Audit log** of every security-relevant and money-relevant action, append-only.
- **Dashboard:** 30-day volume and fee charts, live ledger integrity check, system account balances.

### Customers (portal)
- Dashboard: available balance, money in/out chart (with a table view), accounts, recent activity.
- **Send money:** choose a payee or one of your own accounts, choose the rail (BankTech internal, SEPA, SEPA Instant, SWIFT), get a live fee quote, upload a supporting document when the amount requires one, confirm with your **PIN**.
- **Payees:** add with live IBAN validation; payees are reviewed by staff before the first payment.
- **Cards:** request virtual or physical cards, freeze/unfreeze, set the spending limit, toggle online and contactless payments, reveal the card number and CVV (PIN required; they hide again after 30 seconds), activate a physical card with the last 4 digits printed on it.
- **Statements:** CSV download for any date range, built from the ledger.
- **Support:** raise a ticket (category, priority, related payment, attachment) and follow the thread.
- **Notification bell** in the header: payment events, ticket replies and staff announcements, with toasts for new arrivals.
- **Security settings:** profile, password change (signs out other devices), PIN change, list of signed-in devices with remote sign-out.

---

## 2. Run it locally

Requirements: PHP 8.2+ with `openssl`, `pdo_mysql` and `mbstring`; Composer; Node 20+; MySQL 8 or MariaDB 10.6+ (XAMPP works).

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate

# create an empty MySQL database called "banktech" (see DB_* in .env), then:
composer setup      # php artisan jwt:keys  +  migrate:fresh --seed
composer dev        # API on :8001 + queue worker + Vite, in one terminal
```

Open **http://localhost:8001**.

| Role | Email | Password | PIN |
|---|---|---|---|
| Admin | `admin@banktech.test` | `Admin#2026!` | n/a |
| Customer | `lena@banktech.test` | `Customer#2026!` | `482915` |
| Customer | `jonas@banktech.test` | `Customer#2026!` | `482915` |
| Business customer | `mia@nordlicht.test` (Nordlicht Studio GmbH) | `Customer#2026!` | `482915` |
| Customer | `lucas@banktech.test` | `Customer#2026!` | `482915` |

The seeder does not insert rows by hand. It replays **30 days of history through the real services** (with a frozen clock), so every balance comes from real ledger postings. It also leaves pending items in every review queue.

Useful commands:

```bash
php artisan test                   # the test suite (in-memory SQLite, no MySQL needed)
php artisan jwt:keys --rotate      # new signing key; the old public key stays in the JWKS
php artisan jwt:keys --prune       # drop retired keys once their tokens have expired
php artisan queue:work             # email + announcement delivery (composer dev runs it)
npm run build                      # production assets
```

Emails go to `storage/logs/laravel.log` with the default `MAIL_MAILER=log`.

---

## 3. Architecture

```mermaid
flowchart LR
    subgraph Clients
        W[React SPA<br/>X-Client: web]
        M[Mobile app<br/>X-Client: mobile]
    end
    subgraph Laravel["Laravel 12 - /api/v1"]
        MW[Middleware<br/>throttle · auth:api · role · step-up · security headers]
        C[Thin controllers<br/>FormRequests + API Resources]
        S[Domain services<br/>Payment · Ledger · Card · Payee · Token · Pin · Support]
        Q[(Queue<br/>mail · announcement fan-out)]
    end
    DB[(MySQL / InnoDB)]
    W --> MW
    M --> MW
    MW --> C --> S --> DB
    S --> Q --> DB
```

- **Thin controllers, fat services.** Controllers validate input (FormRequest), call one service method and shape the output (API Resource). All business rules live in `app/Services`, so the same rule applies no matter which endpoint, job or seeder triggers it. The demo seeder itself goes through these services.
- **Domain errors are values.** `BankingException` carries an HTTP status, a stable machine code (`INSUFFICIENT_FUNDS`, `PIN_LOCKED`, `REFRESH_REUSED` ...) and context. The exception handler renders every failure as `{ message, code, context }`. Clients branch on `code`, never on message text.
- **Enums encode the domain.** `TransactionStatus::canTransitionTo()` is the state machine. `TransactionType` knows its label, arrival time and settlement account.
- **Configuration over code.** Fees live in a `fee_rules` table and risk thresholds in a `settings` table (cached), both editable by staff without a deploy. Bank identity (bank code, BIC, card BIN) lives in `config/banktech.php`.

---

## 4. Authentication: RS256 JWT, rotating refresh tokens, step-up

Three kinds of token, each with one job:

| Token | Format | Lifetime | Where it lives | Purpose |
|---|---|---|---|---|
| **Access** | RS256 JWT | 15 min | Memory only (web) | Authenticates API calls |
| **Refresh** | Opaque 256-bit random, stored as SHA-256 | Single use, 7-day idle / 30-day absolute | httpOnly SameSite=Strict cookie (web) or secure storage (mobile) | Gets a new token pair |
| **Action** (step-up) | RS256 JWT with `scope` | 5 min, **single use** | Sent once in `X-Action-Token` | Unlocks one money action after a PIN check |

### Asymmetric signing (RS256), `kid` and JWKS
- Tokens are signed with a **3072-bit RSA private key** that only the API holds. Anyone can verify them with the public key, which is published at **`/.well-known/jwks.json`**. A future microservice or API gateway can verify tokens without ever holding a secret, which an HMAC (HS256) shared secret cannot offer.
- Each key's `kid` is its **RFC 7638 JWK thumbprint**, a deterministic hash of the public key, so the same key always gets the same id.
- **Key rotation without logging anyone out:** `php artisan jwt:keys --rotate` makes a new signing key and moves the old one to `storage/jwt/retired/`. The JWKS keeps publishing retired public keys, so tokens already issued still verify until they expire. Then `--prune` removes them.
- Claims: `iss`, `aud`, `iat`, `nbf`, `exp`, `jti` (ULID), `sub`, `sid` (session id), `role`, and `typ` (`access` / `action`). Decoding enforces the expected `typ`, so an action token can never be used as an access token or vice versa (token-confusion defence). Verification allows 30 s of leeway for clock skew.

Code: [JwtService](app/Services/Auth/JwtService.php), [GenerateJwtKeys](app/Console/Commands/GenerateJwtKeys.php), [config/jwt.php](config/jwt.php).

### Stateless tokens, revocable sessions
A pure JWT cannot be revoked before it expires. Here every token carries `sid`, and the custom guard (`Auth::viaRequest('jwt')`) checks on **every request** that the `auth_sessions` row is still live. Signing a device out, suspending a customer or changing the password therefore takes effect **immediately**, at the cost of one primary-key lookup per request.

### Refresh token rotation with reuse detection

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    C->>A: POST /auth/refresh (token R1)
    A->>A: R1 valid and unused, so mark R1 used and issue R2
    A-->>C: new access token + R2
    Note over C,A: An attacker who stole R1 replays it later
    C->>A: POST /auth/refresh (token R1 again)
    A->>A: R1 already used more than 20 s ago = theft signal
    A->>A: revoke the WHOLE session (attacker's and victim's tokens)
    A-->>C: 401 REFRESH_REUSED
```

- Refresh tokens are **single-use**. Presenting a used one means two parties hold it, so the server revokes the entire session (the OAuth 2.0 Security BCP recommendation).
- **Race window:** two browser tabs can refresh at the same moment with the same cookie. A reuse within 20 s returns `409 REFRESH_RACE` (not a theft alarm), and the client simply retries with the cookie the winner received.
- **Subtle detail:** the revocation is committed **before** the error is thrown. Throwing inside the DB transaction would roll back the very revocation it is reporting. See [TokenService::refresh](app/Services/Auth/TokenService.php).
- Only the **SHA-256 hash** of a refresh token is stored. A database leak does not leak usable tokens, and a 256-bit random value does not need a slow hash such as bcrypt.

### Web vs mobile with one API
The client sends `X-Client: web` or `X-Client: mobile`. Web gets the refresh token as an **httpOnly, SameSite=Strict cookie scoped to `/api/v1/auth`** (also `Secure` whenever the request is HTTPS): JavaScript can never read it (XSS-proof), and it is only ever sent to the auth endpoints. Mobile apps get it in the JSON body to keep in the Keychain or Keystore. The access token in the browser lives **only in memory**, never in `localStorage`.

### Step-up authentication (PIN to action token)
Being signed in is not enough to move money. `POST /auth/step-up` with the 6-digit PIN and a scope (`payment`, `payee` or `card_reveal`) returns an **action token valid for 5 minutes and exactly one use**.
- The `step-up:<scope>` middleware verifies the signature, the scope and that the token belongs to the same user and session.
- The token's `jti` is **burnt inside the same DB transaction as the action** (an `INSERT` into `used_action_tokens` with `jti` as the primary key). If the payment fails, for example on insufficient funds, the transaction rolls back and the PIN confirmation is **not** wasted. A replay hits the primary key and returns `STEP_UP_USED`.
- PINs are bcrypt-hashed and validated against weak patterns (`111111`, `123456`, the date of birth). **5 wrong PINs lock step-up for 15 minutes**, using an atomic SQL `UPDATE ... SET attempts = attempts + 1` so parallel guesses cannot slip past the counter.

Code: [ActionTokenService](app/Services/Auth/ActionTokenService.php), [PinService](app/Services/Auth/PinService.php), [RequireStepUp](app/Http/Middleware/RequireStepUp.php).

---

## 5. Money: double-entry ledger, holds, state machine

### Integer cents
All money is stored and computed as **integer minor units** (`amount_minor BIGINT`, cents). Floats cannot represent 0.10 exactly, and `DECIMAL` arithmetic in PHP would need a library. Fees use integer basis-point maths with explicit half-up rounding and min/max clamps ([FeeService](app/Services/Banking/FeeService.php)).

### Double-entry bookkeeping
Every movement is a **journal**: a set of ledger lines (one per account) whose signed amounts **sum to zero**. A €100 SEPA payment with a €1 fee:

| Account | Amount |
|---|---|
| Customer account | −101.00 |
| SEPA settlement (system) | +100.00 |
| Fee revenue (system) | +1.00 |
| **Sum** | **0.00** |

- **System accounts** (`fee_revenue`, `sepa_settlement`, `swift_settlement`, `incoming_settlement`) are the bank's own books, so money never appears from or disappears into nowhere.
- **Append-only:** `LedgerEntry` refuses updates and deletes at model level. A mistake is fixed with a **compensating journal** (a reversal), exactly as accountants do.
- Each line stores `balance_after_minor`, and `accounts.balance_minor` is kept in step **in the same transaction**. Reading a balance is O(1), and it is always verifiable against the ledger.
- **Integrity check:** [LedgerService::verify](app/Services/Banking/LedgerService.php) proves that the sum of all entries is zero and that every account's balance equals the sum of its entries. The admin dashboard shows the result live.

### Holds: available vs ledger balance
A payment that needs review does not move money yet. It places a **hold**: `available = balance − held`. Approval releases the hold and posts the journal; rejection or cancellation only releases it. This is how a card authorisation works, and it means a customer cannot spend the same money twice while a payment waits for review.

### Transaction state machine

```mermaid
stateDiagram-v2
    [*] --> pending: needs review (amount held)
    [*] --> completed: auto-approved (under threshold)
    pending --> completed: admin approves
    pending --> rejected: admin rejects (hold released)
    pending --> cancelled: customer or admin cancels (hold released)
    completed --> reversed: admin reverses (compensating journal)
```

Transitions are guarded by `TransactionStatus::canTransitionTo()`, and an illegal one returns `409 INVALID_STATE`. Auto-approval thresholds are settings: small internal transfers and SEPA Instant payments under a limit settle instantly, everything else waits for a human. Further rules: daily outgoing limit, SEPA Instant cap, SWIFT needs a purpose and a BIC, and payments over a threshold need a supporting document.

### Internal transfers
A transfer to another BankTech customer creates **two linked transactions**: the sender's `out` leg and the recipient's `in` leg (`linked_transaction_id`), posted in **one journal**. Each customer sees their own side; the bank sees one balanced journal.

### Generated identifiers
- **IBANs:** German format (`DE` + mod-97 check digits + bank code `50050999` + account number), validated with ISO 13616 mod-97 and country lengths ([IbanService](app/Services/Banking/IbanService.php)).
- **Card numbers:** BIN `400012` + random digits + **Luhn** check digit ([CardService](app/Services/Banking/CardService.php)).
- **References:** Crockford base-32 (no `I`, `L`, `O` or `U`, so nothing to misread on the phone).

---

## 6. Concurrency, consistency and idempotency

| Problem | Solution here |
|---|---|
| Two payments spend the same balance at the same moment | `SELECT ... FOR UPDATE` (`lockForUpdate`) on the account rows inside the transaction, so balance checks and writes are serialised per account |
| Deadlock: A→B and B→A transfers lock in opposite order | Accounts are always locked in **sorted id order** ([LedgerService::lockAccounts](app/Services/Banking/LedgerService.php)), so a lock cycle cannot form |
| A deadlock still happens (gap locks, other code paths) | `DB::transaction($fn, 3)` retries the whole unit up to 3 times |
| Two admins approve the same payment | The transaction row is locked first, then the state machine is checked: the second admin sees `completed` and gets `409 INVALID_STATE` |
| Client retries after a timeout and pays twice | **Idempotency-Key** header (see below) |
| Email sent for a payment that was rolled back | Notifications and jobs are dispatched **`afterCommit`** |
| Step-up token used twice in parallel | Primary-key insert of the `jti`: the database is the lock |
| PIN guesses in parallel bypass the attempt counter | Atomic `UPDATE ... SET attempts = attempts + 1` instead of read-modify-write |

### Idempotent payments
`POST /payments` requires an `Idempotency-Key` header, a UUID the client generates **once per payment attempt**.
1. The server hashes the request body (`request_hash`).
2. If `(user_id, idempotency_key)` already exists with the same hash, it returns the **original** result with `Idempotent-Replayed: true` and does not book anything.
3. Same key, different body: `422 IDEMPOTENCY_KEY_REUSED`.
4. Two identical requests racing each other: the **unique index** on `(user_id, idempotency_key)` lets exactly one insert win, and the loser replays the winner's result.

The fast-path lookup is only an optimisation; the unique constraint is the actual guarantee.

---

## 7. Database design

Migrations: [database/migrations](database/migrations).

| Table | Notes |
|---|---|
| `users` | Customers and staff (`role`); KYC fields; bcrypt password and PIN hashes; PIN lockout counters |
| `auth_sessions`, `refresh_tokens`, `used_action_tokens` | One session per device; hashed single-use refresh tokens; burnt step-up `jti`s |
| `registration_requests` | Applications with an **encrypted** ID-document number and a private file path |
| `accounts` | Customer and system accounts; `balance_minor`, `held_minor`; unique IBAN |
| `transactions` | Payments with state, fee, counterparty snapshot, idempotency key + request hash, linked leg, decision trail |
| `ledger_entries` | Append-only journal lines with `balance_after_minor` |
| `payees`, `cards` | Soft-deleted payees; cards with an encrypted PAN and CVV plus a blind index |
| `fee_rules`, `settings` | Admin-editable pricing and risk parameters (JSON values) |
| `audit_logs` | Immutable who-did-what-to-what, with metadata |
| `notifications`, `announcements` | Laravel notifications table with ULID keys; announcement history |
| `support_tickets`, `ticket_messages`, `contact_messages` | Support desk |

### Techniques worth discussing
- **ULID primary keys** (26 chars). They are **time-sortable**, so InnoDB inserts stay at the right-hand end of the clustered index instead of splitting pages at random like UUIDv4. They are also **not enumerable** (`/accounts/1`, `/accounts/2` cannot be probed) and can be generated without a database round trip.
- **Partial unique index emulated with a generated column.** MySQL has no `CREATE UNIQUE INDEX ... WHERE`. The rule "one *pending* application per email" becomes a `STORED` generated column `pending_email = CASE WHEN status = 'pending' THEN email END` with a unique index on it. InnoDB unique indexes allow many `NULL`s, so approved or old rows never collide. The same trick gives "one *non-deleted* payee per IBAN per user" despite soft deletes (`active_iban`).
- **Encryption at rest plus a blind index.** The card PAN and CVV and the ID-document number use Laravel's encrypted casts (AES-256-CBC with a MAC). Encrypted values cannot be searched or made unique, so each card also stores `pan_fingerprint = HMAC-SHA256(pan, app key)` with a **unique index**. That guarantees no duplicate card numbers without ever storing the PAN in plain text.
- **Composite indexes that match the queries.** `(account_id, created_at)` for statements and history; `(status, created_at)` for review queues ordered oldest-first; `(user_id, idempotency_key)` unique; `(account_id, id)` on ledger entries for keyset iteration; `(role, status, created_at)` on users. The leftmost-prefix rule decides the column order.
- **Foreign-key policies chosen per relationship.** `RESTRICT` on everything money touches (an account with ledger entries can never be deleted); `CASCADE` on data a user owns outright (sessions, tokens); `SET NULL` on soft references (who approved something).
- **`DATETIME` instead of `TIMESTAMP`** for token expiry: no year-2038 limit, no implicit time-zone conversion, and none of MariaDB's strict-mode default-value problems with non-null timestamps.
- **Denormalised balance with an invariant.** `accounts.balance_minor` is a cached sum of ledger lines, maintained transactionally and checked by `verify()`. That is a deliberate read-optimisation, not a source of truth.
- **Avoiding N+1.** `Model::preventLazyLoading()` is on outside production (violations are logged) and every list eager-loads its relations.
- **Conditional aggregation.** The dashboards compute 30 days of money in and out in **one grouped query** (`SUM(CASE WHEN direction = 'in' ...)`) instead of one query per day or per direction.
- **Constant-memory exports.** The CSV statement streams with `lazyById(500)` into `php://output`, so a 10-year statement uses the same memory as a one-day one.
- **Bulk writes.** Announcement delivery inserts 500 notification rows per statement with `insertOrIgnore` (see below).

---

## 8. Notifications, announcements and support

- **Notification classes** (`app/Notifications`) write to the `database` channel synchronously, so the bell is correct the moment the transaction commits. Email is queued and dispatched `afterCommit`.
- **The bell** polls a very cheap endpoint (`GET /notifications/unread-count`, one indexed `COUNT`) every 30 s while the tab is visible. When the count rises, the client fetches the newest item and shows a toast.
- **Admin announcements use fan-out-on-write.** [DeliverAnnouncement](app/Jobs/DeliverAnnouncement.php) is a queued job that copies the message into every active customer's notifications, **500 rows per `INSERT`**.
  - **Idempotent:** each row's id is a **UUIDv5 of (announcement, user)** and rows are written with `INSERT IGNORE`. If the worker crashes halfway and the job retries, nobody gets a duplicate.
  - **Trade-off:** fan-out-on-write makes reads trivial (the bell is one indexed query) at the cost of N rows per announcement. With millions of users you would switch to **fan-out-on-read**: one `announcements` row plus a per-user "last seen" marker, merged at read time.
  - Deleting an announcement removes it from every inbox.
- **Support tickets:** customers raise a ticket (category, priority, optional related payment reference, attachment). Staff replies notify the customer in the app and by email; customer replies alert staff. A reply to a closed ticket reopens it. Customers see "BankTech Support"; staff see which colleague answered.

---

## 9. Security

| Area | Measure |
|---|---|
| Brute force | Named rate limiters: login 5/min per email+IP and 20/min per IP; step-up 10/min; refresh 30/min; registration 5/h; payments 20/min; API 180/min per user |
| User enumeration | Unknown emails still run a bcrypt check against a dummy hash, so response time does not reveal whether an account exists |
| IDOR | Every customer query is scoped to the authenticated user (`$user->accounts()->findOrFail()`), and another customer's id returns **404, not 403**, so ids cannot even be confirmed to exist |
| XSS impact | Access token in memory only; refresh token httpOnly; card details auto-hide after 30 s |
| CSRF | The refresh cookie is `SameSite=Strict`, path-scoped, and only returns a token in a JSON body that other origins cannot read; every other endpoint uses a Bearer header that browsers never attach on their own |
| Account takeover | New payees need staff review (an attacker cannot add their own IBAN and pay out); money actions need the PIN; a password change ends all other sessions; staff can sign a customer out everywhere |
| Physical card activation | A shipped card's digits are hidden from the app until the customer types the last 4 digits printed on the plastic |
| Sensitive data | Encrypted PAN, CVV and ID number; blind index for uniqueness; ID documents on a private disk, streamed only to staff |
| Uploads | Type and size whitelists (PDF/JPG/PNG, 5 MB); stored outside `public/`; served through authorised controllers with `Content-Disposition` |
| CSV injection | Statement cells beginning with `=`, `+`, `-`, `@` are prefixed with `'` so Excel never runs them as formulas |
| Headers | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` on API responses, HSTS over HTTPS |
| Privacy (GDPR) | A declined application is deleted together with its ID document; KYC fields are read-only for the customer |
| Accountability | Immutable audit log for approvals, reversals, deposits, security events and settings changes |
| Passwords / PINs | Passwords: 10+ characters with mixed case, digits and symbols, bcrypt. PINs: weak-pattern and date-of-birth checks, bcrypt, lockout |

---

## 10. API design

- **Versioned URLs** (`/api/v1`), so installed mobile apps keep working when a v2 ships.
- **One API for web and mobile**, differing only in where the refresh token travels (`X-Client` header).
- **Consistent error envelope:**

```json
{
  "message": "Insufficient funds for this payment including fees.",
  "code": "INSUFFICIENT_FUNDS",
  "context": { "available_minor": 1250, "required_minor": 10100 }
}
```

  Validation errors add `errors` per field and `code: VALIDATION_FAILED`. Other codes include `UNAUTHENTICATED`, `TOKEN_EXPIRED`, `REFRESH_REUSED`, `REFRESH_RACE`, `STEP_UP_REQUIRED`, `STEP_UP_USED`, `PIN_INVALID`, `PIN_LOCKED`, `LIMIT_EXCEEDED`, `TYPE_NOT_ALLOWED`, `PAYEE_NOT_ACTIVE`, `IDEMPOTENCY_KEY_REUSED`, `INVALID_STATE` and `RATE_LIMITED`.
- **Pagination** returns `meta { current_page, last_page, per_page, total }`, with `per_page` capped server-side.
- **Money is always `*_minor` integers**; formatting is the client's job.
- **Quote before commit:** `POST /payments/quote` runs exactly the same resolution code as `POST /payments` (fee, availability, review requirement, document requirement, arrival time) without writing anything.

A payment from the command line:

```bash
# 1) sign in (mobile mode: the refresh token comes back in the body)
curl -s -X POST localhost:8001/api/v1/auth/login -H 'Content-Type: application/json' \
     -d '{"email":"lena@banktech.test","password":"Customer#2026!"}'

# 2) PIN, giving a single-use action token for the "payment" scope
curl -s -X POST localhost:8001/api/v1/auth/step-up -H "Authorization: Bearer $ACCESS" \
     -H 'Content-Type: application/json' -d '{"pin":"482915","scope":"payment"}'

# 3) pay; retrying with the same Idempotency-Key never pays twice
curl -s -X POST localhost:8001/api/v1/payments -H "Authorization: Bearer $ACCESS" \
     -H "X-Action-Token: $ACTION" -H "Idempotency-Key: $(uuidgen)" -H 'Content-Type: application/json' \
     -d '{"account_id":"…","payee_id":"…","type":"sepa_instant","amount_minor":2500,"description":"Dinner"}'
```

---

## 11. Frontend

The SPA in `resources/js` is served by one catch-all Laravel route.

- **Route-level code splitting:** someone visiting the landing page never downloads the admin app, and each portal page is its own chunk.
- **TanStack Query** handles server state: caching, background refetch, `keepPreviousData` pagination, and targeted invalidation after every mutation (decisions also refresh the admin sidebar badges).
- **Token handling** ([lib/api.ts](resources/js/lib/api.ts)):
  - a **single-flight refresh**, so ten parallel 401s cause one refresh, never ten, which would trip the server's reuse detection;
  - a proactive refresh one minute before expiry;
  - a `REFRESH_RACE` retry;
  - **BroadcastChannel** so that signing out in one tab signs out every tab.
- **Step-up UX:** a reusable PIN dialog fetches the action token and hands it to exactly one request. Validation errors go back to the form; PIN errors show the remaining attempts.
- **Payments UX:** a stepper (recipient → details → review → done), a live summary panel, rails filtered to what can actually reach the payee (mirroring the server), an `Idempotency-Key` generated per reviewed payment and reused on retry.
- **Motion design:** GSAP ScrollTrigger + Lenis smooth scrolling on the public site; a 3D tilting card with a CSS-masked **mirror reflection** that works in every browser (unlike `-webkit-box-reflect`); spring page transitions; self-drawing success check. Everything respects `prefers-reduced-motion`.
- **Accessibility:** charts have a table view, status is never shown by colour alone, every icon-only button has a label, and focus is always visible. Chart colours were checked with a colour-vision-deficiency validator against the dark surface.

---

## 12. Testing

```bash
php artisan test
```

Feature tests drive the **real HTTP endpoints** with real JWTs (the suite generates its own RSA key pair) against in-memory SQLite. Covered areas:

- **Auth:** the access token's `kid` is in the JWKS; same answer for a wrong password and an unknown email; web refresh token only as an httpOnly cookie; refresh rotation and **reuse revokes the session**; concurrent-tab race; logout kills the access token immediately; tampered and wrong-type tokens are rejected; suspended users; a password change signs out other devices; customers cannot reach admin endpoints.
- **Step-up:** a payment without a PIN fails; **a failed payment does not burn the PIN confirmation**, and the token then works exactly once; lockout after 5 wrong PINs.
- **Payments:** instant internal transfer with a balanced ledger; a SEPA payment held until approved; rejection releases the hold; insufficient funds; **idempotent replay**; another customer's account returns 404; SEPA Instant cap; SWIFT purpose; admin reversal.
- **Onboarding:** apply → cannot log in while pending → approve → account and IBAN work; a decline deletes the documents; one pending application per email (validator **and** generated-column unique index); age, residence and password rules.
- **Support:** tickets and replies notify the other side; announcements reach every active customer exactly once, even when the job runs twice.
- **Cards:** a shipped card hides its digits until it is activated with the correct last 4.
- **Unit:** IBAN mod-97, Luhn, fee rounding and clamping, the state machine, weak PINs.

---

## 13. Project structure

```
app/
  Console/Commands/GenerateJwtKeys.php   jwt:keys (generate · rotate · prune)
  Enums/                                 TransactionStatus (state machine) · TransactionType · CardStatus
  Exceptions/BankingException.php        status + stable code + context
  Http/
    Controllers/Api/V1/                  Auth · Profile · Notification · Public
      Customer/                          Overview · Account · Transaction · Payee · Card · Ticket
      Admin/                             Dashboard · Registration · Customer · Account · Transaction · Card · Payee · Config · Support · AuditLog
    Middleware/                          EnsureRole · RequireStepUp · SecurityHeaders
    Requests/  Resources/                validation · output shaping
  Jobs/DeliverAnnouncement.php           idempotent bulk fan-out
  Models/                                ULID models; LedgerEntry and AuditLog are immutable
  Notifications/                         database + queued mail, afterCommit
  Services/
    Auth/                                JwtService · TokenService · PinService · ActionTokenService
    Banking/                             LedgerService · PaymentService · FeeService · IbanService · CardService · PayeeService
    RegistrationService · SupportService · SettingsService · AuditLogger
config/  banktech.php · jwt.php · countries.php
database/ migrations · seeders (CoreSeeder, DemoSeeder replays 30 days through the services) · factories
resources/js/
  lib/          api.ts (token lifecycle) · auth.tsx · queries.ts · types.ts · utils.ts
  layouts/      PublicLayout · AppLayout (sidebar, bell, user menu)
  pages/        public/* · app/* (customer) · admin/* · shared/* (notifications, settings)
  components/   ui/* (design system) · app/* (StepUpDialog, NotificationBell, MirrorCard ...) · admin/* · marketing/*
tests/  Feature/* · Unit/*
```

---

## 14. Interview questions this project answers

**How do you revoke a JWT?**
You can't revoke the token itself, so I bind it to a server-side session (`sid` claim) that the guard checks on every request. Access tokens are short-lived (15 min) and refresh tokens are opaque and stored hashed, so revocation is a single `UPDATE auth_sessions SET revoked_at`. The trade-off is one primary-key lookup per request in exchange for instant logout everywhere.

**RS256 or HS256?**
RS256. Only the issuer can sign, anyone can verify from the JWKS, and keys rotate via `kid` without downtime. With HS256, every verifier holds a secret that can also mint tokens.

**How do you detect a stolen refresh token?**
Rotation plus reuse detection: each refresh token works once. A second use means two parties hold it, so the whole session is revoked. There is a short grace window so two browser tabs refreshing together don't look like theft.

**How do you stop a double payment when the client retries?**
An Idempotency-Key with a request hash and a unique `(user_id, key)` index; the original response is replayed. The index is the real guarantee and the lookup is only a fast path.

**Two requests spend the same balance at the same time. What happens?**
Both lock the account row (`SELECT ... FOR UPDATE`) inside a transaction, so the second one waits, then sees the reduced available balance and fails cleanly with `INSUFFICIENT_FUNDS`.

**How do you avoid deadlocks?**
Lock rows in a global, deterministic order (sorted ids), keep transactions short, and retry the whole transaction on deadlock (`DB::transaction($fn, 3)`).

**Why integers for money?**
Binary floats cannot represent most decimal fractions, and rounding errors accumulate. Cents in `BIGINT` are exact, and rounding happens in exactly one place (fees, half-up).

**Why double-entry?**
Money is never created or destroyed, only moved. The invariant `SUM(amount) = 0` can be checked at any time, and errors are corrected by new entries rather than edits, which gives a full audit trail.

**How do you show a balance quickly without summing millions of rows?**
A denormalised `balance_minor` updated in the same transaction as the ledger insert, plus `balance_after` on every line, and a verification job that proves the cache equals the ledger.

**MySQL has no partial indexes. How do you enforce "unique while pending"?**
A stored generated column that is `NULL` when the rule doesn't apply, with a unique index on it. Unique indexes allow many `NULL`s.

**How do you enforce uniqueness on an encrypted column?**
You can't, because encryption is randomised. Add a blind index (keyed HMAC of the plaintext) and put the unique constraint on that.

**UUID or auto-increment or ULID?**
ULID: sortable, so B-tree inserts stay sequential; not guessable; generated in the app. Auto-increment ids leak business volume and invite IDOR probing. UUIDv4 fragments the clustered index.

**How do you notify 100,000 users of an announcement?**
A queued job with chunked bulk inserts and deterministic ids plus `INSERT IGNORE`, so retries are safe. Past a certain scale, switch to fan-out-on-read.

**Why `afterCommit` for notifications and jobs?**
Otherwise a worker can process the job before the transaction commits, or after it has rolled back, and email someone about a payment that never happened.

**What does the step-up token protect against?**
A stolen session (XSS, an unlocked laptop) cannot move money without the PIN. Each confirmation is scoped, short-lived and single-use, and it is burnt atomically with the action, so a failed action does not consume it.

**How do you stream a large export?**
`lazyById()` plus `streamDownload()`: chunked keyset reads written straight to the output, so memory stays constant.

**Why return 404 instead of 403 for someone else's resource?**
A 403 confirms that the id exists. Scoping the query to the user makes "not yours" and "doesn't exist" indistinguishable.

**How would you scale this?**
See the next section.

---

## 15. Trade-offs and what production would add

- **Real-time:** polling every 30 s is simple and cheap at this scale. In production, WebSockets via Laravel Reverb would push notifications instead.
- **Outbox pattern:** `afterCommit` covers a single database. Publishing events to other services would use a transactional outbox table relayed to a broker (Kafka/SQS), giving exactly-once effects through idempotent consumers.
- **Ledger growth:** partition `ledger_entries` by month (range partitioning), keep running balances in monthly snapshots, and archive cold partitions.
- **Reads:** a read replica for statements and analytics; the admin dashboard would read from a pre-aggregated table updated by events.
- **Keys and secrets:** RSA keys and the encryption key would live in a KMS/HSM (AWS KMS, Vault Transit) with signing done remotely and automatic rotation.
- **Card data:** real PANs would live in a separate PCI-DSS-scoped vault or tokenisation service, never in the core database.
- **Rate limits and cache:** Redis instead of the database store, so limits are shared across nodes and faster.
- **Payments:** real SEPA/SWIFT messaging (ISO 20022 pain.001/pacs.008), settlement files, sanctions and AML screening, and 3-D Secure for cards.
- **Observability:** structured logs with request ids, metrics (payment latency, approval queue age), tracing, and alerts when `verify()` ever reports an imbalance.

---

Built by a backend engineer as a portfolio project. Feedback and questions are welcome.
=======
# Banking-Platform
Senior-level backend architecture    Card issuance and management workflows    Premium frontend implementation    Secure API integrations
>>>>>>> origin/main
