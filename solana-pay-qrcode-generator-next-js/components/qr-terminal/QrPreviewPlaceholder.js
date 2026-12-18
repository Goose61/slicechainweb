/** Side-column preview placeholder before QR is generated */
export default function QrPreviewPlaceholder() {
  return (
    <div className="card qr-preview-card reveal">
      <div className="row between">
        <div>
          <span className="eyebrow">LIVE PREVIEW</span>
          <h3>Your checkout canvas</h3>
        </div>
        <span className="preview-status">Ready to configure</span>
      </div>
      <div className="qr-placeholder">
        <div className="placeholder-corners">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="placeholder-qr">QR</div>
        <b>Your QR appears here</b>
        <small>Fill in the request details, then generate the customer QR.</small>
      </div>
    </div>
  );
}