"use client";

import { useLandingContent } from "../LandingLocaleContext";


export function LandingMarquee() {
  const { marqueeItems } = useLandingContent();
  const items = [...marqueeItems, ...marqueeItems];
  return (
    <div className="marquee">
      <div className="track" aria-hidden="true">
        {items.map((text, i) => (
          <span key={i}>
            {text}
            <span className="dot"></span>
          </span>
        ))}
      </div>
    </div>
  );
}
