"use client";

import { useLandingContent } from "../LandingLocaleContext";


export function LandingMarquee() {
  const { marqueeItems } = useLandingContent();
  const items = [...marqueeItems, ...marqueeItems];
  return (
    <div className="marquee strip" aria-label="SlicePay features">
      <div className="track mq" aria-hidden="true">
        {items.map((text, i) => (
          <span key={i}>{text}</span>
        ))}
      </div>
    </div>
  );
}
