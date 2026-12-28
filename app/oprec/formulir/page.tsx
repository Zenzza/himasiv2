import { Suspense } from "react";
import type { Metadata } from "next";
import Footer from "@/components/footer";
import FormulirOprec from "@/components/oprec/formulir-oprec";

export const metadata: Metadata = { title: "Formulir Open Recruitment", robots: { index: false } };

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-poppins selection:bg-[#0094e0]/20 selection:text-[#00296E]">
      <div className="flex-1 pb-16 sm:pb-20">
        <Suspense>
          <FormulirOprec />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
