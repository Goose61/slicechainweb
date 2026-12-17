export const payWidgetPath = "/website-pay-widget/";

/** Landing page section 07 anchor */
export const payWidgetSectionAnchor = "#pay-widget";

export const payWidgetSection = {
  subtitle: "Website Pay Widget",
  titleHtml: 'Add crypto checkout to <span class="it">any website</span>',
  lede:
    "SlicePay's hosted payment gateway lets e-commerce stores, SaaS billing pages, and custom checkout flows accept USDC and multi-chain crypto with one script tag or a server-created invoice - no iframe, no wallet SDK, and no blockchain code on your site.",
  cta: { label: "Integration guide", href: payWidgetPath },
  features: [
    {
      n: "01",
      t: "Invoice embed",
      d: "Create the invoice on your server, then add embed.js with that invoice ID. The amount cannot be changed in the browser.",
      tag: "Live",
    },
    {
      n: "02",
      t: "Server-side invoices",
      d: "Create invoices from your backend so cart totals are authoritative, then redirect customers to pay.slicechain.io.",
      tag: "Live",
    },
    {
      n: "03",
      t: "Payment confirmation",
      d: "Checkout notifies your page via postMessage and appends status, tx hash, and order ID to your return URL.",
      tag: "Live",
    },
    {
      n: "04",
      t: "Multi-chain checkout",
      d: "Customers pay with USDC on Solana or swap from ETH, SOL, and other supported chains at checkout.",
      tag: "Live",
    },
  ],
  checkoutUrl: "https://pay.slicechain.io",
  embedUrl: "https://pay.slicechain.io/embed.js",
  testPageUrl: "https://pay.slicechain.io/test-embed.html",
};

export type GuideSection = {
  id: string;
  heading: string;
  body?: string;
  bullets?: string[];
  code?: string;
  codeLang?: string;
};

export const payWidgetGuide = {
  title: "Website Pay Widget - Integration Guide",
  lastUpdated: "2026-09-28",
  author: "SlicePay Developer Relations",
  description:
    "Step-by-step guide to embed the SlicePay crypto payment gateway on any website: script tag, hosted checkout URL, server-side invoices, postMessage confirmation, and testing.",
  sections: [
    {
      id: "overview",
      heading: "Overview",
      body:
        "SlicePay uses a **hosted checkout** pattern (similar to Stripe Checkout redirect). Your server creates an invoice with the amount, order ID, and optional metadata. The customer pays at pay.slicechain.io using that invoice ID. Funds settle to your linked merchant wallet in USDC.",
      bullets: [
        "Checkout host: https://pay.slicechain.io",
        "Embed script: https://pay.slicechain.io/embed.js",
        "Gateway API: https://api.slicechain.io/api/gateway",
        "No iframe required - popup or full-page redirect",
      ],
    },
    {
      id: "requirements",
      heading: "Before you start",
      bullets: [
        "A SlicePay business account with a linked Solana wallet (Business dashboard → Settings)",
        "Your merchant ID (MongoDB business `_id` from the dashboard or API)",
        "HTTPS on your production store (recommended for checkout popups)",
        "Business API key from Business dashboard → Settings (required to create invoices)",
      ],
    },
    {
      id: "embed",
      heading: "Embed script",
      body:
        "Create the invoice on your server first, then point embed.js at the returned invoice ID. The button opens hosted checkout. Amount, order ID, and metadata are already locked.",
      code: `<script src="https://pay.slicechain.io/embed.js"
  data-invoice-id="PUBLIC_INVOICE_ID"
  data-popup="true"></script>`,
      codeLang: "html",
    },
    {
      id: "hosted-url",
      heading: "Hosted checkout URL",
      body: "Redirect the customer to the invoice link. Amount and order ID in the query string are ignored.",
      code: `https://pay.slicechain.io/?invoiceId=PUBLIC_INVOICE_ID`,
      codeLang: "text",
    },
    {
      id: "server-invoice",
      heading: "Create the invoice",
      body:
        "Call this from your server with the business API key. The amount and metadata stored here are what fulfillment must trust.",
      code: `POST https://api.slicechain.io/api/gateway/create-invoice
Authorization: Bearer YOUR_BUSINESS_API_KEY

{
  "merchantId": "YOUR_MERCHANT_ID",
  "amountUsd": 12.00,
  "orderId": "mint-COLLECTION-42-NONCE",
  "metadata": { "collectionId": "COLLECTION", "tokenId": 42, "payerWallet": "PAYER" },
  "redirectUrl": "https://yourstore.com/thanks"
}

// Redirect the customer to:
// https://pay.slicechain.io/?invoiceId=PUBLIC_INVOICE_ID`,
      codeLang: "json",
    },
    {
      id: "parameters",
      heading: "Parameters reference",
      bullets: [
        "merchantId - your SlicePay business ID, sent to create-invoice",
        "amountUsd - checkout total in USD, locked at create-invoice (min $0.01)",
        "orderId - your order reference (1–128 characters), locked at create-invoice",
        "metadata - optional JSON object locked at create-invoice (max 4KB)",
        "description - optional note shown on receipt (max 500 characters)",
        "redirectUrl - where the customer returns after paying",
        "invoiceId - public id returned by create-invoice; this is the only hosted checkout parameter",
      ],
    },
    {
      id: "confirmation",
      heading: "Payment confirmation on your site",
      body:
        "After a successful payment, SlicePay checkout sends a postMessage to the page that opened the popup:",
      code: `window.addEventListener('message', (event) => {
  if (event.data?.type !== 'slicepay:paid') return;
  // Validate event.origin in production (https://pay.slicechain.io)
  console.log(event.data.orderId, event.data.txSignature, event.data.invoiceId);
});`,
      codeLang: "javascript",
      bullets: [
        "Return URL includes: ?orderId=…&status=paid&tx=…&invoiceId=…",
        "postMessage and the return URL are not proof of payment",
        "From your server, GET /api/gateway/payment-status/:invoiceId with Authorization: Bearer YOUR_BUSINESS_API_KEY",
        "That response includes the locked orderId, amountUsd, and metadata",
        "POST /api/gateway/invoice/:invoiceId/redeem once, with the same API key, before you deliver the order",
        "Reject a second redeem (HTTP 409 alreadyRedeemed)",
        "invoice.paid webhooks are signed with X-SlicePay-Signature over invoiceId|amountCents|orderId|status|timestamp|eventId. Store X-SlicePay-Event-Id and ignore repeats",
        "Invoices expire after 30 minutes",
      ],
    },
    {
      id: "testing",
      heading: "Testing",
      bullets: [
        "Mock merchant store: https://pay.slicechain.io/test-embed.html",
        "Business dashboard → Online Payment Gateway → Test SlicePay checkout",
        "Automated smoke test (self-hosted): node scripts/gateway-smoke-test.js in the platform repo",
        "Use a mainnet USDC wallet for a live end-to-end payment test",
      ],
    },
    {
      id: "support",
      heading: "Support",
      body:
        "Questions about integration? Email slicepay@slicechain.io or open the business dashboard for gateway test tools.",
    },
  ] satisfies GuideSection[],
};
