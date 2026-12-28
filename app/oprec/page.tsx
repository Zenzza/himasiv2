import type { Metadata } from "next";
import Footer from "@/components/footer";
import HalamanOprec from "@/components/oprec/halaman-oprec";
import KepalaOprec from "@/components/oprec/kepala-oprec";

export const metadata: Metadata = {
  title: "Open Recruitment",
  description: "Jadwal seleksi, pilihan divisi, dan pendaftaran anggota baru HIMASI ISB Atma Luhur.",
};

export default function OprecPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-poppins selection:bg-[#0094e0]/20 selection:text-[#00296E]">
      <KepalaOprec judul="Open Recruitment">
        <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed text-balance">
          HIMASI mencari anggota baru. Lihat jadwal, divisi, dan syaratnya, lalu daftar dari halaman ini.
        </p>
      </KepalaOprec>
      <div className="flex-1 pb-16 sm:pb-20">
        <HalamanOprec />
      </div>
      <Footer />
    </div>
  );
}
