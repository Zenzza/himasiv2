import type { ReactNode } from "react";
import Link from "next/link";

/** Kepala halaman dengan pola yang sama seperti /sertifikat dan /informasi. */
export default function KepalaOprec({ judul, bagian, children }: { judul: string; bagian?: string; children: ReactNode }) {
  const garis = (
    <span aria-hidden="true" className="text-slate-300">
      /
    </span>
  );
  return (
    <section className="pt-10 sm:pt-14 pb-7 sm:pb-9 px-4 sm:px-6 lg:px-12">
      <div className="max-w-3xl mx-auto text-center">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3"
        >
          <Link href="/" className="text-[#00296E] hover:underline underline-offset-4">
            Home
          </Link>
          {garis}
          {bagian ? (
            <>
              <Link href="/oprec" className="text-[#00296E] hover:underline underline-offset-4">
                Open Recruitment
              </Link>
              {garis}
              <span aria-current="page">{bagian}</span>
            </>
          ) : (
            <span aria-current="page">Open Recruitment</span>
          )}
        </nav>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#00296E] tracking-tight leading-tight text-balance">{judul}</h1>
        {children}
      </div>
    </section>
  );
}
