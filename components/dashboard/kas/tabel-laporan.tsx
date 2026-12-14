import { formatRupiah, labelBulan, rekapLaporan, type AnggotaKas, type KasIuran } from "@/lib/utils/kas";
import { KELAS_KOTAK, KELAS_TD, KELAS_TH } from "./gaya";

interface Props {
  tahun: string;
  bulan: string[];
  libur: number[];
  baris: { a: AnggotaKas; lunas: Map<string, KasIuran> }[];
}

// Garis per sel: border-collapse merusak kolom yang menempel
const GARIS = "border-b border-[#00296E]/10 dark:border-white/5";
const TH = `${KELAS_TH} ${GARIS} whitespace-nowrap`;
const TD = `${KELAS_TD} ${GARIS} !align-middle whitespace-nowrap`;
const ANGKA = `${TD} !px-2 text-center font-mono text-[11px]`;
const TEMPEL = "sticky -left-px !text-left max-sm:!whitespace-normal max-sm:min-w-[120px]";
const LATAR_TOTAL = "bg-slate-50 dark:bg-[#0a1f47]";

export default function TabelLaporan({ tahun, bulan, libur, baris }: Props) {
  const kolom = rekapLaporan(bulan, baris.map((b) => b.lunas), libur);
  // 0 = tertutup blok libur di kirinya
  const lebar = kolom.map((k, i) => {
    if (!k.blok || kolom[i - 1]?.blok) return 0;
    const akhir = kolom.findIndex((x, j) => j > i && !x.blok);
    return (akhir < 0 ? kolom.length : akhir) - i;
  });

  return (
    <div className={KELAS_KOTAK}>
      {/* Di luar area geser agar terbaca di layar sempit */}
      <h3 id="judul-laporan-iuran" className="px-3 py-3 border-b border-[#00296E]/15 dark:border-white/10 text-xs font-bold uppercase tracking-wider text-[#00296E] dark:text-[#38BDF8]">
        Laporan Pembayaran Uang Kas HIMASI · Jan–Des {tahun}
      </h3>
      <div className="overflow-x-auto">
        <table aria-labelledby="judul-laporan-iuran" className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th scope="col" className={TH}>No</th>
              <th scope="col" className={`${TH} ${TEMPEL} bg-white dark:bg-[#001438]`}>Nama</th>
              {bulan.map((b) => (
                <th key={b} scope="col" className={`${TH} !px-2 !text-center min-w-[76px]`}>{labelBulan(b).slice(0, 3)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((b, n) => (
              <tr key={b.a.id}>
                <td className={`${TD} font-mono text-[11px] !text-slate-500`}>{n + 1}</td>
                <th scope="row" className={`${TD} ${TEMPEL} !font-semibold bg-white dark:bg-[#001438]`}>{b.a.nama}</th>
                {kolom.map((k, i) => {
                  if (k.blok) {
                    return n === 0 && lebar[i] ? (
                      <td key={k.bulan} rowSpan={baris.length} colSpan={lebar[i]} className={`${TD} text-center bg-slate-100 dark:bg-white/5 text-[10px] font-mono uppercase tracking-wider !text-slate-400`}>
                        Libur
                      </td>
                    ) : null;
                  }
                  const bayar = b.lunas.get(k.bulan);
                  return <td key={k.bulan} className={ANGKA}>{bayar ? formatRupiah(bayar.jumlah) : <span className="text-slate-300 dark:text-slate-600">·</span>}</td>;
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              {/* Bukan colSpan: "Total" harus selebar kolom Nama yang menempel */}
              <td className={`${TH} ${LATAR_TOTAL}`} />
              <th scope="row" className={`${TH} ${TEMPEL} ${LATAR_TOTAL} !text-[#00296E] dark:!text-[#38BDF8]`}>Total</th>
              {kolom.map((k) => (
                <td key={k.bulan} className={`${ANGKA} ${LATAR_TOTAL} font-bold !text-[#00296E] dark:!text-[#38BDF8]`}>{k.total ? formatRupiah(k.total) : ""}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
