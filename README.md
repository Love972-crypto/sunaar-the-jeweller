# Sunaar — The Jeweller

A premium, responsive fine-jewellery storefront built with Next.js-compatible
vinext, React, TypeScript and Cloudflare Sites. It includes original editorial
imagery, motion, catalogue/search, persistent wishlist and bag, product detail,
transparent price breakdowns, appointments, and an Arihant-ready provider
boundary.

## Local development

```bash
npm install
npm run dev
```

Validation:

```bash
npm run lint
npx tsc --noEmit
npm test
```

## Integration modes

Mock mode is the safe default and is visibly labelled in the interface. It
never enables cart/checkout promises. Copy `.env.example` to `.env.local` and
configure the Arihant sandbox when credentials and the final response contract
are available.

The server-only adapter is in `lib/arihant/`. It validates nested product,
price, stock, certificate, collection and asset data before the UI can consume
a live response. See `docs/ARIHANT_INTEGRATION.md` for the mapping contract and
activation checklist.

Appointments post to `/api/appointments`. Without
`APPOINTMENTS_WEBHOOK_URL`, the endpoint runs in clearly disclosed preview
mode. With a secure webhook configured, it forwards validated lead data using
the optional bearer token.

## Required production inputs

- Arihant sandbox/production URLs, keys, rate limits and approved API, asset,
  and certificate-link hosts.
- Verified WhatsApp, phone, email, store and service-policy content.
- A CRM appointment webhook and durable edge rate limiting/anti-bot service.
- Final India DPDP privacy/retention disclosures.
- Arihant-backed checkout/order endpoints with idempotency, fresh stock and
  price locks, signed payment webhooks and reconciliation.

Until those inputs are connected, this build is an owner-facing storefront
preview, not a payment-accepting production shop.
