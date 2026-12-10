"use client";

import { useLandingContent } from "../LandingLocaleContext";

export function LandingPayWidget() {
  const { brandMark, payWidgetSection } = useLandingContent();
  const { stats } = payWidgetSection;

  const statLabel = (raw: string) => {
    const parts = raw.split("\n");
    return (
      <>
        {parts[0]}
        {parts[1] ? (
          <>
            <br />
            {parts[1]}
          </>
        ) : null}
      </>
    );
  };

  return (
    <section className="section sec biz pay-widget-section" id="pay-widget">
      <div className="wrap">
        <div className="section-num" data-reveal>
          07 · {payWidgetSection.subtitle}
        </div>
        <div className="biz-grid" data-reveal style={{ ["--d" as string]: "100ms" }}>
          <div className="biz-left">
            <h2 dangerouslySetInnerHTML={{ __html: payWidgetSection.titleHtml }} />
            <p className="lede">{payWidgetSection.lede}</p>
            <a href={payWidgetSection.cta.href} className="btn btn-gold" style={{ alignSelf: "start" }}>
              {payWidgetSection.cta.label} <span className="arrow">→</span>
            </a>
            <div className="biz-stats">
              <div className="biz-stat">
                <div className="v">{stats.script.value}</div>
                <div className="l">{statLabel(stats.script.label)}</div>
              </div>
              <div className="biz-stat">
                <div className="v">{stats.fee.value}</div>
                <div className="l">{statLabel(stats.fee.label)}</div>
              </div>
              <div className="biz-stat">
                <div className="v">{stats.usdc.value}</div>
                <div className="l">{statLabel(stats.usdc.label)}</div>
              </div>
            </div>
          </div>
          <div className="biz-right">
            <div className="corner-tl"></div>
            <div className="corner-tr"></div>
            <div className="corner-bl"></div>
            <div className="corner-br"></div>
            <h3>
              {payWidgetSection.panelTitle.replace("SlicePay™", brandMark)}
            </h3>
            <div className="biz-list">
              {payWidgetSection.features.map((row) => (
                <div key={row.n} className="biz-row">
                  <div className="n">{row.n}</div>
                  <div>
                    <div className="t">{row.t}</div>
                    <div className="d">{row.d}</div>
                  </div>
                  <div className="tag">{row.tag}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}