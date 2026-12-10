"use client";

import { useLandingContent } from "../LandingLocaleContext";
import { appUrl } from "@/lib/appUrl";
import { ContactLink } from "../ContactLink";

export function LandingFooter() {
  const {
    brandMark,
    brandName,
    businessLoginPath,
    businessSignupPath,
    contactPath,
    employeeLoginPath,
    footer,
    footerUi,
    logo,
    navLinks,
    payWidgetGuidePath,
    privacyPath,
    securityReportPath,
    social,
    termsPath,
  } = useLandingContent();
  const businessLoginHref = appUrl(businessLoginPath);
  const employeeLoginHref = appUrl(employeeLoginPath);

  return (
    <footer className="foot ft dk wv" id="footer">
      <div className="foot-big">{brandMark}</div>
      <div className="wrap" style={{ position: "relative", zIndex: 2 }}>
        <div className="foot-grid">
          <div className="foot-col">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <img
                src={logo}
                alt={`${brandName} crypto payment gateway logo`}
                style={{ height: 36, filter: "drop-shadow(0 0 12px rgba(59,158,255,.35))" }}
              />
              <span
                style={{
                  fontFamily: "var(--display)",
                  fontSize: 22,
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                }}
              >
                {brandMark}
              </span>
            </div>
            <p>{footer.address}</p>
            <p className="foot-seo-blurb">{footerUi.seoBlurb}</p>
            <div className="foot-soc-links">
              <a
                href={social.twitter}
                target="_blank"
                rel="noopener noreferrer"
                title="X / Twitter"
                className="foot-soc-btn"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.261 5.632 5.903-5.632Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href={social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                title="LinkedIn"
                className="foot-soc-btn"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
            </div>
            <p style={{ marginTop: 16, fontSize: 13, color: "var(--bone-dim)" }}>
              <ContactLink />
            </p>
          </div>
          <div className="foot-col">
            <p className="foot-col-title">{footerUi.navigate}</p>
            {navLinks.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </div>
          <div className="foot-col">
            <p className="foot-col-title">{footerUi.portals}</p>
            <a href={businessSignupPath}>{footerUi.businessSignup}</a>
            <a href={businessLoginHref}>{footerUi.businessLogin}</a>
            <a href={employeeLoginHref}>{footerUi.employeeLogin}</a>
            <ContactLink>{footerUi.support}</ContactLink>
          </div>
          <div className="foot-col">
            <p className="foot-col-title">{footerUi.developers}</p>
            <a href={payWidgetGuidePath}>{footerUi.payWidgetGuide}</a>
            <a href="#pay-widget">{footerUi.payWidgetOverview}</a>
            <a href="#security">{footerUi.security}</a>
            <a href={securityReportPath}>{footerUi.securityReport}</a>
            <a
              href="https://pay.slicechain.io/test-embed.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              {footerUi.embedTestPage}
            </a>
            <a href={contactPath}>{footerUi.contact}</a>
          </div>
          <div className="foot-col">
            <p className="foot-col-title">{footerUi.platform}</p>
            <a href="#mission">{footerUi.missionVision}</a>
            <a href="#about">{footerUi.about}</a>
            <a href="#team">{footerUi.team}</a>
            <a href="#marketing">{footerUi.howItWorks}</a>
            <a href="#gallery">{footerUi.gallery}</a>
          </div>
        </div>
        <div className="foot-bot">
          <span className="foot-bot-side">{footer.copyright}</span>
          <p className="foot-disclaimer">
            {footerUi.disclaimer}
            <br />
            <a href={termsPath} style={{ color: "inherit", textDecoration: "underline" }}>
              {footerUi.terms}
            </a>
            {" · "}
            <a href={privacyPath} style={{ color: "inherit", textDecoration: "underline" }}>
              {footerUi.privacy}
            </a>
          </p>
          <span className="foot-bot-side foot-bot-end">
            {brandMark} · {footerUi.builtForMerchants}
          </span>
        </div>
      </div>
    </footer>
  );
}