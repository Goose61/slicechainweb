/** Presentational intro — markup only; logic stays in pages/index.js */
export default function QrPageIntro({ isDemo }) {
  return (
    <div className="qr-page-intro reveal">
      <div>
        <span className="eyebrow">SLICEPAY · IN-PERSON CHECKOUT</span>
        <h2>
          Payment QR, <span className="shimmer-text">without the friction.</span>
        </h2>
        <p>Configure the invoice once, then let customers choose a compatible way to pay.</p>
      </div>
      <div className="qr-status-pill">
        <span className="pulse-dot" />
        {isDemo ? "Demo terminal" : "QR terminal flow"}
      </div>
    </div>
  );
}