"use client";

import { useState, useEffect, useCallback, type CSSProperties } from "react";
import Link from "next/link";
import {
  CalendarBlank,
  Medal,
  Users,
  CaretDown,
  CaretUp,
  Play,
  Stop,
  ArrowRight,
  LockSimple,
  Sparkle,
  UserPlus,
  TShirt,
  Trophy,
  Check,
  Smiley,
  Stack,
  BookOpen,
  FileText,
  ChatTeardropText,
  PlayCircle,
} from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import Footer from "@/components/footer";
import ScrollReveal from "@/components/scroll-reveal";
import HeroBannerImage from "@/components/hero-banner-image";
import HeroDinding, { DindingLayers } from "@/components/hero-dinding";
import PengurusSpotlight from "@/components/pengurus-spotlight";
import BeritaLaci from "@/components/berita-laci";
import FloatingAlert, { type FloatingAlertType } from "@/components/ui/floating-alert";

// Dynamic Imports untuk komponen below-the-fold & modal guna memangkas initial bundle
const FormAspirasi = dynamic(() => import("@/components/form-aspirasi"), {
  loading: () => (
    <div className="w-full h-80 rounded-3xl bg-white border border-slate-200/80 p-8 flex items-center justify-center animate-pulse">
      <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0094e0] animate-spin" />
    </div>
  ),
});

const HomepagePopup = dynamic(() => import("@/components/homepage-popup"), {
  ssr: false,
});
import { type BeritaItem, FALLBACK_BERITA } from "@/lib/types/berita";
import { getPublishedBerita } from "@/lib/supabase/berita";
import { HOME_NEWS_LIMIT } from "@/lib/utils/berita-laci";
import { supabase } from "@/lib/supabase/client";
import {
  type PengurusMember,
  sortKabinetHomepage,
} from "@/lib/data/pengurus";
import {
  type FiturUtamaSectionConfig,
  type FiturItemConfig,
  DEFAULT_FITUR_UTAMA,
  getFiturUtamaConfig,
  fetchFiturUtamaFromSupabase,
  FITUR_UTAMA_UPDATE_EVENT,
} from "@/lib/constants/fitur-utama";
import { ambilPengurusPublik } from "@/lib/supabase/pengurus-publik";

// URL Video YouTube Company Profile HIMASI (Ganti link di sini sesuai kebutuhan)
const YOUTUBE_VIDEO_URL = "https://youtu.be/ChpVoTLy36k";

const TENTANG_KALIMAT =
  "Himpunan Mahasiswa Sistem Informasi Institut Sains dan Bisnis Atma Luhur adalah Lembaga Keilmuan dan Kaderisasi yang menaungi seluruh mahasiswa Program Studi Sistem Informasi ISB Atma Luhur.";
const TENTANG_TEBAL = new Set(["Keilmuan", "Kaderisasi", "seluruh", "mahasiswa"]);

// Helper untuk mengekstrak Video ID dari berbagai format link YouTube
function getYouTubeVideoId(url: string): string {
  if (!url) return "dQw4w9WgXcQ";
  const trimmed = url.trim();
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = trimmed.match(regExp);
  if (match && match[1]) {
    return match[1];
  }
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  return "dQw4w9WgXcQ";
}

