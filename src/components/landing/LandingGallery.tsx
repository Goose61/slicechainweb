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
    <section className="section sec gallery-section" id="gallery" aria-hidden="true" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="gallery-head">
          <div>
            <p className="eyebrow">09 · {gallery.subtitle}</p>
            <h2 className="h2">
              Campaign <em>Gallery</em>
            </h2>
            <p className="gallery-kicker">{gallery.title}</p>
          </div>
        </div>
        <div className="gallery-car" style={{ minHeight: "clamp(320px, 42vw, 480px)" }} />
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
