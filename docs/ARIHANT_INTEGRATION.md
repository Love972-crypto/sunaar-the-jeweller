# Arihant catalogue integration

This storefront has a provider boundary so the UI consumes one jewellery
contract in local development, staging, and production. Mock mode is the safe
default. It includes six complete products, three collections, price
breakdowns, time-stamped metal rates, store-level inventory, and BIS/gemstone
certificates.

## Modes

| `ARIHANT_PROVIDER` | Behaviour |
| --- | --- |
| `mock` or unset | Uses the bundled catalogue and marks every response as mock. |
| `arihant` or `api` | Calls the configured Arihant catalogue endpoint. |
| Any other value | Uses mock data and reports `unsupported_provider`. |

Live mode also falls back safely when credentials are absent, Arihant times
out, returns a non-2xx response, or sends a payload that does not satisfy the
normalized contract. A fallback is never hidden: `catalog.integration`, the
API body `mockMode`, and the `X-Arihant-Mock-Mode` response header expose it.

## Configuration

Copy the keys from `.env.example` into the local/hosted environment. Do not
commit actual credentials.

```dotenv
ARIHANT_PROVIDER=arihant
ARIHANT_API_BASE_URL=https://sandbox.example-arihant.com/v1
ARIHANT_API_KEY=replace-me
ARIHANT_API_ALLOWED_HOSTS=sandbox.example-arihant.com
ARIHANT_ASSET_ALLOWED_HOSTS=cdn.example-arihant.com
ARIHANT_LINK_ALLOWED_HOSTS=verify.example-arihant.com
ARIHANT_CATALOG_PATH=/catalog
ARIHANT_API_AUTH_HEADER=Authorization
ARIHANT_API_AUTH_SCHEME=Bearer
ARIHANT_API_TIMEOUT_MS=5000
```

For an `X-API-Key` convention, set `ARIHANT_API_AUTH_HEADER=X-API-Key` and leave
`ARIHANT_API_AUTH_SCHEME` empty. The key is used only in the server-side
provider; it is never exposed in catalogue responses.

Live endpoints must use HTTPS. Redirects are rejected so credentials cannot be
forwarded to another origin. `ARIHANT_API_ALLOWED_HOSTS` restricts the API base
URL; asset and certificate/report URLs are independently restricted by their
corresponding host lists. Comma-separate multiple approved hosts.

## Normalized upstream contract

Until the final Arihant Swagger/Postman collection is available, the HTTP
adapter expects the catalogue endpoint to return the normalized `CatalogData`
shape directly, or inside either `{ "data": ... }` or `{ "catalog": ... }`.
The canonical TypeScript definitions live in `lib/arihant/types.ts`.

The minimum top-level payload is:

```json
{
  "version": "2026-07-14.1",
  "generatedAt": "2026-07-14T08:30:00.000Z",
  "metalRates": [],
  "collections": [],
  "products": []
}
```

Before switching production to `arihant`, map the real Arihant response in
`lib/arihant/provider.ts` if its names or nesting differ. The storefront must
continue to receive these normalized product fields:

- identity: `id`, `sku`, `slug`, `name`, category, and collection;
- exact price components in INR: metal, making, stones, certification,
  discount, subtotal, tax, and total;
- metal, purity, colour, gross/net weight, and gemstones;
- total and store-level stock with readiness/dispatch days;
- BIS HUID and applicable IGI, GIA, or SGL certificates;
- accessible product imagery, merchandising tags, and craft/care copy.

The adapter rejects incomplete nested records, invalid enums, non-HTTPS or
unapproved URLs, duplicate ids/SKUs/slugs, broken collection references,
impossible stock totals, unsafe weights, and inconsistent price/tax arithmetic.
Catalogue access is request-memoized so metadata, layout and route content use
one price/stock snapshot per render.

All prices are represented in rupees. `price.total` is the authoritative
display total. At checkout, Arihant must still recalculate price and reserve
inventory server-side; the public catalogue value must not be trusted as an
order total.

## Storefront functions

Import from `@/lib/arihant`:

```ts
import {
  formatINR,
  getCatalog,
  getCollectionBySlug,
  getCollections,
  getFeaturedProducts,
  getProduct,
  getProductBySlug,
} from "@/lib/arihant";
```

- `getCatalog()` returns products, collections, metal rates, and integration
  status.
- `getProduct(identifier)` accepts an Arihant id, SKU, or slug.
- `getProductBySlug(slug)` is the strict route helper.
- collection and featured helpers return the same normalized product objects.
- `formatINR(amount)` formats a rupee number for display.

## Public endpoints

- `GET /api/catalog` returns the full catalogue.
- `GET /api/catalog?featured=true` filters to featured products.
- `GET /api/catalog?collection=everyday-icons` filters by collection slug.
- `GET /api/health` reports `ok`, `degraded` (Arihant requested but mock
  fallback active), or `unavailable`.

Example response markers:

```json
{
  "ok": true,
  "mockMode": true,
  "integration": {
    "requestedProvider": "arihant",
    "resolvedProvider": "mock",
    "isMock": true,
    "fallbackUsed": true,
    "fallbackReason": "provider_unavailable"
  }
}
```

## Production activation checklist

1. Obtain sandbox and production base URLs, credentials, rate limits, webhook
   signing rules, and a technical contact.
2. Map and test at least 25 real products, including made-to-order items,
   multi-store stock, HUID, diamonds, and coloured stones.
3. Reconcile metal rate, making charge, discount, GST, and final total against
   Arihant for every fixture.
4. Confirm timeout, retry, idempotency, and rate-lock rules. This read adapter
   intentionally does not retry writes or create orders.
5. Set hosted secrets, switch `ARIHANT_PROVIDER=arihant`, and confirm
   `/api/health` reports `resolvedProvider: "arihant"` and `mockMode: false`.
6. Alert whenever `fallbackUsed` becomes true in staging or production.

For appointment delivery, configure `APPOINTMENTS_WEBHOOK_URL` (HTTPS) and the
optional `APPOINTMENTS_WEBHOOK_TOKEN`. The bundled endpoint validates body
size, origin, fields, phone digits and future dates. Production should add a
durable Cloudflare rate-limit/KV or Durable Object control plus Turnstile; the
preview's in-isolate limiter is intentionally only a first line of defence.

The mock fallback keeps the presentation usable during an outage, but it must
never be used to accept a payment or promise stock. Transactional routes should
reject checkout unless Arihant price and stock are freshly verified.