// Data Pertanyaan FAQ HIMASI Sesuai Referensi Desain
const FAQ_ITEMS = [
  {
    id: 1,
    icon: Smiley,
    question: "Apa itu HIMASI dan apa saja peran utamanya di ISB Atma Luhur?",
    answer:
      "\"HIMASI\" adalah organisasi mahasiswa dan lembaga keilmuan resmi di bawah naungan Program Studi Sistem Informasi di Institut Sains dan Bisnis Atma Luhur. Organisasi ini bertujuan untuk menjadi wadah pengembangan diri, kreativitas, kepemimpinan, dan keterampilan mahasiswa dalam bidang akademik, sosial, serta teknologi informasi.",
  },
  {
    id: 2,
    icon: Stack,
    question: "Berapa divisi dalam kepengurusan Kabinet HIMASI saat ini?",
    answer:
      "HIMASI ISB Atma Luhur Kabinet REKSABUDAYA menaungi 4 divisi strategis: Badan Pengurus Harian (BPH), Divisi Media Komunikasi dan Informasi (MEDKOMINFO), Divisi Hubungan Masyarakat (HUMAS), Divisi Bisnis Kreatif.",
  },
  {
    id: 3,
    icon: UserPlus,
    question: "Bagaimana alur pendaftaran untuk bergabung di HIMASI?",
    answer:
      "Mahasiswa aktif Program Studi Sistem Informasi dapat mendaftar saat periode Open Recruitment (Oprec) pengurus kabinet baru setiap awal tahun kepengurusan, melalui seleksi administrasi, tes wawasan keorganisasian, serta sesi wawancara.",
  },
  {
    id: 4,
    icon: Sparkle,
    question: "Apakah kegiatan seminar, workshop, atau kompetisi HIMASI terbuka untuk umum?",
    answer:
      "Ya! Sebagian besar agenda besar kami seperti FTI Festival, workshop, seminar terbuka untuk seluruh mahasiswa lintas fakultas maupun masyarakat umum dari universitas lain.",
  },
  {
    id: 5,
    icon: ChatTeardropText,
    question: "Bagaimana cara menyampaikan aspirasi, saran, atau aduan ke jurusan?",
    answer:
      "Mahasiswa dapat menyampaikan aspirasi kapan saja secara daring lewat formulir online di website ini yang langsung diadvokasikan ke Kaprodi Sistem Informasi.",
  },
];

// ===================================================================
// MISI KABINET (kalimatnya sama dengan app/profil/page.tsx)
// ===================================================================
const MISI_KABINET_ITEMS = [
  {
    lead: "Membangun lingkungan himpunan yang inklusif & supportive",
    text: "dengan menciptakan suasana organisasi yang nyaman, terbuka dan saling bantu, supaya semua anggota merasa didengar dan berkembang tanpa takut ketinggalan.",
  },
  {
    lead: "Mengoptimalkan media digital HIMASI",
    text: "secara edukatif, kreatif, dan interaktif yang tetap relevan dengan tujuan HIMASI sebagai sumber informasi dan inspirasi untuk mahasiswa SI",
  },
  {
    lead: "Menguatkan kolaborasi eksternal",
    text: "dengan menjalin kerja sama dengan startup, UMKM, dan komunitas digital untuk membuka peluang sponsor, informasi, dan jaringan HIMASI",
  },
  {
    lead: "Mempercepat adaptasi teknologi dalam kegiatan organisasi",
    text: "dengan menggunakan platform digital untuk administrasi, koordinasi hingga evaluasi, supaya HIMASI lebih gesit dan efisien",
  },
  {
    lead: "Meneruskan program unggulan",
    text: "yang sudah berjalan dengan lebih terstruktur",
  },
];

