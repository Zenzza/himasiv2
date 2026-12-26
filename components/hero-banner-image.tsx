"use client";

import { useState, useEffect } from "react";
import {
  DEFAULT_HERO_BANNER,
  getHeroBannerConfig,
  BANNER_UPDATE_EVENT,
  type HeroBannerConfig,
} from "@/lib/constants/banner";
import { DINDING_MEDIA } from "@/lib/utils/hero-dinding";

interface HeroBannerImageProps {
  className?: string;
  showOverlay?: boolean;
}

/** The wall photo without its text: in the "Masuk dinding" transition that text is live HTML. */
const CLEAN_PHOTO = "/hero-banner-kosong.jpg";

/** The banner chosen in the dashboard, kept up to date. isDefault: no other photo is set. */
export function useHeroBanner() {
  const [config, setConfig] = useState<HeroBannerConfig>(DEFAULT_HERO_BANNER);

  useEffect(() => {
    setConfig(getHeroBannerConfig());

    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<HeroBannerConfig>;
      if (customEvent.detail) {
        setConfig(customEvent.detail);
      } else {
        setConfig(getHeroBannerConfig());
      }
    };

    window.addEventListener(BANNER_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(BANNER_UPDATE_EVENT, handleUpdate);
  }, []);

  const isDefault =
    config.desktopImage === DEFAULT_HERO_BANNER.desktopImage && config.mobileImage === DEFAULT_HERO_BANNER.mobileImage;
  return { config, isDefault };
}

export default function HeroBannerImage({
  className = "",
  showOverlay = true,
}: HeroBannerImageProps) {
  const { config, isDefault } = useHeroBanner();

  return (
    <div className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none ${className}`}>
      {/* 
        SISTEM RESPONSIVE HERO BANNER (DESKTOP & MOBILE BERBEDA):
        - Pada viewport Mobile (< 768px): Browser otomatis memuat 'mobileImage' (rasio portrait/vertikal)
        - Pada viewport Desktop (>= 768px): Browser otomatis memuat 'desktopImage' (rasio landscape/horizontal)
        - Banner bawaan saat transisi "Masuk dinding" aktif: satu foto tanpa tulisan untuk semua lebar layar
      */}
      <picture className="hero-parallax-photo absolute inset-0 w-full h-full block">
        {/* data-kosong: HeroDinding switches it off when Tentang does not fit the pinned screen */}
        {isDefault && <source data-kosong media={DINDING_MEDIA} srcSet={CLEAN_PHOTO} width={2000} height={1085} />}

        {/* Source Khusus Layar Mobile (< 768px) */}
        <source
          media="(max-width: 767px)"
          srcSet={config.mobileImage}
          width={800}
          height={1422}
        />

        {/* Source Khusus Layar Tablet & Desktop (>= 768px) */}
        <source
          media="(min-width: 768px)"
          srcSet={config.desktopImage}
        />

        {/* Fallback Image Element */}
        <img
          src={config.desktopImage}
          alt={config.alt || DEFAULT_HERO_BANNER.alt}
          width={2000}
          height={1085}
          className={`w-full h-full object-cover ${
            config.mobilePosition || "object-center"
          } md:${config.desktopPosition || "object-[center_65%]"}`}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      {/* Tanah dan orang di depan, dari foto yang sama, supaya bisa bergerak lebih cepat dari dinding */}
      <div className="dinding-tanah" aria-hidden="true" />

      {/* Gradient Overlay: Transisi halus navbar atas (#00296E) ke bagian bawah (#FFFFFF) */}
      {showOverlay && (
        <>
          <div
            className="dinding-langit absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, #00296E 0%, rgba(0, 41, 110, 0.72) 8%, rgba(0, 41, 110, 0.22) 16%, rgba(0, 41, 110, 0.04) 24%, transparent 28%)",
            }}
          />
          <div
            className="dinding-pudar-bawah absolute inset-0 pointer-events-none"
            style={{ background: "linear-gradient(180deg, transparent 92%, rgba(255, 255, 255, 0.75) 98%, #FFFFFF 100%)" }}
          />
        </>
      )}
    </div>
  );
}
