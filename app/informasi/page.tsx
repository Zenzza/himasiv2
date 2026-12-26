import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/footer";
import PapanInformasi, { KerangkaPapan } from "@/components/informasi/papan-informasi";

const DESKRIPSI = "Lomba, beasiswa, langganan gratis, workshop, dan bootcamp untuk mahasiswa Sistem Informasi.";

export const metadata: Metadata = {
  title: "Pusat Informasi",
  description: DESKRIPSI,
};

export default function InformasiPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-poppins selection:bg-[#0094e0]/20 selection:text-[#00296E]">
      <section className="pt-10 sm:pt-14 pb-7 sm:pb-9 px-4 sm:px-6 lg:px-12">
        <div className="max-w-3xl mx-auto text-center">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
            <Link href="/" className="text-[#00296E] hover:underline underline-offset-4">
              Home
            </Link>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span aria-current="page">Pusat Informasi</span>
          </nav>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#00296E] tracking-tight leading-tight text-balance">
            Pusat Informasi
          </h1>
          <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed text-balance">{DESKRIPSI}</p>
        </div>
      </section>

      <section className="flex-1 px-4 sm:px-6 lg:px-12 pb-16 sm:pb-20">
        <div className="max-w-6xl mx-auto">
          <Suspense fallback={<KerangkaPapan />}>
            <PapanInformasi />
          </Suspense>
        </div>
      </section>

      <Footer />
    </div>
  );
}
