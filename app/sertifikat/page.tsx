import type { Metadata } from "next";
import Link from "next/link";
import FormCekSertifikat from "@/components/form-cek-sertifikat";
import Footer from "@/components/footer";
import ScrollReveal from "@/components/scroll-reveal";

export const metadata: Metadata = {
  title: "Cek Keaslian Sertifikat",
  description: "Periksa apakah sebuah sertifikat benar diterbitkan oleh HIMASI ISB Atma Luhur.",
};

export default function CekSertifikatPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-poppins selection:bg-[#0094e0]/20 selection:text-[#00296E]">
      {/* Kepala halaman mengikuti pola Kalender dan Apresiasi */}
      <section className="pt-10 sm:pt-14 pb-8 sm:pb-10 px-4 sm:px-6 lg:px-12">
        <ScrollReveal className="max-w-3xl mx-auto text-center">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
            <Link href="/" className="text-[#00296E] hover:underline underline-offset-4">
              Home
            </Link>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span aria-current="page">Sertifikat</span>
          </nav>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#00296E] tracking-tight leading-tight text-balance">
            Cek Keaslian Sertifikat
          </h1>
          <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
            Pastikan sertifikat yang Anda pegang benar diterbitkan oleh HIMASI ISB Atma Luhur.
          </p>
        </ScrollReveal>
      </section>

      <section className="flex-1 px-4 sm:px-6 lg:px-12 pt-4 pb-16 sm:pb-20 bg-gradient-to-b from-white via-[#f3f8ff] to-white">
        <div className="max-w-5xl mx-auto">
          <FormCekSertifikat />
        </div>
      </section>

      <Footer />
    </div>
  );
}
