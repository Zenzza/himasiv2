import { DotsThreeCircle, Globe, InstagramLogo, LinkSimple, TiktokLogo, YoutubeLogo } from "@phosphor-icons/react";
import { urlWebAman } from "@/lib/utils/url-aman";
import gaya from "./content-planner.module.css";

export function IkonPlatform({ platform }: { platform: string }) {
  switch (platform) {
    case "TikTok":
      return <TiktokLogo weight="fill" aria-hidden />;
    case "Instagram":
      return <InstagramLogo weight="bold" aria-hidden />;
    case "YouTube":
      return <YoutubeLogo weight="fill" aria-hidden />;
    case "Web":
      return <Globe weight="bold" aria-hidden />;
    default:
      return <DotsThreeCircle weight="bold" aria-hidden />;
  }
}

export function kelasKertas(jenis: string): string {
  switch (jenis) {
    case "Edukasi":
      return gaya.kertasEdukasi;
    case "PHB":
      return gaya.kertasPhb;
    case "Apresia-SI":
      return gaya.kertasApresiasi;
    case "Pemberitahuan":
      return gaya.kertasPemberitahuan;
    default:
      return gaya.kertasLain;
  }
}

export function LingkarHariIni() {
  return (
    <svg className={gaya.lingkar} viewBox="0 0 46 36" preserveAspectRatio="none" aria-hidden>
      <path pathLength="1" d="M30 5C17 1 4 7 4 18s13 15 24 12 16-13 11-20S22 3 14 7" />
    </svg>
  );
}

export function Referensi({ url }: { url: string | null }) {
  if (!url) return null;
  const aman = urlWebAman(url);
  if (!aman) return <span className={gaya.referensiTeks}>Referensi: {url}</span>;
  return (
    <a className={gaya.referensi} href={aman} target="_blank" rel="noopener noreferrer">
      <LinkSimple weight="bold" aria-hidden />
      Buka referensi
    </a>
  );
}
