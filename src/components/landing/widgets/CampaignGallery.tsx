"use client";

import { useLandingContent } from "../LandingLocaleContext";
import { useCallback, useEffect, useRef, useState } from "react";

export function CampaignGallery() {
  const { gallery, galleryImages } = useLandingContent();
  const carRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const syncActiveFromScroll = useCallback(() => {
    const car = carRef.current;
    if (!car) return;
    const slides = [...car.querySelectorAll<HTMLElement>(".gallery-slide")];
    if (!slides.length) return;
    const x = car.scrollLeft;
    let best = 0;
    let bestDist = Infinity;
    slides.forEach((slide, i) => {
      const dist = Math.abs(slide.offsetLeft - car.offsetLeft - x);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setActive(best);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const car = carRef.current;
      if (!car) return;
      const slides = [...car.querySelectorAll<HTMLElement>(".gallery-slide")];
      if (!slides.length) return;
      const next = ((index % slides.length) + slides.length) % slides.length;
      const slide = slides[next];
      car.scrollTo({
        left: slide.offsetLeft - car.offsetLeft,
        behavior: "smooth",
      });
      setActive(next);
    },
    []
  );

  useEffect(() => {
    const car = carRef.current;
    if (!car) return;
    car.addEventListener("scroll", syncActiveFromScroll, { passive: true });
    return () => car.removeEventListener("scroll", syncActiveFromScroll);
  }, [syncActiveFromScroll]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(active + 1);
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(active - 1);
    }
  };

  return (
    <section className="section sec gallery-section" id="gallery" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="gallery-head">
          <div>
            <p className="eyebrow">09 · {gallery.subtitle}</p>
            <h2 className="h2">
              Campaign <em>Gallery</em>
            </h2>
            <p className="gallery-kicker">{gallery.title}</p>
          </div>
          <div className="cnav gallery-cnav">
            <button type="button" aria-label="Previous photo" onClick={() => goTo(active - 1)}>
              ←
            </button>
            <button type="button" aria-label="Next photo" onClick={() => goTo(active + 1)}>
              →
            </button>
          </div>
        </div>

        <div
          className="car gallery-car"
          ref={carRef}
          tabIndex={0}
          aria-label="SlicePay gallery"
          onKeyDown={onKeyDown}
        >
          {galleryImages.map((item) => (
            <figure key={item.src} className="slide gallery-slide">
              <div className="ph">
                <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />
              </div>
              <figcaption>{item.alt}</figcaption>
            </figure>
          ))}
        </div>

        <div className="dots gallery-dots" role="tablist" aria-label="Gallery photos">
          {galleryImages.map((item, index) => (
            <button
              key={item.src}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={`Photo ${index + 1}`}
              className={index === active ? "on" : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}