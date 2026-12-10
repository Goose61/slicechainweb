/** Fixed marketing backdrop: navy, orbs, mesh, wave lines (scroll-independent). */
export function LandingBackdrop() {
  return (
    <div className="landing-backdrop" aria-hidden="true">
      <div className="landing-backdrop__glow g1" />
      <div className="landing-backdrop__glow g2" />
      <div className="landing-backdrop__mesh" />
      <canvas
        className="waves landing-backdrop__waves"
        data-amp="0.5"
        data-lines="8"
        data-y="0.48"
        aria-hidden="true"
      />
    </div>
  );
}