export default function Home() {
  // Deteksi redirect dari Supabase Auth Invite atau Password Recovery
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const hash = window.location.hash;
      if (hash.includes("type=invite") || hash.includes("type=recovery")) {
        window.location.replace(`/login${hash}`);
      }
    }
  }, []);

  const [isPlayingInline, setIsPlayingInline] = useState(false);
  const videoId = getYouTubeVideoId(YOUTUBE_VIDEO_URL);
  const [thumbSrc, setThumbSrc] = useState(
    `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
  );

  // State untuk Infinite Carousel Berita & Informasi (Sinkron Live dengan Berita Page)
  const [newsList, setNewsList] = useState<BeritaItem[]>(FALLBACK_BERITA);
  const [loadingNews, setLoadingNews] = useState(true);
  const [copiedToast, setCopiedToast] = useState(false);


  // Memuat data berita live dari Supabase / cache lokal
  useEffect(() => {
    let isMounted = true;
    async function loadHomeNews() {
      // Dibaca di sini, bukan di useState: render pertama harus sama dengan HTML dari server
      try {
        const cached = JSON.parse(localStorage.getItem("himasi_berita_local_cache") ?? "null");
        if (Array.isArray(cached) && cached.length > 0) {
          setNewsList(cached);
          setLoadingNews(false);
        }
      } catch {
        // Abaikan parse error
      }

      try {
        const liveArticles = await getPublishedBerita();
        if (isMounted) {
          if (liveArticles && liveArticles.length > 0) {
            setNewsList(liveArticles);
            if (typeof window !== "undefined") {
              try {
                localStorage.setItem("himasi_berita_local_cache", JSON.stringify(liveArticles));
              } catch {
                // Kuota storage
              }
            }
          } else {
            setNewsList((prev) => (prev.length > 0 ? prev : FALLBACK_BERITA));
          }
        }
      } catch (err) {
        console.warn("[HomeNews] Menggunakan berita fallback:", err);
        if (isMounted) setNewsList((prev) => (prev.length > 0 ? prev : FALLBACK_BERITA));
      } finally {
        if (isMounted) setLoadingNews(false);
      }
    }
    loadHomeNews();
    return () => {
      isMounted = false;
    };
  }, []);

  // State untuk Section FAQ (default item 1 terbuka sesuai referensi)
  const [openFaqId, setOpenFaqId] = useState<number | null>(1);

  const handleShare = (article: BeritaItem) => {
    const articleUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/berita/${article.slug}`
        : `/berita/${article.slug}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({
        title: article.title,
        text: article.excerpt,
        url: articleUrl,
      }).catch(() => {});
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`${article.title} - ${articleUrl}`);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    }
  };

  // Dynamic Pengurus Kabinet HIMASI (Tersinkronisasi Realtime dengan Supabase & Dashboard)
  const [pengurusList, setPengurusList] = useState<PengurusMember[]>([]);
  const [loadingPengurus, setLoadingPengurus] = useState(true);
  const [pengurusError, setPengurusError] = useState(false);

  const fetchPengurusData = useCallback(async () => {
    try {
      const { data, error } = await ambilPengurusPublik();

      if (error) throw error;

      const activeRows = (data ?? []).filter((row: any) => row.is_active !== false);
      const mapped: PengurusMember[] = activeRows.map((row: any) => ({
        id: String(row.id),
        nim: "",
        nama: row.nama || "",
        jabatan: row.jabatan || "",
        divisi: (row.divisi || "").trim().toUpperCase(),
        qrToken: "",
        image: row.foto_url || "",
        email: "",
        urutan: row.urutan != null ? Number(row.urutan) : undefined,
      }));
      setPengurusList(sortKabinetHomepage(mapped));
      setPengurusError(false);
    } catch (err) {
      console.warn("Gagal memuat pengurus homepage:", err);
      setPengurusError(true);
    } finally {
      setLoadingPengurus(false);
    }
  }, []);

  useEffect(() => {
    fetchPengurusData();

    // Supabase Realtime Listener agar sinkron otomatis saat Dashboard mengubah data pengurus
    const channel = supabase
      .channel("himasi_realtime_homepage_pengurus")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pengurus" },
        () => {
          fetchPengurusData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPengurusData]);

  const retryPengurus = () => {
    setPengurusError(false);
    setLoadingPengurus(true);
    fetchPengurusData();
  };

  // Dynamic Fitur Utama State (Tersinkronisasi Realtime dengan Dashboard & Supabase)
  const [fiturConfig, setFiturConfig] = useState<FiturUtamaSectionConfig>(DEFAULT_FITUR_UTAMA);
  const [fiturNoticeToast, setFiturNoticeToast] = useState<{
    title: string;
    message: string;
    type?: FloatingAlertType;
  } | null>(null);

  useEffect(() => {
    // 1. Muat dari localStorage / default
    setFiturConfig(getFiturUtamaConfig());

    // 2. Fetch data dari Supabase jika tersedia
    fetchFiturUtamaFromSupabase().then((data) => {
      if (data) setFiturConfig(data);
    });

    // 3. Listener event custom antar-tab & saat dashboard menyimpan
    const handleFiturUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<FiturUtamaSectionConfig>;
      if (customEvent.detail) {
        setFiturConfig(customEvent.detail);
      } else {
        setFiturConfig(getFiturUtamaConfig());
      }
    };

    window.addEventListener(FITUR_UTAMA_UPDATE_EVENT, handleFiturUpdate);

    // 4. Supabase Realtime Listener untuk tabel fitur_utama
    const channel = supabase
      .channel("himasi_realtime_homepage_fitur_utama")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "fitur_utama" },
        () => {
          fetchFiturUtamaFromSupabase().then((data) => {
            if (data) setFiturConfig(data);
          });
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener(FITUR_UTAMA_UPDATE_EVENT, handleFiturUpdate);
      supabase.removeChannel(channel);
    };
  }, []);

  const getFiturIcon = (iconName: string) => {
    switch (iconName) {
      case "UserPlus":
        return UserPlus;
      case "Shirt":
        return TShirt;
      case "Trophy":
        return Trophy;
      case "Award":
      default:
        return Medal;
    }
  };

  return (
    <div className="flex flex-col w-full max-w-full overflow-x-clip bg-white text-[#091e42] min-h-screen">
      {/* 0. Popup Pengumuman Beranda (Muncul saat pertama kali dibuka) */}
      <HomepagePopup />
      
      <HeroDinding>
      <section data-scrollbar-track="#00296e" className="relative -mb-px w-full overflow-hidden h-[calc(100dvh-64px)] min-h-[calc(100dvh-64px)] sm:h-auto sm:min-h-[92vh] flex flex-col justify-center items-center dinding-hero">
        
        {/* 1. Responsive Hero Banner System (Background Desktop & Mobile Berbeda) */}
        <HeroBannerImage />
        <DindingLayers />

        {/* 3. Ajakan Scroll: Simbol panah mengarah ke bawah memantul kecil di tengah bawah */}
        <button
          type="button"
          onClick={() => {
            document.getElementById("ikhtisar")?.scrollIntoView({ behavior: "smooth" });
          }}
          className="dinding-panah absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center justify-center p-2 rounded-full cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#00296E] focus-visible:ring-3 focus-visible:ring-white group select-none animate-bounce motion-reduce:animate-none"
          aria-label="Scroll ke konten bawah"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/85 hover:bg-white backdrop-blur-md border border-slate-200/80 shadow-md hover:shadow-lg flex items-center justify-center transition-all duration-200 group-hover:scale-110 group-active:scale-95">
            <CaretDown className="w-4 h-4 sm:w-5 sm:h-5 text-[#00296E]" weight="bold" />
          </div>
        </button>

        {/* 4. Text Carousel Besar Putih Semi-Transparan (Tanpa Simbol, Diangkat Sedikit ke Atas) */}
        <div className="hero-parallax-text absolute bottom-10 sm:bottom-16 md:bottom-20 inset-x-0 z-10 w-full overflow-hidden pointer-events-none select-none">
          <div className="flex w-full overflow-hidden">
            <div
              className="flex shrink-0 items-center min-w-full animate-marquee gap-10 sm:gap-16 pr-10 sm:pr-16"
              style={{ animationDuration: "60s" }}
            >
              {[...Array(4)].map((_, i) => (
                <span
                  key={`track-1-${i}`}
                  className="font-black text-4xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-6xl tracking-tight text-white/70 uppercase whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                >
                  HIMASI ATMALUHUR KABINET REKSABUDAYA
                </span>
              ))}
            </div>
            <div
              className="flex shrink-0 items-center min-w-full animate-marquee gap-10 sm:gap-16 pr-10 sm:pr-16"
              style={{ animationDuration: "60s" }}
              aria-hidden="true"
            >
              {[...Array(4)].map((_, i) => (
                <span
                  key={`track-2-${i}`}
                  className="font-black text-4xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-6xl tracking-tight text-white/70 uppercase whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                >
                  HIMASI ATMALUHUR KABINET REKSABUDAYA
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: TENTANG KAMI & COMPANY PROFILE VIDEO (Sesuai Referensi) */}
      <section id="tentang-himasi" aria-labelledby="judul-tentang" className="dinding-isi relative bg-white w-full overflow-x-clip">
        <div className="tentang-isi">
          <hgroup>
            <p className="tentang-kenal">Mengenal HIMASI</p>
            <h2 id="judul-tentang">
              <span className="dinding-judul">HIMASI Atma Luhur</span>
            </h2>
            <p className="tentang-kabinet">
              <span className="dinding-kabinet">Kabinet REKSABUDAYA</span>
            </p>
          </hgroup>

          <figure className="tentang-kartu" data-main={isPlayingInline || undefined}>
            <div className="tentang-sampul aspect-video overflow-clip">
              {isPlayingInline ? (
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&cc_load_policy=1&cc_lang_pref=id`}
                  title="Pemutar video: Company Profile HIMASI"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <img
                  src={thumbSrc}
                  alt="Sampul video Company Profile Himpunan Mahasiswa Sistem Informasi, Kabinet REKSABUDAYA"
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    setThumbSrc(`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`);
                  }}
                />
              )}
            </div>
            <figcaption>
              {/* Satu tombol untuk dua keadaan, supaya fokus keyboard tidak hilang saat video dibuka atau ditutup */}
              <button type="button" onClick={() => setIsPlayingInline((main) => !main)}>
                <span className="tentang-ikon" aria-hidden="true">
                  {isPlayingInline ? <Stop weight="fill" /> : <Play weight="fill" />}
                </span>
                {isPlayingInline ? "Tutup video" : "Tonton video profil"}
              </button>
              <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer">
                <span>
                  Buka di YouTube<span className="sr-only"> (tab baru)</span>
                </span>
              </a>
            </figcaption>
          </figure>

          <p className="tentang-kalimat">
            <span className="sr-only">{TENTANG_KALIMAT}</span>
            <span className="tentang-kata" aria-hidden="true">
              {TENTANG_KALIMAT.split(" ").flatMap((kata, i) => [
                i > 0 && " ",
                <span key={i} className={TENTANG_TEBAL.has(kata) ? "tebal" : undefined}>
                  {kata}
                </span>,
              ])}
            </span>
          </p>

          <div className="tentang-aksi">
            <Link href="/tentang">
              Lihat Selengkapnya<span className="sr-only"> tentang HIMASI</span>
            </Link>
          </div>
        </div>
      </section>
      </HeroDinding>

      {/* SECTION: HIMASI DALAM ANGKA */}
      <section id="himasi-angka" className="relative pt-16 pb-12 sm:pt-24 sm:pb-16 px-4 sm:px-6 lg:px-12 w-full overflow-x-clip scroll-mt-16">
        <div className="relative max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 items-stretch">
            
            {/* Kolom Kiri: Header 'HIMASI dalam Angka' */}
            <ScrollReveal direction="up" className="md:col-span-2 lg:col-span-1 flex flex-col justify-center py-2 pr-2">
              <div className="flex items-center gap-2 text-4xl font-extrabold text-[#00296E] uppercase">
                <span>HIMASI</span>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl font-bold tracking-tight text-[#00296E] leading-tight">
                dalam <span className="text-[#0094E0]">Angka</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-2.5 leading-relaxed font-normal">
                Lebih dari sekadar angka, ini adalah tentang perjalanan dan kontribusi.
              </p>
            </ScrollReveal>

            {/* Kolom Kanan: 3 Metric Cards */}
            {[
              {
                number: "",
                icon: CalendarBlank,
                title: "Est. 2010",
                subtitle: "16 tahun telah bersama dalam mengembangkan bakat dan minat mahasiswa Sistem Informasi.",
                iconStyle: "bg-[#0c2340] border border-[#0094E0]/40 text-[#0094E0]",
              },
              {
                number: "",
                icon: Users,
                title: "3 Divisi",
                subtitle: "Divisi yang telah bersatu dalam mengembangkan HIMASI dan Sistem Informasi.",
                iconStyle: "bg-[#0094E0] text-[#002257] shadow-md shadow-[#0094E0]/25",
              },
              {
                number: "",
                icon: Medal,
                title: "30 Anggota Aktif",
                subtitle: "30 anggota yang aktif dalam mengembangkan HIMASI dan Sistem Informasi.",
                iconStyle: "bg-[#0c2340] border border-[#0094E0]/40 text-[#0094E0]",
              },
            ].map((card, idx) => {
              const IconComponent = card.icon;
              return (
                <div
                  key={idx}
                  className="h-full relative rounded-2xl bg-[#00296E] border border-white/10 p-5 sm:p-6 flex flex-col justify-between shadow-xl hover:-translate-y-1 hover:border-[#0094E0]/40 transition-all duration-300 group"
                >
                  {/* Top Row: Icon on Left, Number on Right */}
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl ${card.iconStyle} flex items-center justify-center transition-transform group-hover:scale-105 shrink-0`}>
                      <IconComponent className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#0094E0]/80 tracking-wider font-mono">
                      {card.number}
                    </span>
                  </div>

                  {/* Content: Title, Underline, Subtitle */}
                  <div>
                    <h4 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                      {card.title}
                    </h4>
                    <div className="w-7 h-0.5 bg-[#0094E0] my-2 rounded-full" />
                    <p className="text-slate-300/90 text-xs mt-1.5 leading-relaxed font-normal">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}

          </div>
        </div>
      </section>

      {/* SECTION: VISI & MISI KABINET (Tumpukan: gerak ada di globals.css) */}
      <section id="visi-misi" aria-label="Visi dan Misi Kabinet" className="relative py-8 sm:py-10 px-4 sm:px-6 lg:px-12 bg-white w-full overflow-x-clip scroll-mt-16">
        <div className="tumpukan-isi max-w-6xl mx-auto">
          <div className="tumpukan-visi">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00296E] tracking-tight">Visi Kabinet</h2>
            <p>
              Mewujudkan HIMASI sebagai pusat <strong>kreativitas dan perkembangan teknologi</strong> yang kreatif, kolaboratif, dan relevan di mana setiap mahasiswa bisa berkembang bersama tanpa takut tertinggal.
            </p>
          </div>
          <div className="tumpukan-misi">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00296E] tracking-tight">Misi Kabinet</h2>
            <ol role="list">
              {MISI_KABINET_ITEMS.map((misi, index) => (
                <li key={misi.lead} style={{ "--n": index } as CSSProperties}>
                  <div className="tumpukan-kartu">
                    <span aria-hidden="true">{index + 1}</span>
                    <p>
                      <strong>{misi.lead}</strong> {misi.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* SECTION: DAFTAR FITUR UTAMA (TOGGLE OPEN / CLOSED DARI DASHBOARD) */}
      {fiturConfig.showSection && (
        <section id="fitur-utama" className="relative py-8 sm:py-10 px-4 sm:px-6 lg:px-12 bg-white w-full overflow-hidden scroll-mt-16">
          <ScrollReveal className="relative max-w-6xl mx-auto">
            <div className="mb-6 sm:mb-8">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00296E] tracking-tight">
                Daftar Fitur Utama
              </h2>
            </div>

            {/* Lembar Lipat: 4 Fitur Utama (Status Open / Closed Dinamis dari Dashboard) */}
            <div className="fitur-list">
              {fiturConfig.items.map((card) => {
                const IconComp = getFiturIcon(card.iconName);
                const isOpen = card.isOpen;
                const statusLabel = isOpen
                  ? (card.statusOpenText || "Lihat Selengkapnya")
                  : (card.statusClosedText || "Coming Soon");
                const isLocked = !isOpen && card.lockWhenClosed;

                const handleCardClick = (e: React.MouseEvent) => {
                  if (isLocked) {
                    e.preventDefault();
                    setFiturNoticeToast({
                      title: "Information",
                      message: `Fitur ${card.title} saat ini sedang ditutup (${statusLabel}). Pantau terus informasi terbaru di media sosial resmi HIMASI!`,
                      type: "info",
                    });
                  }
                };

                return (
                  <Link
                    key={card.id}
                    href={card.href}
                    onClick={handleCardClick}
                    className={`fitur-item ${isLocked ? "cursor-not-allowed" : "cursor-pointer"}`}
                    title={isLocked ? `${card.title} (${statusLabel})` : card.title}
                  >
                    <div className="fitur-face">
                      <IconComp weight="duotone" className="fitur-icon" aria-hidden="true" />
                      <div className="fitur-text">
                        <h3 className="fitur-title">{card.title}</h3>
                        <div className="fitur-meta">
                          <span className="fitur-status">{statusLabel}</span>
                          {!isOpen && (
                            <span className="fitur-tag">Closed</span>
                          )}
                        </div>
                      </div>
                      {isOpen && <ArrowRight weight="bold" className="fitur-mark fitur-arrow" aria-hidden="true" />}
                      {isLocked && <LockSimple weight="bold" className="fitur-mark" aria-hidden="true" />}
                    </div>
                  </Link>
                );
              })}
            </div>

          </ScrollReveal>
        </section>
      )}

      {/* SECTION: BERITA & INFORMASI TERKINI (TUMPUKAN KARTU 3D DI HP, LACI ARSIP 3D DI DESKTOP) */}
      <section id="berita-informasi" className="relative py-14 sm:py-20 px-4 sm:px-6 lg:px-12 bg-[#FFFFFF] w-full overflow-hidden">
        <BeritaLaci news={newsList.slice(0, HOME_NEWS_LIMIT)} loading={loadingNews} onShare={handleShare} />
      </section>

      {/* SECTION: PENGURUS HIMASI (SPOTLIGHT 3D) */}
      <PengurusSpotlight
        members={pengurusList}
        loading={loadingPengurus}
        error={pengurusError}
        onRetry={retryPengurus}
      />

      {/* SECTION: FORM ASPIRASI MAHASISWA */}
      <FormAspirasi />

      {/* SECTION: FREQUENTLY ASKED QUESTIONS (FAQ DENGAN SHAPE BOX & LEFT ALIGN) */}
      <section
        id="faq"
        className="relative py-2 sm:py-10 px-4 sm:px-6 lg:px-12 bg-white w-full overflow-hidden scroll-mt-16"
      >
        <ScrollReveal className="relative max-w-6xl mx-auto">
          {/* Header Left-Aligned Selaras dengan Section Lainnya */}
          <div className="mb-6 sm:mb-8 text-left">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00296E] tracking-tight leading-tight">
              Frequently Asked Questions
            </h2>
          </div>

          {/* List Accordion dengan Box / Shape Style Sesuai Kartu Lainnya */}
          <div className="space-y-4 sm:space-y-4">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              const IconComp = item.icon;
              return (
                <div
                  key={item.id}
                  className={`w-full rounded-[22px] sm:rounded-[26px] border transition-all duration-300 overflow-hidden ${
                    isOpen
                      ? "bg-slate-50 border-[#0094E0]/40 shadow-sm ring-1 ring-[#0094E0]/20"
                      : "bg-slate-50 border-slate-100 hover:border-slate-200/90 hover:bg-slate-50/80"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="w-full p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4.5 text-left cursor-pointer select-none group"
                    aria-expanded={isOpen}
                  >
                    <div
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isOpen
                          ? "bg-[#00296E] text-white border-[#00296E] shadow-sm"
                          : "bg-white text-slate-700 border-slate-200/90 group-hover:border-[#00296E]/40 group-hover:text-[#00296E]"
                      }`}
                    >
                      <IconComp className="w-5 h-5 stroke-[1.8]" />
                    </div>
                    <div className="flex-1 min-w-0 pt-1 sm:pt-1.5">
                      <h3
                        className={`text-sm sm:text-base md:text-[17px] font-bold transition-colors leading-snug ${
                          isOpen ? "text-[#00296E]" : "text-slate-900 group-hover:text-[#00296E]"
                        }`}
                      >
                        {item.question}
                      </h3>
                      {/* Jawaban Expandable */}
                      <div
                        className={`transition-all duration-300 ease-in-out overflow-hidden ${
                          isOpen ? "max-h-96 pt-3 opacity-100" : "max-h-0 pt-0 opacity-0"
                        }`}
                      >
                        <p className="text-slate-600 text-xs sm:text-sm md:text-[15px] leading-relaxed font-normal">
                          {item.answer}
                        </p>
                      </div>
                    </div>

                    {/* Chevron di Sisi Kanan */}
                    <div
                      className={`shrink-0 pt-1.5 sm:pt-2 transition-colors ${
                        isOpen ? "text-[#00296E]" : "text-slate-400 group-hover:text-slate-700"
                      }`}
                    >
                      {isOpen ? (
                        <CaretUp className="w-5 h-5" weight="bold" />
                      ) : (
                        <CaretDown className="w-5 h-5" weight="bold" />
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

        </ScrollReveal>
      </section>

      {/* Toast Notifikasi Berhasil Salin Link */}
      {copiedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#00296E] text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs sm:text-sm font-semibold animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" weight="bold" />
          <span>Tautan berita berhasil disalin!</span>
        </div>
      )}

      {/* Floating Alert Notifikasi Fitur Tertutup (Closed) - Modern & Unik di Atas Kanan */}
      {fiturNoticeToast && (
        <FloatingAlert
          isOpen={!!fiturNoticeToast}
          onClose={() => setFiturNoticeToast(null)}
          title={fiturNoticeToast.title}
          message={fiturNoticeToast.message}
          type={fiturNoticeToast.type || "info"}
          position="top-right"
          duration={5000}
        />
      )}

      {/* Footer Section Sesuai Referensi Layout */}
      <Footer />

    </div>
  );
}
