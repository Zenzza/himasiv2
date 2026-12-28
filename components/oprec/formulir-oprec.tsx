"use client";

import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { WarningCircle } from "@phosphor-icons/react";
import GalatMuat from "@/components/oprec/galat-muat";
import KartuPeserta from "@/components/oprec/kartu-peserta";
import KepalaOprec from "@/components/oprec/kepala-oprec";
import { useSayaOprec } from "@/components/oprec/use-saya-oprec";
import { INFO_DIVISI } from "@/lib/data/oprec";
import { kirimPendaftaran } from "@/lib/supabase/oprec";
import { BATAS_OPREC, formatTanggal, isianAwal, keadaanOprec, kunciDraf, labelDivisi, langkahBoleh, periksaLangkah } from "@/lib/utils/oprec";
import type { DivisiOprec, GalatIsian, IsianOprec, SayaOprec } from "@/lib/types/oprec";
import gaya from "./oprec.module.css";

const LANGKAH = ["Data diri", "Divisi dan alasan", "Periksa dan kirim"];
const PILIHAN: [string, string, string][] = INFO_DIVISI.map((d) => [d.id, labelDivisi(d.id), d.nama]);
const alamat = (n: number) => `/oprec/formulir?langkah=${n}`;
const namaDivisi = (id: string) => (id === "tidak-ada" ? "Tidak ada" : id ? labelDivisi(id as DivisiOprec) : "-");

function Galat({ id, children }: { id: string; children?: string }) {
  return (
    <p className={gaya.galat} id={id} role="alert">
      {children && (
        <>
          <WarningCircle aria-hidden="true" />
          <span>{children}</span>
        </>
      )}
    </p>
  );
}

type PropsIsian = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  name: string;
  label: string;
  galat?: string;
  bantuan?: string;
  onIsi?: (nilai: string) => void;
};

function Isian({ name, label, galat, bantuan, onIsi, ...sisa }: PropsIsian) {
  return (
    <div className={gaya.isian}>
      <label htmlFor={`f-${name}`}>{label}</label>
      <input
        id={`f-${name}`}
        name={name}
        aria-invalid={!!galat}
        aria-describedby={`${bantuan ? `b-${name} ` : ""}g-${name}`}
        onChange={onIsi && ((e) => onIsi(e.target.value))}
        {...sisa}
      />
      {bantuan && <small id={`b-${name}`}>{bantuan}</small>}
      <Galat id={`g-${name}`}>{galat}</Galat>
    </div>
  );
}

function Pilih({
  name,
  label,
  opsi,
  nilai,
  nonaktif,
  galat,
  onIsi,
}: {
  name: string;
  label: string;
  opsi: [string, string, string][];
  nilai: string;
  nonaktif?: string;
  galat?: string;
  onIsi: (nilai: string) => void;
}) {
  return (
    <fieldset className={gaya.isian} aria-describedby={`g-${name}`}>
      <legend>{label}</legend>
      <div className={gaya.pilih}>
        {opsi.map(([id, judul, ket]) => (
          <label key={id}>
            <input type="radio" name={name} value={id} checked={nilai === id} disabled={id === nonaktif} onChange={() => onIsi(id)} />
            <div>
              {judul}
              <span>{ket}</span>
            </div>
          </label>
        ))}
      </div>
      <Galat id={`g-${name}`}>{galat}</Galat>
    </fieldset>
  );
}

function Ringkas({ judul, langkah, isi }: { judul: string; langkah: number; isi: [string, string][] }) {
  return (
    <div>
      <div className={gaya.judulPeriksa}>
        <h3>{judul}</h3>
        <Link className={gaya.teks} href={alamat(langkah)} scroll={false} aria-label={`Ubah ${judul.toLowerCase()}`}>
          Ubah
        </Link>
      </div>
      <dl className={gaya.daftar}>
        {isi.map(([a, b]) => [<dt key={a}>{a}</dt>, <dd key={`${a}-isi`}>{b}</dd>])}
      </dl>
    </div>
  );
}

