# SlicePay Gateway API

Integrate SlicePay crypto checkout on e-commerce sites and custom apps.

## When to use

Use this skill when you need to create hosted checkout invoices, poll payment status, or embed the SlicePay payment gateway.

## Base URL

`https://api.slicechain.io/api/gateway`

## Authentication

- Checkout reads (invoice lookup, quotes, start-payment, unauthenticated status) do not require a key.
- `POST /create-invoice` for an order requires `Authorization: Bearer` or `X-SlicePay-Key` or body `apiKey`. A printable static QR (`orderId` starting with `STATIC-`) may omit the key and cannot set metadata.
- `GET /payment-status/:invoiceId` returns `orderId` and `amountUsd` without a key. Metadata is included only when the merchant API key is sent.
- `POST /invoice/:invoiceId/redeem` requires the merchant API key and succeeds once per paid invoice.
- See `/auth.md` on slicechain.io for API key provisioning.

## Key endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/create-invoice` | Lock amount, orderId, and metadata on an invoice |
| GET | `/invoice/:invoiceId` | Load invoice details for checkout |
| POST | `/quote` | Get checkout quote for chain/token selection |
| POST | `/start-payment` | Begin payment session for an invoice |
| GET | `/payment-status/:invoiceId` | Poll status; metadata requires the merchant API key |
| POST | `/invoice/:invoiceId/redeem` | One-time fulfillment lock |
| GET | `/receipt/:invoiceId` | Fetch receipt JSON or HTML |

## Webhooks

`invoice.paid` is signed with `X-SlicePay-Signature` (HMAC-SHA256 of `invoiceId|amountCents|orderId|status|timestamp|eventId`). `X-SlicePay-Event-Id` is stable across retries. `X-Pizza-Signature` is HMAC-SHA256 of the JSON body.

## OpenAPI

`https://slicechain.io/.well-known/openapi/gateway.json`

## Documentation

- Integration guide: https://slicechain.io/website-pay-widget/
- Hosted checkout: https://pay.slicechain.io/
- Embed script: https://pay.slicechain.io/embed.js

## Health

`GET https://api.slicechain.io/api/health`
