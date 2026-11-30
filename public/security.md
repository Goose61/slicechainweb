# SlicePay platform security audit

**Date:** 30 November 2026  
**Scope:** Hosted checkout gateway, QR terminal (Solana Pay), merchant and employee portals, OAuth and agent discovery metadata, and public demo merchant experience.  
**Method:** Independent penetration test findings (November 2026) were remediated in application source; gateway invoice controls from the October 2026 recheck were re-verified. This document is a transparency report for merchants and security reviewers. It is not a certificate of zero vulnerability.

SlicePay continues to improve defenses as the platform grows. Report issues to **slicepay@slicechain.io** with subject line **Security disclosure**.

## Executive summary

An external review identified ways that unauthenticated callers could abuse checkout metadata, forge QR-terminal ledger entries, mis-attribute employee commission, and confuse machine clients with mismatched OAuth discovery documents. Between **14 and 30 November 2026** we shipped server-side fixes that bind terminal payments to authenticated merchant sessions, validate on-chain settlement before ledger writes, and require merchant API keys (or an authenticated business dashboard session) for invoice creation.

Hosted checkout remains **safe when invoices are created on the merchant server**: the USD charge is locked at `create-invoice`, checkout URLs carry only `invoiceId`, and fulfillment webhooks are HMAC-signed.

The **public demo merchant** (`/business/demo/`) remains available for product evaluation. Demo sessions cannot change production settings, reveal full API keys, or configure webhooks; QR and gateway test flows work with the demo JWT within those bounds.

## What changed after the November 2026 review

| Area | Risk addressed | Control now in production |
| --- | --- | --- |
| Gateway invoices | `STATIC-` order prefix skipped API key | All `create-invoice` paths require a valid merchant API key **or** a Bearer business JWT for the same `merchantId` (dashboard and demo test checkout) |
| Pricing inputs | Conflicting `amountUsd` and `amount`+`currency` | Mutually exclusive fields; strict numeric validation on `amountUsd` |
| Invoice display | Untrusted payer text in agent surfaces | Sanitization on `description` / `orderId`; public invoice views mask sensitive fields and label third-party text |
| QR terminal session | Unauthenticated `POST /api/sp/session` | Business or employee JWT required; merchant wallet resolved server-side; client-supplied wallets rejected |
| QR ledger | Forged `save-qr-transaction` records | Requires matching payment session, registered wallet, amount tolerance, on-chain confirmation, and employee attribution when present |
| SLICE discounts | Client-declared burn at session time | Session registration rejects `sliceToRedeem`; discounts apply at wallet pay time via the payment endpoint with on-chain burn |
| Employee signup | Automated junk registrations | Turnstile, disposable-email policy, stricter rate limits; production self-register gated by `EMPLOYEE_SELF_REGISTER_ENABLED` |
| Employee commissions API | PII in roster responses | Business commission listing returns operational fields only |
| PAJ on-ramp | Weak session binding on repeat orders | Session token required and compared on existing-order branch; customer session TTL capped |
| OAuth metadata | Customer login advertised as token endpoint | Discovery documents describe API-key auth; `/api/oauth/token` returns `501 oauth_not_implemented` |
| QR deep links | JWT in query string | Terminal launch puts session token in URL **hash** (`#auth=`), not query parameters |
| Demo merchant | Over-broad mutation lock | Demo login enabled in production when configured; sensitive writes (settings, webhooks, API key reveal) stay blocked |

## Checkout and gateway controls (re-verified)

These controls were present before November 2026 and were confirmed again in source review.

| Control | Implementation |
| --- | --- |
| Unguessable invoice IDs | `publicId` from 16 random bytes via `GatewayInvoice.generatePublicId` |
| Amount locked at creation | `POST /api/gateway/create-invoice` stores `amountUsd` after server-side fiat conversion |
| Checkout URL cannot change amount | Hosted checkout loads `invoiceId` only; extra amount or order parameters are ignored |
| Payment status minimizes leakage | Anonymous polls receive a public view; full metadata requires merchant API key |
| Single fulfillment | `POST /invoice/:id/redeem` requires API key and succeeds once (409 on repeat) |
| Signed webhooks | `invoice.paid` uses HMAC-SHA256 over a canonical string plus `X-SlicePay-Event-Id` |
| Profile API key hygiene | Business profile returns a key prefix only, not the full secret |

