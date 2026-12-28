"use client";

import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase/client";
import { kirimTautanAkun, masukOprec, simpanSandi } from "@/lib/supabase/oprec";
import { BATAS_OPREC, emailDariNim, keadaanTautan, nimSah, tujuanAman } from "@/lib/utils/oprec";
import gaya from "./oprec.module.css";

const JEDA_KIRIM_ULANG = 60;

const PERIKSA: Record<string, (isi: string) => string | false> = {
  nama: (v) => {
    const n = v.trim().length;
    return (n < BATAS_OPREC.namaMin && "Tulis nama lengkapmu.") || (n > BATAS_OPREC.nama && `Nama paling panjang ${BATAS_OPREC.nama} karakter.`);
  },
  nim: (v) => !nimSah(v) && "NIM hanya berisi angka. Cek lagi di kartu mahasiswamu.",
  sandi: (v) => !v && "Tulis kata sandimu.",
  sandiBaru: (v) => v.length < 8 && "Kata sandi minimal 8 karakter.",
};

function Galat({ id, children }: { id?: string; children?: ReactNode }) {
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

/** Memeriksa isian, memindahkan fokus ke yang pertama salah, dan mengunci tombol selama permintaan berjalan. */
function useKirim(kirim: (isi: Record<string, string>) => Promise<void>) {
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);
  const terkunci = useRef(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (terkunci.current) return;
    const form = e.currentTarget;
    const isi = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const salah: Record<string, string> = {};
    for (const [nama, nilai] of Object.entries(isi)) {
      const pesan = PERIKSA[nama]?.(nilai);
      if (pesan) salah[nama] = pesan;
    }
    setGalat(salah);
    const pertama = Object.keys(salah)[0];
    if (pertama) return form.querySelector<HTMLInputElement>(`[name="${pertama}"]`)?.focus();

    terkunci.current = true;
    setSibuk(true);
    try {
      await kirim(isi);
    } catch (err) {
      setGalat({ form: err instanceof Error ? err.message : "Permintaan belum berhasil. Coba lagi sebentar lagi." });
    } finally {
      terkunci.current = false;
      setSibuk(false);
    }
  };
  return { galat, sibuk, onSubmit };
}

type Isian = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; galat?: string; children?: ReactNode };