/** Hanya dipasang setelah data akun termuat, saat pendaftaran masih menerima isian. */
export function IsiFormulir({ saya, langkah: diminta, awal }: { saya: SayaOprec; langkah: string | null; awal: IsianOprec }) {
  const router = useRouter();
  const periode = saya.periode!;
  const nim = saya.akun.nim ?? saya.pendaftaran!.nim;
  const [isian, setIsian] = useState(awal);
  const [galat, setGalat] = useState<GalatIsian & { setuju?: string; kirim?: string }>({});
  const [setuju, setSetuju] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const terkunci = useRef(false);
  const refLangkah = useRef<HTMLOListElement>(null);
  const refJudul = useRef<HTMLHeadingElement>(null);

  const langkah = langkahBoleh(diminta, isian, periode);
  const tampil = useRef(langkah);
  useEffect(() => {
    if (tampil.current === langkah) return;
    tampil.current = langkah;
    refLangkah.current?.scrollIntoView();
    refJudul.current?.focus({ preventScroll: true });
  }, [langkah]);

  const isi = (kolom: keyof IsianOprec) => (nilai: string) => {
    const baru = { ...isian, [kolom]: nilai };
    if (kolom === "divisi_utama" && baru.divisi_cadangan === nilai) baru.divisi_cadangan = "";
    setIsian(baru);
    setGalat({ ...galat, [kolom]: undefined });
    try {
      sessionStorage.setItem(kunciDraf(nim), JSON.stringify(baru));
    } catch {} // penyimpanan penuh atau diblokir: isian tetap ada selama halaman terbuka
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (terkunci.current) return;
    const salah = langkah === 3 ? (setuju ? {} : { setuju: "Centang dulu untuk mengirim." }) : periksaLangkah(langkah, isian, periode);
    setGalat(salah);
    const pertama = [...e.currentTarget.elements].find((el) => (el as HTMLInputElement).name in salah && !(el as HTMLInputElement).disabled);
    if (pertama) return (pertama as HTMLElement).focus();
    if (langkah < 3) return router.push(alamat(langkah + 1), { scroll: false });

    terkunci.current = true;
    setSibuk(true);
    try {
      await kirimPendaftaran(isian);
      try {
        sessionStorage.removeItem(kunciDraf(nim));
      } catch {}
      router.replace("/oprec/saya?terkirim=1");
    } catch (err) {
      terkunci.current = false;
      setSibuk(false);
      setGalat({ kirim: err instanceof Error ? err.message : "Pendaftaran belum terkirim. Coba lagi." });
    }
  };

  const panjang = isian.alasan.trim().length;
  let layar: ReactNode;
  if (langkah === 1)
    layar = (
      <div className={gaya.dua}>
        <Isian name="nama" label="Nama lengkap" autoComplete="name" value={isian.nama} onIsi={isi("nama")} galat={galat.nama} />
        <Isian name="nim" label="NIM" value={nim} readOnly bantuan="Diambil dari akunmu." />
        <div className={gaya.isian}>
          <label htmlFor="f-angkatan">Angkatan</label>
          <select
            id="f-angkatan"
            name="angkatan"
            value={isian.angkatan}
            onChange={(e) => isi("angkatan")(e.target.value)}
            aria-invalid={!!galat.angkatan}
            aria-describedby="g-angkatan"
          >
            <option value="" disabled>
              Pilih angkatan
            </option>
            {periode.angkatan.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <Galat id="g-angkatan">{galat.angkatan}</Galat>
        </div>
        <Isian
          name="wa"
          label="Nomor WhatsApp"
          type="tel"
          autoComplete="tel"
          placeholder="Contoh: 0812 0000 0000"
          value={isian.wa}
          onIsi={isi("wa")}
          galat={galat.wa}
        />
      </div>
    );
  else if (langkah === 2)
    layar = (
      <div className={gaya.dua}>
        <Pilih name="divisi_utama" label="Pilihan utama" opsi={PILIHAN} nilai={isian.divisi_utama} onIsi={isi("divisi_utama")} galat={galat.divisi_utama} />
        <Pilih
          name="divisi_cadangan"
          label="Pilihan cadangan"
          opsi={[...PILIHAN, ["tidak-ada", "Tidak ada", "Hanya memilih satu divisi"]]}
          nilai={isian.divisi_cadangan}
          nonaktif={isian.divisi_utama}
          onIsi={isi("divisi_cadangan")}
          galat={galat.divisi_cadangan}
        />
        <div className={`${gaya.isian} ${gaya.penuh}`}>
          <label htmlFor="f-alasan">Kenapa kamu ingin bergabung?</label>
          <small id="b-alasan">
            Minimal {BATAS_OPREC.alasanMin} karakter. Ceritakan juga apa yang ingin kamu kerjakan di divisi pilihanmu.
          </small>
          <textarea
            id="f-alasan"
            name="alasan"
            value={isian.alasan}
            onChange={(e) => isi("alasan")(e.target.value)}
            aria-invalid={!!galat.alasan}
            aria-describedby="b-alasan g-alasan"
          />
          <p className={gaya.hitung}>{panjang.toLocaleString("id-ID")} dari 1.000 karakter</p>
          <Galat id="g-alasan">{galat.alasan}</Galat>
        </div>
        <div className={gaya.penuh}>
          <Isian
            name="portofolio"
            label="Tautan portofolio (boleh kosong)"
            type="url"
            placeholder="https://"
            value={isian.portofolio}
            onIsi={isi("portofolio")}
            galat={galat.portofolio}
          />
        </div>
      </div>
    );
  else
    layar = (
      <>
        <div className={gaya.periksa}>
          <Ringkas
            judul="Data diri"
            langkah={1}
            isi={[
              ["Nama", isian.nama],
              ["NIM", nim],
              ["Angkatan", isian.angkatan],
              ["WhatsApp", isian.wa],
            ]}
          />
          <Ringkas
            judul="Divisi dan alasan"
            langkah={2}
            isi={[
              ["Utama", namaDivisi(isian.divisi_utama)],
              ["Cadangan", namaDivisi(isian.divisi_cadangan)],
              ["Portofolio", isian.portofolio.trim() || "-"],
              ["Alasan", isian.alasan.trim()],
            ]}
          />
        </div>
        <label className={gaya.setuju}>
          <input
            type="checkbox"
            name="setuju"
            checked={setuju}
            onChange={(e) => {
              setSetuju(e.target.checked);
              setGalat({});
            }}
            aria-invalid={!!galat.setuju}
            aria-describedby="g-setuju"
          />
          <span>Isian ini benar, dan panitia boleh memakainya untuk seleksi.</span>
        </label>
        <Galat id="g-setuju">{galat.setuju}</Galat>
      </>
    );

  return (
    <div className={gaya.wrap}>
      <div className={`${gaya.formulir} ${gaya.berkartu}`}>
        <form className={gaya.isiForm} noValidate onSubmit={onSubmit}>
          <ol className={gaya.langkah} ref={refLangkah}>
            {LANGKAH.map((x, i) => (
              <li key={x} className={i + 1 < langkah ? gaya.sudah : undefined} aria-current={i + 1 === langkah ? "step" : undefined}>
                {x}
              </li>
            ))}
          </ol>
          <h2 ref={refJudul} tabIndex={-1}>
            {LANGKAH[langkah - 1]}
          </h2>
          {layar}
          <Galat id="g-kirim">{galat.kirim}</Galat>
          <div className={gaya.aksi}>
            <Link
              className={`${gaya.tombol} ${gaya.kedua}`}
              href={langkah > 1 ? alamat(langkah - 1) : "/oprec/saya"}
              scroll={langkah === 1}
            >
              {langkah > 1 ? "Kembali" : "Batal"}
            </Link>
            <button className={`${gaya.tombol} ${gaya.utama}`} disabled={sibuk}>
              {langkah < 3 ? "Lanjut" : sibuk ? "Mengirim…" : saya.pendaftaran ? "Simpan perubahan" : "Kirim pendaftaran"}
            </button>
          </div>
        </form>
        <aside className={gaya.sampingKartu} aria-label="Pratinjau kartu pesertamu">
          <div className={`${gaya.panel} ${gaya.panggung}`}>
            <KartuPeserta
              nama={isian.nama}
              nim={nim}
              periode={periode.nama}
              divisi={isian.divisi_utama ? `Divisi ${namaDivisi(isian.divisi_utama)}` : "Divisi pilihanmu"}
              status="Sedang mengisi formulir"
              cap={saya.pendaftaran ? 1 : 0}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

const bacaDraf = (nim: string) => {
  try {
    return sessionStorage.getItem(kunciDraf(nim));
  } catch {
    return null;
  }
};

export default function FormulirOprec() {
  const router = useRouter();
  const params = useSearchParams();
  const { status, saya, pesan, muatUlang } = useSayaOprec();
  const keadaan = saya && keadaanOprec(saya);
  const terbuka = keadaan === "belum-daftar" || keadaan === "terkirim";

  useEffect(() => {
    if (keadaan && !terbuka) router.replace("/oprec/saya");
  }, [keadaan, terbuka, router]);

  return (
    <div className={gaya.akar}>
      <KepalaOprec judul="Formulir Pendaftaran" bagian="Formulir">
        <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
          Bisa diubah sampai pendaftaran ditutup{saya?.periode && ` pada ${formatTanggal(saya.periode.tutup)}`}.
        </p>
      </KepalaOprec>
      {status === "galat" ? (
        <GalatMuat pesan={pesan} cobaLagi={muatUlang} />
      ) : saya && terbuka ? (
        <IsiFormulir
          saya={saya}
          langkah={params.get("langkah")}
          awal={isianAwal(saya, bacaDraf(saya.akun.nim ?? saya.pendaftaran!.nim), params.get("divisi"))}
        />
      ) : (
        <p role="status" className="text-center text-slate-600">
          Memuat formulir…
        </p>
      )}
    </div>
  );
}
