# Sunaar — The Jeweller

A premium fine-jewellery storefront for **Sunaar**, plus a separate **Bullion Desk** operations portal for booking 999 fine gold with vendors. Both are React 19 apps written with the Next.js App Router API and run on Cloudflare Workers through [vinext](https://github.com/cloudflare/vinext).

![Node](https://img.shields.io/badge/Node.js-%E2%89%A522.13-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Next.js API](https://img.shields.io/badge/Next.js%20API-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![vinext](https://img.shields.io/badge/vinext-Vite%208-646CFF?logo=vite&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white)

> **Status: preview builds.** The storefront runs on bundled sample (mock) catalogue data by default and does not take payments. The Bullion Desk is a fail-closed sandbox: quotes are simulated and no real gold booking, payment or metal movement can happen.

---

## What is in this repository

| Part | Folder | Who uses it | In one line |
| --- | --- | --- | --- |
| **Storefront** | repository root (`app/`, `components/`, `lib/`) | Shoppers | Browse jewellery, see a transparent price breakdown, save a wishlist, fill a bag and book a showroom or video appointment. |
| **Bullion Desk portal** | `portal/` | Owner, Accounts team, gold vendors | Compare fine-gold rates, set the owner's per-gram adjustment, book 999 gold with exposure limits and a transaction PIN, then track payments, deliveries, ERP reconciliation and audit. |

They are two independent apps with their own `package.json`. They share no code at runtime.

## What problem it solves

- **For shoppers:** jewellery prices are hard to trust. Each product page splits the price into metal value, stone value, making charges, certification, discount and tax, shows metal purity and weights, lists certificates (BIS HUID, IGI, GIA, SGL), and shows showroom stock.
- **For the business:** the storefront is built to read its catalogue from an external jewellery system called **Arihant** through one safe "provider" layer. Until that system is connected it falls back to mock data, and it always says so on screen and in the API.
- **For the bullion desk:** booking fine gold with vendors involves live rates, credit exposure, cash and gold ledgers and accounting. The portal models this with exact integer maths (paise and milligrams), idempotent bookings, role-based access and a database schema with row-level security — while refusing any real trade until a reviewed provider adapter exists.

---

## Storefront

### Features

| Feature | What it does |
| --- | --- |
| Editorial home page | `HomeEditorial` with Motion animations (respects reduced-motion), craft story, price-transparency section and a "meet Sunaar your way" section. |
| Collections | `/collections` lists all collections; `/collections/[slug]` shows the pieces in one collection. Mock data has three: The Wedding Edit, Everyday Icons, Sculpted Gold. |
| Product page | `/products/[slug]`: gallery, SKU reference, availability and dispatch days, **transparent price breakdown**, metal, purity, gross weight, showroom stock, craftsmanship and care, and related pieces. |
| Search panel | Header search dialog that filters products by name, collection or material as you type. |
| Bag and wishlist | Saved in `localStorage` (`sunaar-cart-v1`, `sunaar-wishlist-v1`) and synced across tabs. The bag ends with **"Reserve with concierge"** (opens the appointment form) — there is no online payment. |
| Appointments | `/appointments` page and an in-page dialog for showroom or video consultations. Posts to `/api/appointments`. |
| WhatsApp / concierge links | If a WhatsApp number is configured, concierge buttons open a WhatsApp chat; otherwise they go to `/appointments`. |
| Catalogue API | `GET /api/catalog` returns the normalized catalogue; supports `?featured=true` and `?collection=<slug>`. |
| Health API | `GET /api/health` reports `ok`, `degraded` (Arihant requested but mock in use) or `unavailable`. |
| Mock-mode labelling | When using mock data, product badges read "Demo data" and availability reads "Arihant verification required". API responses include `mockMode` and an `X-Arihant-Mock-Mode` header. |
| Legal pages | Privacy, terms, shipping and returns, accessibility. |
| SEO | Title template, keywords, Open Graph and Twitter cards with `/og.png`, `en_IN` locale. |

### How the storefront works

```mermaid
flowchart LR
    B["Shopper's browser"] -->|"page request"| W["Cloudflare Worker<br/>worker/index.ts"]
    W --> APP["vinext App Router<br/>layout and pages"]
    APP --> CAT["lib/arihant<br/>getCatalog"]
    CAT --> SEL{"ARIHANT_PROVIDER"}
    SEL -->|"mock or unset"| MOCK["Mock catalogue<br/>mock-data.ts"]
    SEL -->|"arihant"| HTTP["HttpArihantProvider<br/>validated HTTPS fetch"]
    HTTP -->|"error, timeout,<br/>bad payload"| MOCK
    APP -->|"HTML"| B
    B --> CE["CommerceExperience<br/>search, bag, wishlist"]
    CE <--> LS["localStorage"]
    CE -->|"POST appointment"| API["/api/appointments"]
    API -->|"if configured"| HOOK["CRM webhook"]
```

1. **Every page asks `getCatalog()`** in `lib/arihant/index.ts`. It is wrapped in React `cache()`, so one render uses one price and stock snapshot.
2. **`selectCatalogProvider()` picks the source** from `ARIHANT_PROVIDER`:
   - `mock` or empty → the bundled catalogue in `mock-data.ts` (six products, three collections, metal rates, store stock and certificates).
   - `arihant` or `api` → `HttpArihantProvider`, but only if a base URL and API key are set and the URL passes the host allowlist (HTTPS, or localhost in development).
   - anything else → mock, with reason `unsupported_provider`.
3. **The live provider is strict.** It sends the API key in a configurable header, refuses redirects, times out (default 5 s, allowed 250 ms to 30 s), and validates every product: allowed enums, HTTPS image/certificate URLs on approved hosts, unique ids/SKUs/slugs, stock totals that add up, net weight not above gross weight, and price maths (`subtotal = metal + making + stones + certification − discount`, tax and total within ₹1).
4. **If anything fails, it falls back to mock** and records why (`configuration_missing`, `provider_unavailable`, `invalid_provider_payload`) in `catalog.integration`. The fallback is never hidden.
5. **The root layout turns products into a light list** for `CommerceExperience`, the client shell that draws the header, search, bag, wishlist, appointment dialog and footer around every page.
6. **Appointments** are checked on the server: same-origin only, JSON or form body up to 16 KB, a hidden honeypot field, a simple per-IP limit (5 per 10 minutes, in memory), and field rules (format, name, phone digits, optional email, city, interest, a date from today up to about one year ahead, a fixed time slot, and consent). If `APPOINTMENTS_WEBHOOK_URL` is set (HTTPS only), the data is forwarded there with an optional bearer token; otherwise the request is accepted in **demo mode** (`202`, `mode: "demo"`) and nothing is stored.

---

## Bullion Desk portal (`portal/`)

### Features

| Feature | What it does |
| --- | --- |
| Three role dashboards | A role switcher shows **Owner** (overview, rate desk, bookings, providers, limits and exposure, audit trail), **Accounts** (rate booking, booking console, payments, ERP reconciliation, statements) and **Vendor** (book 999 gold, deliveries, statements). |
| Rate comparison | Compares sandbox quotes from an "Arihant" mock adapter and a second "similar provider" mock adapter. |
| Owner rate adjustment | The owner sets a ₹/gram adjustment that is added to the provider rate; vendors only ever see the final rate. |
| Booking composer | Review step, then a transaction-PIN step, then success — with gram quantities to three decimals. |
| Payments, deliveries, reconciliation, audit, statements | UI panels that show how these workflows look. |
| Sandbox quotes API | `GET /api/quotes?grams=250` returns simulated final-only quotes (0.001 to 5,000 g) with `financialBookingAllowed: false`. |
| Fail-closed bookings API | `POST /api/bookings` checks origin, JSON type, size (8 KB) and an `Idempotency-Key` header, then always refuses: `503 LIVE_BOOKING_DISABLED` in sandbox, or `501 ARIHANT_CONTRACT_PENDING` even when live flags are set. |
| Health API | `GET /api/health` reports `sandbox` or `live-ready`, plus the state of persistence, provider, ERP and notifications. Live-ready needs a code-level gate that is `false` in this build, so environment values alone cannot turn it on. |
| Domain library | `lib/domain/`: branded integer types for paise and milligrams, quote creation and expiry, exposure checks, a booking state machine with idempotency, double-entry gold/cash ledgers, payee checks and ERP outbox records. |
| Accounting export | `lib/integrations/accounting-export.ts` exports accounting events to CSV or JSON. |
| Auth helpers | `lib/auth/`: roles (owner, accounts, vendor), membership-based authorization with MFA level checks, and PBKDF2-SHA-256 transaction PIN hashing (6–12 digits). |
| Supabase schema | One migration creates organizations, invitations, memberships, vendors, providers, limits, quotes, bookings, gold and cash ledgers, payments, delivery events, private documents, audit log, inbox and outbox tables, RLS policies, vendor-safe views and transactional functions. |

> The portal screen uses built-in sample numbers. The UI does not call the APIs or Supabase yet.

### How the portal works

```mermaid
flowchart LR
    U["Owner / Accounts / Vendor"] --> UI["BullionOperationsPortal<br/>sample data UI"]
    UI -.->|"not wired yet"| API
    subgraph API["Portal API routes"]
      Q["GET /api/quotes<br/>mock adapters"]
      BK["POST /api/bookings<br/>always refuses"]
      H["GET /api/health"]
    end
    Q --> DOM["lib/domain<br/>quotes, exposure,<br/>bookings, ledgers"]
    DOM --> INT["lib/integrations<br/>provider and ERP gates"]
    INT -.->|"future, after review"| SB["Supabase Postgres<br/>RLS and RPC functions"]
    INT -.->|"future"| ERP["Cloud ERP"]
```

The intended booking flow (documented in `portal/docs/` and the migration) is:

1. Save a normalized provider quote with a hash of its fields.
2. Call `reserve_booking_exposure` with the browser's idempotency key. It locks the vendor, checks per-cut, daily and outstanding limits and quote expiry, and consumes the quote once.
3. Verify the transaction PIN on the server and record only the yes/no result through `record_booking_transaction_pin_result`. Five failures lock the PIN for 15 minutes.
4. Call `begin_provider_execution` exactly once; it re-checks every kill switch.
5. On an exact provider match, `finalize_provider_booking` writes the confirmation, gold and cash ledgers, audit and ERP outbox in one transaction. A failure releases exposure; an unclear answer goes to `reconciliation_required` and is only looked up, never re-executed.

Today, steps 2–5 exist in SQL and in the domain library and tests, but no API route calls them, and the provider and ERP adapters in `lib/integrations/disabled.ts` always throw.

---

## Tech stack

| Layer | Storefront | Portal |
| --- | --- | --- |
| UI | React 19, Next.js 16 App Router API | React 19, Next.js 16 App Router API |
| Runtime | vinext 0.0.50 + Vite 8 on Cloudflare Workers (Wrangler 4) | same |
| Styling | Tailwind CSS 4 + `app/globals.css`, `components/commerce.css` | Tailwind CSS 4 + `app/globals.css` |
| Animation | Motion 12 | Motion 12 |
| Icons | lucide-react | lucide-react |
| Data | Arihant provider adapter or bundled mock catalogue | Supabase (`@supabase/supabase-js`), PostgreSQL migration with RLS |
| Validation | Hand-written type guards | Zod 4 + hand-written guards |
| Language / lint | TypeScript 5.9, ESLint 9 (`eslint-config-next`) | same |
| Tests | `node --test` against the built worker | `tsx --test` domain tests + `node --test` render tests |

## Run it locally

**Prerequisites:** Node.js **22.13.0 or newer** and npm.

### Storefront (repository root)

```bash
npm install
cp .env.example .env.local   # optional; mock mode works without it
npm run dev                  # local dev server
npm run build                # production build into dist/
npm run start                # serve the build
npm run lint
npx tsc --noEmit             # type check
npm test                     # build, then render pages and call the APIs
```

### Bullion Desk portal

```bash
cd portal
npm install
cp .env.example .env.local   # optional; sandbox mode works without it
npm run dev
npm run lint
npm run typecheck
npm run test:domain          # domain unit tests only (tsx)
npm test                     # domain tests, build, then render/API tests
```

## Configuration

Only variable **names** are listed. Never commit real values; `.env*` files are for local use and hosted secrets belong in your deployment's secret store.

### Storefront (`.env.example`)

| Variable | Meaning |
| --- | --- |
| `ARIHANT_PROVIDER` | `mock` (default) or `arihant` / `api` to use the live catalogue. |
| `ARIHANT_API_BASE_URL` | Base HTTPS URL of the Arihant catalogue API. |
| `ARIHANT_API_KEY` | Server-only API key for Arihant. |
| `ARIHANT_API_ALLOWED_HOSTS` | Comma-separated hosts the base URL may use. |
| `ARIHANT_ASSET_ALLOWED_HOSTS` | Hosts allowed for product and collection images. |
| `ARIHANT_LINK_ALLOWED_HOSTS` | Hosts allowed for certificate verification links. |
| `ARIHANT_CATALOG_PATH` | Catalogue path on the API (default `/catalog`). |
| `ARIHANT_API_AUTH_HEADER` | Header that carries the key (default `Authorization`). |
| `ARIHANT_API_AUTH_SCHEME` | Prefix before the key (default `Bearer`; leave empty for raw keys). |
| `ARIHANT_API_TIMEOUT_MS` | Request timeout in milliseconds (default 5000). |
| `NEXT_PUBLIC_WHATSAPP_PHONE` | WhatsApp number for concierge links (digits only are used). |
| `NEXT_PUBLIC_CONCIERGE_PHONE` | Support phone shown in the site shell. |
| `NEXT_PUBLIC_CONCIERGE_EMAIL` | Contact email shown in the site shell. |
| `APPOINTMENTS_WEBHOOK_URL` | HTTPS endpoint (e.g. a CRM) that receives appointment requests. |
| `APPOINTMENTS_WEBHOOK_TOKEN` | Optional bearer token sent to that webhook. |

### Portal (`portal/.env.example`)

| Variable | Meaning |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (browser-safe). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (browser-safe). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service key. |
| `PORTAL_PIN_PEPPER` | Server-only secret mixed into transaction PIN hashes. |
| `PORTAL_ORIGIN` | Expected origin of the portal. |
| `PORTAL_DOCUMENT_BUCKET` | Name of the private Supabase Storage bucket. |
| `BULLION_EXECUTION_MODE` | `disabled` (default), `shadow` or `live`. |
| `ALLOW_LIVE_BULLION_EXECUTION` | Extra explicit confirmation phrase required for live mode. |
| `ARIHANT_VERIFIED_ADAPTER_APPROVAL` | Deployment approval phrase; useless without the code-level gate. |
| `ARIHANT_ADAPTER_ID`, `ARIHANT_CONTRACT_VERSION` | Which reviewed adapter and contract version are deployed. |
| `ARIHANT_API_BASE_URL`, `ARIHANT_ACCOUNT_ID`, `ARIHANT_API_KEY`, `ARIHANT_WEBHOOK_SECRET` | Bullion provider connection details. |
| `ERP_CONNECTOR_MODE` | `disabled` (default), `export` or `live`. |
| `ERP_CONNECTOR_ID`, `ERP_CONTRACT_VERSION`, `ERP_API_BASE_URL`, `ERP_TENANT_ID`, `ERP_API_KEY`, `ERP_WEBHOOK_SECRET` | Cloud ERP connection details. |
| `TWILIO_NOTIFICATIONS_ENABLED`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | SMS notifications (off by default). |
| `META_WHATSAPP_NOTIFICATIONS_ENABLED`, `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_WEBHOOK_SECRET` | WhatsApp notifications (off by default). |
| `RESEND_NOTIFICATIONS_ENABLED`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Email notifications (off by default). |

Both apps also have `.openai/hosting.json`, which declares optional Cloudflare D1 / R2 bindings for the hosting platform. Both are `null` (not used).

## Tests

**Storefront** — `tests/rendered-html.test.mjs` imports the built worker and checks that:

- the home page renders with the right title, hero copy, social image and the mock-mode labels;
- `/api/appointments` rejects a malformed body (`400`) and a bad phone (`422`), and accepts a valid request in demo mode (`202`);
- unknown routes return a real `404`;
- `/api/catalog` returns at least 6 products and 3 collections with `mockMode: true`.

**Portal** — `portal/tests/domain.test.ts` covers integer paise/milligram rounding, fee and tax in quote totals, quote expiry, per-cut/daily/rupee exposure, provider and payee allowlists, sandbox adapters never going live, idempotent replay, ambiguous outcomes entering reconciliation, delivery state order, ledger balance and ERP outbox gating, and payee bank verification. `portal/tests/rendered-html.test.mjs` renders the portal and checks that quotes are final-only and bookings fail closed.

## Deploy

Both apps build with `npm run build` into `dist/` as Cloudflare Worker bundles. The build step (`build/sites-vite-plugin.ts`) copies `.openai/hosting.json` into `dist/.openai/` for the hosting platform. There is no `wrangler.jsonc`; local bindings are defined in `vite.config.ts`.

For the portal database, follow `portal/supabase/README.md`: use a separate non-production Supabase project, turn off public sign-up, enable phone OTP and TOTP, dry-run the migration, then run the RLS isolation tests.

## Folder map

```text
sunaar-the-jeweller/
├── app/                         Storefront pages (App Router conventions)
│   ├── layout.tsx               Fonts, SEO, loads catalogue, wraps pages in CommerceExperience
│   ├── page.tsx                 Home (renders HomeEditorial)
│   ├── collections/             Collection list and [slug] detail
│   ├── products/[slug]/         Product page with price breakdown and certificates
│   ├── appointments/            Appointment booking page
│   ├── privacy/, terms/, shipping-returns/, accessibility/   Policy pages
│   └── api/
│       ├── catalog/route.ts     GET normalized catalogue (featured / collection filters)
│       ├── health/route.ts      GET integration health
│       └── appointments/route.ts POST validated appointment request
├── components/
│   ├── CommerceExperience.tsx   Header, search, bag, wishlist, appointment dialog, footer
│   ├── HomeEditorial.tsx        Animated home page sections
│   └── commerce.css             Shell and commerce styling
├── lib/arihant/                 Catalogue provider layer
│   ├── index.ts                 getCatalog, getProduct, collections, formatINR
│   ├── provider.ts              Mock and HTTP providers, payload validation, selection
│   ├── types.ts                 Product, price, stock, certificate and catalogue types
│   └── mock-data.ts             Six sample products, three collections, metal rates
├── docs/ARIHANT_INTEGRATION.md  Catalogue contract and go-live checklist
├── tests/rendered-html.test.mjs Storefront render and API tests
├── worker/index.ts              Cloudflare Worker entry
├── build/sites-vite-plugin.ts   Copies hosting metadata into dist on build
├── .env.example                 Storefront variable names
└── portal/                      Bullion Desk (separate app)
    ├── app/page.tsx             Renders BullionOperationsPortal
    ├── app/api/                 quotes, bookings (fail-closed), health
    ├── components/BullionOperationsPortal.tsx   Role dashboards with sample data
    ├── lib/domain/              Money, quotes, exposure, bookings, ledgers, ERP events, mock providers
    ├── lib/integrations/        Provider/ERP contracts, activation gates, disabled adapters, CSV/JSON export
    ├── lib/auth/                Roles, membership authorization, PIN hashing
    ├── lib/supabase/            Env checks and server-side Supabase clients
    ├── supabase/migrations/     Full Postgres schema, RLS, views and RPC functions
    ├── docs/                    Integration activation, production readiness, security and storage
    ├── tests/                   Domain tests and render tests
    └── .env.example             Portal variable names
```

## Good to know

- **Mock mode is the default and is always visible.** If you set `ARIHANT_PROVIDER=arihant` but forget the URL or key, the site still works on mock data and `/api/health` reports `degraded`.
- **Mock prices are samples**, not live gold rates. The storefront never promises stock or takes payment; the bag leads to a concierge appointment.
- **Appointments are not saved anywhere** unless `APPOINTMENTS_WEBHOOK_URL` is set. The built-in rate limit lives in worker memory only, so production needs a durable limiter and bot protection (see `docs/ARIHANT_INTEGRATION.md`).
- **Before going live with Arihant**, map the real API response in `lib/arihant/provider.ts` if it differs from the normalized shape in `lib/arihant/types.ts`.
- **The portal cannot book real gold.** `/api/bookings` always refuses, the health gate `VERIFIED_LIVE_ADAPTER_IMPLEMENTED` is hard-coded to `false`, and the provider/ERP adapters throw. Read `portal/docs/integration-activation.md` before changing any of this.
- **The portal's Supabase project must be created and migrated first** before any real data flow; no sample organization or user is seeded, and the first owner is created by an admin bootstrap (see `portal/supabase/README.md`).
- **Two separate installs.** Run `npm install` both at the root and inside `portal/`.
