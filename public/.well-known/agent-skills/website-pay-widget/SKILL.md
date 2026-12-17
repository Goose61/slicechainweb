# SlicePay Website Pay Widget

Embed crypto checkout on any website without blockchain code.

## When to use

Use this skill when integrating SlicePay into e-commerce stores, SaaS billing pages, or custom checkout flows.

## Integration

1. `POST https://api.slicechain.io/api/gateway/create-invoice` from your server with `Authorization: Bearer` API key, `merchantId`, `amountUsd`, `orderId`, and optional `metadata`.
2. Redirect the customer to `https://pay.slicechain.io/?invoiceId=PUBLIC_INVOICE_ID`.
3. Or embed `https://pay.slicechain.io/embed.js` with `data-invoice-id`.

Amount, order ID, and metadata in the hosted URL are ignored. The values locked at create-invoice are authoritative.

## Payment confirmation

- Checkout `postMessage` and the return URL are not proof of payment.
- From your server, `GET /api/gateway/payment-status/:invoiceId` with `Authorization: Bearer` API key.
- Assert `status`, `amountUsd`, `orderId`, and `metadata`, then `POST /api/gateway/invoice/:invoiceId/redeem` once before delivery.
- A second redeem returns HTTP 409 `alreadyRedeemed`.
- `invoice.paid` webhooks: verify `X-SlicePay-Signature` over `invoiceId|amountCents|orderId|status|timestamp|eventId` and reject a repeated `X-SlicePay-Event-Id`.

## Testing

- Mock store: https://pay.slicechain.io/test-embed.html
- Full guide: https://slicechain.io/website-pay-widget/

## Support

slicepay@slicechain.io
