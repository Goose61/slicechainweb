# Website Pay Widget - Integration Guide

Step-by-step guide to embed the SlicePay crypto payment gateway on any website.

**Last updated:** 2026-09-28  
**Author:** SlicePay Developer Relations

## Overview

SlicePay uses a **hosted checkout** pattern (similar to Stripe Checkout redirect). Your server creates an invoice with the amount, order ID, and optional metadata. The customer pays at pay.slicechain.io using that invoice ID. Funds settle to your linked merchant wallet in USDC.

- Checkout host: https://pay.slicechain.io
- Embed script: https://pay.slicechain.io/embed.js
- Gateway API: https://api.slicechain.io/api/gateway
- No iframe required - popup or full-page redirect

## Before you start

- A SlicePay business account with a linked Solana wallet (Business dashboard → Settings)
- Your merchant ID (MongoDB business `_id` from the dashboard or API)
- HTTPS on your production store (recommended for checkout popups)
- Business API key from Business dashboard → Settings (required to create invoices)

## Create the invoice

Call this from your server with the business API key. The amount and metadata stored here are what fulfillment must trust. Amounts in a hosted URL are ignored.

```http
POST https://api.slicechain.io/api/gateway/create-invoice
Authorization: Bearer YOUR_BUSINESS_API_KEY
Content-Type: application/json

{
  "merchantId": "YOUR_MERCHANT_ID",
  "amountUsd": 12.00,
  "orderId": "mint-COLLECTION-42-NONCE",
  "metadata": { "collectionId": "COLLECTION", "tokenId": 42, "payerWallet": "PAYER" },
  "redirectUrl": "https://yourstore.com/thanks"
}
```

## Hosted checkout URL

Redirect the customer to:

```text
https://pay.slicechain.io/?invoiceId=PUBLIC_INVOICE_ID
```

## Embed script

```html
<script src="https://pay.slicechain.io/embed.js"
  data-invoice-id="PUBLIC_INVOICE_ID"
  data-popup="true"></script>
```

## Parameters reference

- **merchantId** - your SlicePay business ID, sent to create-invoice
- **amountUsd** - checkout total in USD, locked at create-invoice (min $0.01)
- **orderId** - your order reference (1–128 characters), locked at create-invoice
- **metadata** - optional JSON object locked at create-invoice (max 4KB)
- **description** - optional note shown on receipt (max 500 characters)
- **redirectUrl** - where the customer returns after paying
- **invoiceId** - public id returned by create-invoice; this is the only hosted checkout parameter

## Payment confirmation on your site

After a successful payment, SlicePay checkout sends a postMessage to the page that opened the popup. That message is not proof of payment.

```javascript
const inv = await fetch(`https://api.slicechain.io/api/gateway/payment-status/${invoiceId}`, {
  headers: { Authorization: `Bearer ${apiKey}` }
}).then((res) => res.json());

if (inv.status !== 'paid') throw new Error('unpaid');
if (inv.metadata.collectionId !== collectionId) throw new Error('collection');
if (inv.metadata.tokenId !== tokenId) throw new Error('token');
if (inv.amountUsd < expectedUsd - 0.01) throw new Error('amount');

const redeemed = await fetch(`https://api.slicechain.io/api/gateway/invoice/${invoiceId}/redeem`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${apiKey}` }
});
if (redeemed.status === 409) return; // already redeemed
// deliver the order
```

- Return URL includes: `?orderId=…&status=paid&tx=…&invoiceId=…`
- Unauthenticated `GET /payment-status/:invoiceId` returns status, orderId, and amountUsd, and omits metadata
- Authenticated status returns the locked metadata
- `POST /invoice/:invoiceId/redeem` is one-time; a repeat is HTTP 409 `alreadyRedeemed`
- `invoice.paid` webhooks use `X-SlicePay-Signature`, HMAC-SHA256 of `invoiceId|amountCents|orderId|status|timestamp|eventId`. Store `X-SlicePay-Event-Id` and ignore repeats
- `X-Pizza-Signature` remains HMAC-SHA256 of the raw JSON body
- Invoices expire after 30 minutes
- Invoice IDs are 128-bit random values

## Testing

- Mock merchant store: https://pay.slicechain.io/test-embed.html
- Business dashboard → Online Payment Gateway → Test SlicePay checkout
- Automated smoke test (self-hosted): `GATEWAY_TEST_API_KEY=... node scripts/gateway-smoke-test.js`
- Use a mainnet USDC wallet for a live end-to-end payment test

## Support

Questions about integration? Email slicepay@slicechain.io or open the business dashboard for gateway test tools.

## Related discovery

- OpenAPI: https://slicechain.io/.well-known/openapi/gateway.json
- API catalog: https://slicechain.io/.well-known/api-catalog
- Authentication: https://slicechain.io/auth.md
