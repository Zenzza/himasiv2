"use client";

import { useEffect, useRef, useState } from "react";
import { siapkanBerkasSurat } from "@/lib/supabase/persuratan";
import { adalahDocx, PESAN } from "@/lib/utils/nomor-docx";

type Keadaan =
  | { status: "memuat" | "word" }
  | { status: "foto"; alamat: string }
  | { status: "pdf"; alamat: string; bisaDisematkan: boolean }
  | { status: "gagal"; pesan: string };

const KELAS_AREA = "w-full h-[60vh] border border-[#00296E]/20 dark:border-white/10 bg-white";
/** Doctype mencegah mode lama browser (tabel tidak mewarisi font); CSP menahan gambar atau gaya dari internet. */
const KERANGKA =
  `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; font-src data: blob:; style-src 'unsafe-inline'"></head><body></body></html>`;
const KELAS_PESAN = "py-6 text-center text-slate-500 dark:text-slate-400";

/** docx-preview mengukur lebar tab 500 ms setelah menggambar; lembar tidak boleh diubah ukurannya sebelum itu. */
const JEDA_TAB = 600;

/** Menggambar Word di dalam bingkai tanpa skrip: surat dari luar bisa memuat tautan atau HTML berbahaya. */
async function gambarWord(asal: Blob, bingkai: HTMLIFrameElement): Promise<void> {
  const [{ renderAsync }, { pisahkanGambar, letakkanGambar, letakkanTabel, urutkanGaya }] = await Promise.all([
    import("docx-preview"),
    import("@/lib/utils/gambar-docx"),
  ]);
  const { berkas, gambar, tabel } = await pisahkanGambar(asal).catch((err) => {
    // bentuk yang tidak dikenal tidak boleh membuat surat gagal tampil: pakai kemampuan pustaka saja
    console.warn("[persuratan] Grup dan gambar mengambang tidak bisa disiapkan:", err);
    return { berkas: asal, gambar: [], tabel: [] };
  });
  const dok = bingkai.contentDocument;
  if (!dok) return;
  dok.open();
  dok.write(KERANGKA);
  dok.close();
  await renderAsync(berkas, dok.body, dok.head, {
    renderAltChunks: false,
    experimental: true,
    ignoreLastRenderedPageBreak: false,
  }).catch((err) => {
    console.warn("[persuratan] Berkas Word tidak bisa digambar:", err);
    throw new Error(PESAN.rusak);
  });
  dok.head.querySelectorAll("style").forEach((el) => (el.textContent = urutkanGaya(el.textContent ?? "")));
  const gaya = dok.createElement("style");
  // selebar isinya (minimal selebar bingkai), supaya sisi kiri lembar tidak terpotong saat lebih lebar dari layar
  gaya.textContent =
    "body{margin:0;background:gray}.docx-wrapper{padding:12px!important;box-sizing:border-box;width:max-content;min-width:100%}" +
    // paragraf kosong setinggi satu baris, dan tabel bebas ikut dihitung dalam tinggi halaman
    ".docx p{min-height:1.2em;min-height:1lh}.docx>article{display:flow-root}.docx td{box-sizing:border-box}";
  dok.head.append(gaya);
  dok.querySelectorAll("a[href]").forEach((a) => a.removeAttribute("href"));
  letakkanTabel(dok, tabel);
  await new Promise((r) => setTimeout(r, JEDA_TAB));
  letakkanGambar(dok, gambar);
}

