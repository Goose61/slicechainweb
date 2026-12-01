"use client";

import { useLandingContent } from "./LandingLocaleContext";

import dynamic from "next/dynamic";
import { LazyInView } from "./LazyInView";

const CampaignGallery = dynamic(
  () => import("./widgets/CampaignGallery").then((mod) => mod.CampaignGallery),
  { ssr: false, loading: () => null }
);

function GalleryPlaceholder() {
  const { gallery } = useLandingContent();
  return (
    <section className="section memes gallery-section" id="gallery" aria-hidden="true">
      <div className="wrap">
        <div className="section-num">09 · {gallery.subtitle}</div>
        <div className="memes-head">
          <h2>
            <span className="stroked">{gallery.title}</span>
          </h2>
        </div>
        <div className="campaign-slideshow-stage" style={{ minHeight: "min(50vh, 380px)" }} />
      </div>
    </section>
  );
}

export function LandingGallery() {
  const { gallery } = useLandingContent();
  return (
    <LazyInView fallback={<GalleryPlaceholder />} minHeight={420} rootMargin="320px 0px">
      <CampaignGallery />
    </LazyInView>
  );
}
