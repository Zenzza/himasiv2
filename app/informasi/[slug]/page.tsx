import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/footer";
import { PosterInformasi } from "@/components/informasi/kartu-poster";
import RincianInformasi from "@/components/informasi/rincian-informasi";
import gaya from "@/components/informasi/informasi.module.css";
import { getInformasiBySlug, urlPoster } from "@/lib/supabase/informasi";
import { hariIniWIB } from "@/lib/utils/informasi";

// Sisa hari dan info yang ditarik harus benar pada setiap kunjungan
export const dynamic = "force-dynamic";

const ambilInfo = cache(getInformasiBySlug);

interface Props {
  params: Promise<{ slug: string }>;
}

function potong(teks: string): string {
  const satuBaris = teks.replace(/\s+/g, " ").trim();
  return satuBaris.length <= 160 ? satuBaris : `${satuBaris.slice(0, 159).trimEnd()}…`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await ambilInfo(slug);
  if (!item) return { title: "Info tidak ditemukan" };

  const url = `/informasi/${item.slug}`;
  const description = potong(item.ringkasan);
  // openGraph halaman menggantikan seluruh milik layout, jadi gambar bawaan ditulis ulang di sini
  const gambar = item.poster_path ? urlPoster(item.poster_path) : "/hero-banner.jpg";
  return {
    title: item.judul,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "id_ID",
      siteName: "HIMASI ISB Atma Luhur",
      url,
      title: item.judul,
      description,
      images: [{ url: gambar, alt: item.judul }],
    },
    twitter: { card: "summary_large_image", title: item.judul, description, images: [gambar] },
  };
}

export default async function RincianInformasiPage({ params }: Props) {
  const { slug } = await params;
  const item = await ambilInfo(slug);
  if (!item) notFound();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-poppins selection:bg-[#0094e0]/20 selection:text-[#00296E]">
      <section className="flex-1 px-4 sm:px-6 lg:px-12 pt-8 sm:pt-12 pb-16 sm:pb-20">
        <div className={`mx-auto ${item.poster_path ? "max-w-5xl" : "max-w-2xl"}`}>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
            <Link href="/" className="text-[#00296E] hover:underline underline-offset-4 py-3">
              Home
            </Link>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <Link href="/informasi" className="text-[#00296E] hover:underline underline-offset-4 py-3">
              Informasi
            </Link>
          </nav>
          <div className={`${gaya.halaman} ${item.poster_path ? gaya.halamanBerposter : ""}`}>
            {item.poster_path && (
              <div className={gaya.posterLuar}>
                <PosterInformasi item={item} utuh />
              </div>
            )}
            <RincianInformasi item={item} hariIni={hariIniWIB()} idJudul="judul-rincian" tingkatJudul="h1" />
          </div>
          <Link href="/informasi" className={`${gaya.kedua} mt-6`}>
            Lihat semua info
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
