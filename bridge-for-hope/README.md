# Bridge for Hope

A web platform connecting donors and support organisations with vulnerable children across
Sub-Saharan Africa. Organisations register, are verified by a platform administrator, and
then publish campaigns that donors can fund. Every campaign reports back on what it spent.

**Stack:** React (Vite) · Node.js + Express · PostgreSQL via Prisma · Flutterwave · SendGrid

---

## Contents

- [Running it locally](#running-it-locally)
- [Demo accounts](#demo-accounts)
- [Project layout](#project-layout)
- [User roles](#user-roles)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Child privacy and compliance](#child-privacy-and-compliance)
- [Languages](#languages)
- [Design notes](#design-notes)
- [Deploying to AWS](#deploying-to-aws)
- [Known gaps](#known-gaps)

---

## Running it locally

You need Node 18 or newer and either Docker or a local PostgreSQL 14+ server.

### 1. Start the database

```bash
docker compose up -d
```

This starts PostgreSQL on port 5432 with the credentials already in `server/.env.example`.
If you are using your own PostgreSQL instead, create a database and update `DATABASE_URL`.

### 2. Start the API

```bash
cd server
cp .env.example .env
npm install
npx prisma migrate dev --name init   # creates the tables
npm run db:seed                      # loads demo organisations, campaigns and accounts
npm run dev
```

The API runs on `http://localhost:4000`. Check `http://localhost:4000/api/health`.

`USE_MOCK_INTEGRATIONS=true` is set by default. Payments and emails are logged to the
console instead of hitting Flutterwave and SendGrid, so the whole donation flow works
before you have any API keys. Set it to `false` once you have real test keys.

### 3. Start the frontend

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to the server, so no CORS setup is needed
in development.

---

## Demo accounts

Created by `npm run db:seed`. Password for all four: `BridgeDemo2026`

| Role | Email | What you can see |
|---|---|---|
| Platform administrator | `admin@bridgeforhope.org` | Verification queue, all accounts, access log |
| NGO administrator (verified) | `grace@umuryango.example` | Campaigns, donations, child records |
| NGO administrator (pending) | `peter@tumaini.example` | The blocked-until-verified state |
| Donor | `donor@example.com` | Giving history, donation flow |

Sign in as the pending NGO admin to see what an unverified organisation is prevented
from doing — that path is easy to miss when demoing.

---

## Project layout

```
bridge-for-hope/
├── docker-compose.yml          PostgreSQL for local development
├── server/
│   ├── prisma/
│   │   ├── schema.prisma       Data model and enums
│   │   └── seed.js             Demo data
│   └── src/
│       ├── index.js            Process entry, graceful shutdown
│       ├── app.js              Express app, security middleware
│       ├── config/env.js       Environment parsing, fails fast on missing vars
│       ├── lib/prisma.js       Shared Prisma client
│       ├── middleware/
│       │   ├── auth.js         JWT verification, role guards, org scoping
│       │   ├── validate.js     Request validation from zod schemas
│       │   └── error.js        Central error translation
│       ├── validators/         zod schemas per endpoint
│       ├── controllers/        Request handlers
│       ├── routes/             Routing and middleware wiring
│       ├── services/
│       │   ├── payments.js     Flutterwave
│       │   ├── email.js        SendGrid
│       │   └── audit.js        Access logging
│       └── utils/              Tokens, error class, response shaping
└── client/
    └── src/
        ├── main.jsx            Entry
        ├── App.jsx             Routes and role guards
        ├── context/            Auth state
        ├── components/         Shared UI
        ├── pages/              One folder per role
        ├── i18n/               en / fr / rw
        ├── lib/                API client, formatters
        └── styles/global.css   Design tokens
```

---

## User roles

**Donor** — browses published campaigns, donates, sees their own giving history.
Self-registers.

**NGO administrator** — manages one organisation: campaigns, spending updates, child
records and consent. Can only ever touch rows belonging to their own organisation; this is
enforced server-side by `assertOrganizationAccess`, not by hiding buttons.

**Platform administrator** — verifies organisations, creates staff accounts, deactivates
accounts, reads the access log.

Beneficiary Coordinator is listed as future scope in the SRS and is not implemented. The
schema does not need to change to add it — it would be a fourth `Role` value scoped to a
subset of the NGO admin routes.

### The verification gate

An organisation registers as `PENDING`. Until a platform admin sets it to `VERIFIED`:

- its campaigns can be drafted but not published
- `POST /donations` refuses any campaign belonging to it
- nothing it owns appears in the public campaign list

Suspending or rejecting an organisation closes its published campaigns in the same
transaction.

---

## API reference

All routes are under `/api`. Authenticated routes accept either a `Bearer` token or the
`bfh_token` httpOnly cookie set at sign-in.

### Auth

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Donor, or NGO admin if `organization` is supplied |
| POST | `/auth/login` | public | Returns token and user |
| POST | `/auth/logout` | public | Clears the cookie |
| GET | `/auth/me` | any signed-in | Current user |
| PATCH | `/auth/me` | any signed-in | Name, phone, language |

Register and login are rate-limited to 10 attempts per 15 minutes per IP.

### Campaigns

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/campaigns` | public | Published campaigns from verified orgs; staff see their own drafts too |
| GET | `/campaigns/:slug` | public | One campaign with updates and recent donations |
| POST | `/campaigns` | NGO admin, platform admin | Create (starts as `DRAFT`) |
| PATCH | `/campaigns/:id` | owning org | Edit, publish, close |
| DELETE | `/campaigns/:id` | owning org | Only when no donations exist |
| POST | `/campaigns/:id/updates` | owning org | Post a spending update |

Query parameters on the list: `q`, `category`, `status`, `page`, `pageSize`.

### Donations

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/donations` | signed-in | Creates a `PENDING` donation, returns a Flutterwave payment link |
| POST | `/donations/confirm` | signed-in | Called after redirect; verifies and settles |
| POST | `/donations/webhook` | Flutterwave | Signature-verified; the authoritative settlement path |
| GET | `/donations/mine` | signed-in | Giving history and totals |
| GET | `/donations/organization` | NGO admin, platform admin | Donations to that org's campaigns |

Settlement runs inside a transaction that marks the donation `SUCCESSFUL` and increments
`campaign.raisedAmount` together. A repeated webhook for the same reference is a no-op, so
a retry cannot double-count.

### Beneficiaries

Every route requires NGO admin or platform admin. There is no public beneficiary endpoint.

| Method | Path | Purpose |
|---|---|---|
| GET | `/beneficiaries` | Anonymised records plus consent status |
| POST | `/beneficiaries` | Create, optionally with identifying details |
| GET | `/beneficiaries/:id/private` | Identifying details — written to the access log |
| POST | `/beneficiaries/:id/consent` | Record guardian consent |
| POST | `/beneficiaries/consent/:id/withdraw` | Withdraw consent |

### Administration

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/admin/organizations` | platform admin | Verification queue |
| PATCH | `/admin/organizations/:id` | platform admin | Verify, reject, suspend |
| GET | `/admin/users` | platform admin | All accounts |
| POST | `/admin/users` | platform admin | Create a staff account |
| PATCH | `/admin/users/:id/active` | platform admin | Deactivate or reactivate |
| GET | `/admin/stats` | platform admin | Platform totals |
| GET | `/admin/stats/organization` | NGO admin, platform admin | One organisation's totals |
| GET | `/admin/audit-log` | platform admin | Recent sensitive actions |

### Error shape

Every failure returns the same envelope:

```json
{ "error": { "message": "Check the highlighted fields and try again.", "details": [ { "field": "email", "message": "Enter a valid email address" } ] } }
```

`details` is `null` unless the failure was a validation error.

---

## Data model

Ten tables. The two worth understanding before you change anything:

**`beneficiaries` / `beneficiary_private_profiles`** are split deliberately. The public
table holds only an alias, an age band, a district and an anonymised summary. Names, dates
of birth, guardian contacts and addresses live in the private table, which no public
endpoint joins to. Splitting them means a forgotten `include` leaks nothing.

**`consent_records`** are append-only in practice: recording a withdrawal adds a row rather
than editing the old one, so the consent history survives. A beneficiary counts as
publishable only when a `GRANTED` record exists that has not expired.

`audit_logs` records every open of a private profile, every consent change and every
organisation status change, with the acting account and IP.

---

## Child privacy and compliance

The SRS requires GDPR and Rwanda Law No. 058/2021 compliance and forbids displaying
identifying information about individual children without verified consent. What that
looks like in the code:

1. **Separation.** Identifying data is in its own table, reachable through one endpoint
   that is staff-only and logged.
2. **Data minimisation.** The public record stores an age *band*, not a date of birth, and
   a district, not an address.
3. **Recorded consent.** Guardian consent is a row with a scope, an optional signed
   document URL, an expiry, and a withdrawal path. It is not a boolean.
4. **Accountability.** `audit_logs` provides the processing record GDPR Art. 30 asks for.
   Staff are prompted for a reason before identifying details open, and the reason is
   stored with the entry.
5. **No child imagery.** The campaign cover image field carries an explicit warning against
   photographs of identifiable children. The interface is built to be compelling without
   them.

The seed file contains a placeholder child record with obviously fake details. Do not put
real child data in seed files.

---

## Languages

The SRS is internally inconsistent here. Section 2.5 asks for English and Kinyarwanda;
NFR7 asks for English and French. Rather than pick one and be wrong against the other
requirement, all three ship: `client/src/i18n/locales/{en,fr,rw}.json`, all with matching
key sets.

Flag this in your submission — an inconsistency you found and resolved is worth more than
silently implementing half of it.

**The Kinyarwanda file needs review by a first-language speaker before this goes anywhere
near real users.** It is complete and structurally correct, but translation quality in a
language of this kind is not something to take on trust. The file carries a `_note` key
saying so.

Adding a language: drop a fourth JSON file in `locales/`, add it to `SUPPORTED_LANGUAGES`
in `i18n/index.js`, and add the enum value to `Locale` in `schema.prisma`.

---

## Design notes

The interface deliberately does not look like a charity brochure. Two reasons:

The platform cannot use photographs of children, which is what most fundraising design
leans on. And its actual job is making money traceable — an organisation was checked, an
amount moved, a receipt exists, a spending report followed. So the visual language borrows
from an audited ledger: cool paper rather than warm cream, a structural indigo, and every
currency figure, reference and identifier set in a monospace face with tabular numerals so
columns of money line up and stay comparable.

One structural device carries information rather than decorating: the coloured rule down
the left edge of a card encodes state — green for verified or successful, amber for pending
or draft, red for closed or suspended, indigo for fully funded. It appears on organisations,
campaigns, donations and consent records, and it always means the same thing.

Type is Bricolage Grotesque for display, Public Sans for body, JetBrains Mono for figures.
All three load from Google Fonts.

---

## Deploying to AWS

The SRS specifies AWS. A workable shape:

- **Database** — RDS for PostgreSQL. Put `DATABASE_URL` in Secrets Manager, not in the task
  definition.
- **API** — ECS Fargate or Elastic Beanstalk behind an Application Load Balancer. Run
  `npx prisma migrate deploy` as a release step, never `migrate dev`.
- **Frontend** — `npm run build` produces `client/dist`. Serve from S3 behind CloudFront.
  Point `VITE_API_BASE_URL` at the API's public URL at build time.
- **Webhook** — Flutterwave must reach `POST /api/donations/webhook` over HTTPS. Set
  `FLW_WEBHOOK_HASH` to the same secret you configure in the Flutterwave dashboard.

Before you deploy anything:

- Set a long random `JWT_SECRET`. The example value is a placeholder.
- Set `USE_MOCK_INTEGRATIONS=false`.
- Set `NODE_ENV=production` so cookies get `secure` and `sameSite=none`.
- Set `CLIENT_ORIGIN` to your real frontend origin. CORS reads it.

---

## Known gaps

Honest list, so it does not come up as a surprise in a review:

- **No automated tests.** The structure supports them — controllers are thin, services are
  injectable — but none are written. If you have time for one thing, test the settlement
  transaction in `donation.controller.js`.
- **No password reset flow.** SendGrid is wired up, so the plumbing exists; the token
  storage and endpoints do not.
- **No file uploads.** Cover images and consent documents are URL fields. Real use would
  want S3 presigned uploads.
- **Refunds are modelled but not implemented.** `DonationStatus.REFUNDED` exists; nothing
  sets it.
- **Beneficiary Coordinator role not built** — future scope per the SRS.
- **Pagination is offset-based**, which is fine at this scale and would need revisiting at
  hundreds of thousands of rows.