function Garis({ id, label, galat, children, name = id, type, ...sisa }: Isian) {
  const [terlihat, setTerlihat] = useState(false);
  const sandi = type === "password";
  return (
    <div className={gaya.garisBawah}>
      <label htmlFor={id}>{label}</label>
      <div className={sandi ? gaya.sandi : undefined}>
        <input
          id={id}
          name={name}
          type={sandi && terlihat ? "text" : type}
          aria-invalid={!!galat}
          aria-describedby={`${children ? `b-${id} ` : ""}g-${id}`}
          {...sisa}
        />
        {sandi && (
          <button type="button" onClick={() => setTerlihat(!terlihat)} aria-label={terlihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
            {terlihat ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        )}
      </div>
      {children && <small id={`b-${id}`}>{children}</small>}
      <Galat id={`g-${id}`}>{galat}</Galat>
    </div>
  );
}

function Judul({ children, isi, fokus }: { children: ReactNode; isi: ReactNode; fokus?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  // Layar berganti tanpa pindah alamat: pembaca layar perlu dibawa ke judul barunya
  useEffect(() => {
    if (fokus) ref.current?.focus();
  }, [fokus]);
  return (
    <>
      <h1 ref={ref} tabIndex={-1}>
        {children}
      </h1>
      <p>{isi}</p>
    </>
  );
}

function LayarMasuk() {
  const router = useRouter();
  const lanjut = useSearchParams().get("lanjut");
  const { galat, sibuk, onSubmit } = useKirim(async ({ nim, sandi }) => {
    await masukOprec(nim, sandi);
    router.replace(tujuanAman(lanjut));
  });

  useEffect(() => {
    supabase.auth.getSession().then(
      ({ data }) => data.session && router.replace(tujuanAman(lanjut)),
      () => {},
    );
  }, [router, lanjut]);

  return (
    <>
      <Judul isi="Untuk mendaftar, melihat hasil seleksi, dan jadwal wawancaramu.">Masuk ke akunmu</Judul>
      <form noValidate onSubmit={onSubmit}>
        <Garis id="nim" label="NIM" inputMode="numeric" autoComplete="username" galat={galat.nim} />
        <Garis id="sandi" label="Kata sandi" type="password" autoComplete="current-password" galat={galat.sandi} />
        <Galat>{galat.form}</Galat>
        <button className={gaya.kirim} disabled={sibuk}>
          {sibuk ? "Memeriksa…" : "Masuk"}
        </button>
      </form>
      <p className={gaya.lain}>
        Belum punya akun?&nbsp;
        <Link className={gaya.teks} href="/oprec/akun">
          Buat akun
        </Link>
      </p>
      <p className={gaya.lain}>
        <Link className={gaya.teks} href="/oprec/akun?lupa=1">
          Lupa kata sandi
        </Link>
      </p>
    </>
  );
}

function CekEmail({ nim, nama }: { nim: string; nama?: string }) {
  const [tunggu, setTunggu] = useState(JEDA_KIRIM_ULANG);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    if (!tunggu) return;
    const jeda = setTimeout(() => setTunggu(tunggu - 1), 1000);
    return () => clearTimeout(jeda);
  }, [tunggu]);

  const kirimUlang = async () => {
    setSibuk(true);
    setGalat("");
    setPesan("");
    try {
      await kirimTautanAkun(nim, nama);
      setPesan("Email dikirim ulang.");
      setTunggu(JEDA_KIRIM_ULANG);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Email belum terkirim. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <>
      <Judul
        fokus
        isi={
          <>
            Kami mengirim tautan ke <b>{emailDariNim(nim)}</b>. Buka tautan itu untuk membuat kata sandi. Kamu boleh membukanya di perangkat lain.
          </>
        }
      >
        Cek emailmu
      </Judul>
      <p className={gaya.lain}>Tidak ada di kotak masuk? Cek folder spam, atau kirim ulang.</p>
      <p className={gaya.lain}>
        <button type="button" className={gaya.teks} disabled={sibuk || tunggu > 0} onClick={kirimUlang}>
          {tunggu > 0 ? `Kirim ulang dalam ${tunggu} detik` : "Kirim ulang"}
        </button>
      </p>
      <p role="status">{pesan}</p>
      <Galat>{galat}</Galat>
    </>
  );
}

function FormTautan({ denganNama, tombol }: { denganNama?: boolean; tombol: string }) {
  const [nim, setNim] = useState("");
  const [terkirim, setTerkirim] = useState<{ nim: string; nama?: string } | null>(null);
  const { galat, sibuk, onSubmit } = useKirim(async (isi) => {
    await kirimTautanAkun(isi.nim, isi.nama);
    setTerkirim({ nim: isi.nim, nama: isi.nama });
  });

  if (terkirim) return <CekEmail {...terkirim} />;
  return (
    <form noValidate onSubmit={onSubmit}>
      {denganNama && <Garis id="nama" label="Nama lengkap" autoComplete="name" galat={galat.nama} />}
      <Garis id="nim" label="NIM" inputMode="numeric" autoComplete="username" galat={galat.nim} value={nim} onChange={(e) => setNim(e.target.value)}>
        {nimSah(nim) ? `Tautan dikirim ke ${emailDariNim(nim)}` : "Tautan dikirim ke email kampusmu."}
      </Garis>
      <Galat>{galat.form}</Galat>
      <button className={gaya.kirim} disabled={sibuk}>
        {sibuk ? "Mengirim…" : tombol}
      </button>
    </form>
  );
}

function LayarAkun() {
  const lupa = useSearchParams().has("lupa");
  return lupa ? (
    <LayarTautan key="lupa" judul="Atur ulang kata sandi" isi="Tulis NIM-mu. Kami kirim tautan untuk membuat kata sandi baru.">
      <FormTautan tombol="Kirim tautan" />
    </LayarTautan>
  ) : (
    <LayarTautan key="buat" judul="Buat akun pendaftar" isi="Satu akun untuk satu mahasiswa. Kata sandi dibuat setelah kamu membuka tautan di email kampusmu.">
      <FormTautan denganNama tombol="Buat akun" />
    </LayarTautan>
  );
}

function LayarTautan({ judul, isi, children }: { judul: string; isi: string; children: ReactNode }) {
  return (
    <>
      <Judul isi={isi}>{judul}</Judul>
      {children}
      <p className={gaya.lain}>
        Sudah punya kata sandi?&nbsp;
        <Link className={gaya.teks} href="/oprec/masuk">
          Masuk
        </Link>
      </p>
    </>
  );
}

function LayarSandi() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [keadaan, setKeadaan] = useState<ReturnType<typeof keadaanTautan> | "memuat">("memuat");
  const { galat, sibuk, onSubmit } = useKirim(async ({ sandiBaru }) => {
    await simpanSandi(sandiBaru);
    router.replace("/oprec/saya");
  });

  useEffect(() => {
    // supabase-js mengosongkan hash hanya bila tautannya berhasil dipakai, jadi hash dibaca sesudahnya
    supabase.auth.getSession().then(
      ({ data }) => {
        setEmail(data.session?.user.email ?? "");
        setKeadaan(keadaanTautan(window.location.hash, !!data.session));
      },
      () => setKeadaan("gagal"),
    );
  }, []);

  if (keadaan === "memuat") return <p role="status">Memeriksa tautan…</p>;
  if (keadaan === "gagal")
    return (
      <>
        <Judul fokus isi="Tautanmu belum bisa diperiksa. Periksa koneksi internet, lalu muat ulang halaman ini.">
          Belum tersambung
        </Judul>
        <button type="button" className={gaya.kirim} onClick={() => window.location.reload()}>
          Muat ulang
        </button>
      </>
    );
  if (keadaan === "kedaluwarsa")
    return (
      <LayarTautan judul="Tautan ini sudah tidak berlaku" isi="Tautan hanya bisa dipakai satu kali dan punya batas waktu. Tulis NIM-mu untuk meminta yang baru.">
        <FormTautan tombol="Kirim tautan baru" />
      </LayarTautan>
    );
  return (
    <>
      <Judul
        isi={
          <>
            Kata sandi untuk <b>{email}</b>.
          </>
        }
      >
        Buat kata sandi
      </Judul>
      <form noValidate onSubmit={onSubmit}>
        {/* Supaya pengelola kata sandi menyimpan NIM yang dipakai saat masuk */}
        <input type="text" autoComplete="username" value={email.split("@")[0]} readOnly hidden />
        <Garis id="sandi" name="sandiBaru" label="Kata sandi, minimal 8 karakter" type="password" autoComplete="new-password" galat={galat.sandiBaru} />
        <Galat>{galat.form}</Galat>
        <button className={gaya.kirim} disabled={sibuk}>
          {sibuk ? "Menyimpan…" : "Simpan kata sandi"}
        </button>
      </form>
    </>
  );
}

const LAYAR = { masuk: LayarMasuk, akun: LayarAkun, sandi: LayarSandi };

export default function GerbangAkun({ layar }: { layar: keyof typeof LAYAR }) {
  const Isi = LAYAR[layar];
  return (
    <div className={`${gaya.akar} ${gaya.gerbang} font-poppins`}>
      <div className={gaya.kartu}>
        <div className={gaya.kolom}>
          <div className={gaya.atas}>
            <img src="/logo-himasi.png" alt="Logo HIMASI ISB Atma Luhur" width={40} height={40} />
            <Link className={gaya.pil} href="/oprec">
              <ArrowLeft aria-hidden="true" />
              Open Recruitment
            </Link>
          </div>
          <div className={gaya.strip} />
          <div className={gaya.tengah}>
            <Isi />
            <p className={gaya.bawah}>
              Pengurus HIMASI?&nbsp;
              <Link className={gaya.teks} href="/login">
                Masuk ke Dashboard
              </Link>
            </p>
          </div>
        </div>
        <div className={gaya.lebar} />
      </div>
    </div>
  );
}