## End-to-end payment flow

**Create.** Your server calls `POST /api/gateway/create-invoice` with `apiKey`, `orderId`, and either `amountUsd` or `amount` with `currency`. SlicePay stores `amountUsd` and returns `invoiceId`.

**Pay.** The shopper opens hosted checkout with `invoiceId` only. Quotes and `start-payment` use the stored amount. Unauthenticated callers cannot apply SLICE discounts through quote or start-payment APIs.

**Confirm.** `GET /payment-status/:invoiceId` exposes the locked amount and status for checkout. Merchant metadata and redeem actions require the API key.

**In-person USDC.** The QR terminal registers a payment session with the merchant JWT, then builds a short Solana Pay reference URL. After the wallet signs on-chain, `save-qr-transaction` accepts the record only when the session, wallet, amount, and signature match.

**Notify.** On pending-to-paid, SlicePay POSTs a signed `invoice.paid` webhook. Your store must verify the signature and deduplicate on event id.

## Residual risks and merchant responsibilities

1. **Medium — API key in browser embed.** If `embed.js` is configured with `data-api-key`, anyone who can view the page can copy the key. **Always create invoices on your server.**

2. **Low — Public read by invoice id.** Status, invoice, and receipt endpoints intentionally expose enough data for wallets and checkout without a key. Invoice ids must stay unguessable and out of public logs.

3. **Low — Webhook replay on your side.** SlicePay sends a unique event id; your endpoint must reject reused ids after signature verification.

4. **Operational — Third-party surfaces.** AI gateway host hardening, PAJ email authentication (SPF/DMARC), and treasury/admin process reviews are tracked operationally and are not fully covered by this application audit.

5. **Dependency hygiene.** Next.js and other frontend dependencies were bumped where flagged; keep production images rebuilt after `npm install` on deploy hosts.

## Public demo merchant

- Entry: **slicechain.io/business/demo/** (issues a time-limited JWT marked `demoMode`).
- **Allowed:** Dashboard preview, transaction history read, QR terminal launch, gateway test invoice creation with dashboard JWT, payment quotes.
- **Blocked:** Saving business settings, revealing or rotating the live API key, and webhook configuration changes.
- Demo QR payments use the same session binding as production merchants, on the demo business wallet.

## Practical rules for merchants

- Keep the gateway API key on your server; never embed it in static HTML.
- Use `data-invoice-id` in the website pay widget after server-side `create-invoice`.
- Verify webhook HMAC and event id uniqueness before marking orders paid.
- Treat invoice `description` and `orderId` as **untrusted third-party text** in automation and assistant workflows.
- For employees, use invite flows in production; set `EMPLOYEE_SELF_REGISTER_ENABLED=true` only if you intentionally allow open signup.

## Components reviewed

- `app/backend/src/routes/gateway.js`, `gatewayPricing.js`, `gatewayInvoiceSecurity.js`
- `app/backend/src/routes/usdcPaymentWithRewards.js`, `blockchain.js`, `business.js`, `employee.js`, `pajRoutes.js`
- `app/backend/src/middleware/terminalSessionAuth.js`
- `app/backend/src/services/solanaPayQrService.js`, `gatewayReceiptService.js`
- `public/.well-known/oauth-authorization-server`, `oauth-protected-resource`, `jwks.json`
- Hosted checkout and marketing security pages (`public/security.md`, `/security/`)

## Not in scope of this report

On-chain Solana program formal verification, third-party wallet software, Cloudflare and nginx edge configuration, MongoDB hosting SLAs, and physical data-center controls were not re-tested as part of this write-up. No live exploit campaign was executed against production while preparing this document.

## Document history

| Version | Date | Summary |
| --- | --- | --- |
| Gateway recheck | 1 October 2026 | Initial hosted-checkout source review (PDF archive) |
| Platform audit | 30 November 2026 | Pentest remediation, QR terminal hardening, metadata alignment, demo preserved |