/** Pratinjau berkas surat di detail. Pasang dengan key per berkas dan nomor supaya dimuat ulang saat berubah. */
export default function PratinjauBerkasSurat({ surat }: { surat: Parameters<typeof siapkanBerkasSurat>[0] }) {
  const word = adalahDocx(surat.file_name);
  const foto = /\.png$/i.test(surat.file_name ?? "") ? "png" : /\.jpe?g$/i.test(surat.file_name ?? "") ? "jpeg" : null;
  const didukung = word || foto || /\.pdf$/i.test(surat.file_name || ".pdf");
  const bingkai = useRef<HTMLIFrameElement>(null);
  const [keadaan, setKeadaan] = useState<Keadaan>({ status: "memuat" });

  useEffect(() => {
    if (!didukung) return;
    let batal = false;
    let alamat = "";
    let pengamat: ResizeObserver | null = null;

    (async () => {
      try {
        const berkas = await siapkanBerkasSurat(surat);
        if (batal) return;
        if (foto) {
          alamat = URL.createObjectURL(new Blob([berkas], { type: `image/${foto}` }));
          setKeadaan({ status: "foto", alamat });
          return;
        }
        if (!word) {
          // tipe ditetapkan di sini: HTML yang menyamar sebagai PDF tidak boleh berjalan di dashboard
          alamat = URL.createObjectURL(new Blob([berkas], { type: "application/pdf" }));
          setKeadaan({ status: "pdf", alamat, bisaDisematkan: navigator.pdfViewerEnabled !== false });
          return;
        }
        const el = bingkai.current;
        if (!el) return;
        await gambarWord(berkas, el);
        if (batal) return;
        // lembar A4 lebih lebar dari layar ponsel: perkecil sampai pas
        const sesuaikan = () => {
          const dok = el.contentDocument;
          const isi = dok?.querySelector<HTMLElement>(".docx-wrapper");
          if (!dok || !isi) return;
          isi.style.zoom = "1";
          isi.style.zoom = String(Math.min(1, dok.documentElement.clientWidth / isi.offsetWidth));
        };
        pengamat = new ResizeObserver(sesuaikan);
        pengamat.observe(el);
        setKeadaan({ status: "word" });
      } catch (err) {
        if (!batal) setKeadaan({ status: "gagal", pesan: err instanceof Error ? err.message : "kesalahan tidak dikenal" });
      }
    })();

    return () => {
      batal = true;
      pengamat?.disconnect();
      if (alamat) URL.revokeObjectURL(alamat);
    };
    // surat baru berarti komponen baru (lihat key di pemanggil)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!didukung) return <p className={KELAS_PESAN}>Pratinjau tidak tersedia untuk jenis berkas ini.</p>;

  return (
    <div className="mt-3">
      {keadaan.status === "memuat" && (
        <p role="status" className={KELAS_PESAN}>
          Memuat pratinjau...
        </p>
      )}
      {keadaan.status === "gagal" && (
        <p role="alert" className="py-4 text-red-600 dark:text-red-400">
          Pratinjau gagal dimuat: {keadaan.pesan}
        </p>
      )}

      {word && keadaan.status !== "gagal" && (
        <>
          {/* tetap terpasang selagi memuat: docx-preview menggambar langsung ke dalamnya */}
          <iframe
            ref={bingkai}
            title={`Pratinjau ${surat.file_name}`}
            sandbox="allow-same-origin"
            className={`${KELAS_AREA} ${keadaan.status === "word" ? "" : "invisible h-0! border-0"}`}
          />
          {keadaan.status === "word" && (
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Tampilan bisa sedikit berbeda dari Word. Berkas unduhan tetap tepat.
            </p>
          )}
        </>
      )}

      {keadaan.status === "foto" && (
        <div className={`${KELAS_AREA} overflow-auto`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- alamat blob, tidak bisa dioptimalkan */}
          <img src={keadaan.alamat} alt={`Foto surat ${surat.file_name}`} className="w-full" />
        </div>
      )}

      {keadaan.status === "pdf" && (
        <>
          {keadaan.bisaDisematkan && (
            <iframe src={keadaan.alamat} title={`Pratinjau ${surat.file_name || "berkas surat"}`} className={KELAS_AREA} />
          )}
          <a
            href={keadaan.alamat}
            target="_blank"
            rel="noreferrer"
            className={`mt-2 flex items-center justify-center min-h-11 border border-[#00296E]/30 dark:border-white/20 bg-white dark:bg-[#001438] text-[#00296E] dark:text-white font-mono text-xs font-bold ${keadaan.bisaDisematkan ? "lg:hidden" : ""}`}
          >
            Buka PDF
          </a>
        </>
      )}
    </div>
  );
}
