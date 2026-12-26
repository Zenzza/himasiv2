import { supabase } from "@/lib/supabase/client";

export interface FiturItemConfig {
  id: "recruitment" | "order-baju" | "informasi" | "apresiasi" | string;
  title: string;
  href: string;
  iconName: "UserPlus" | "Shirt" | "Trophy" | "Award" | string;
  isOpen: boolean;
  statusOpenText: string;
  statusClosedText: string;
  lockWhenClosed?: boolean;
  urutan?: number;
}

export interface FiturUtamaSectionConfig {
  showSection: boolean;
  items: FiturItemConfig[];
}

export const DEFAULT_FITUR_UTAMA: FiturUtamaSectionConfig = {
  showSection: true,
  items: [
    {
      id: "recruitment",
      title: "Recruitment HIMASI",
      href: "/oprec",
      iconName: "UserPlus",
      isOpen: false,
      statusOpenText: "Lihat Selengkapnya",
      statusClosedText: "Coming Soon",
      lockWhenClosed: true,
      urutan: 1,
    },
    {
      id: "order-baju",
      title: "Order Baju Jurusan",
      href: "/order-baju",
      iconName: "Shirt",
      isOpen: false,
      statusOpenText: "Lihat Selengkapnya",
      statusClosedText: "Coming Soon",
      lockWhenClosed: true,
      urutan: 2,
    },
    {
      id: "informasi",
      title: "Pusat Informasi",
      href: "/informasi",
      iconName: "Trophy",
      isOpen: false,
      statusOpenText: "Lihat Selengkapnya",
      statusClosedText: "Coming Soon",
      lockWhenClosed: true,
      urutan: 3,
    },
    {
      id: "apresiasi",
      title: "Apresia-SI",
      href: "/apresiasi",
      iconName: "Award",
      isOpen: true,
      statusOpenText: "Lihat Selengkapnya",
      statusClosedText: "Coming Soon",
      lockWhenClosed: false,
      urutan: 4,
    },
  ],
};

// Key baru: key lama bisa berisi perubahan yang tidak pernah sampai ke database
export const FITUR_UTAMA_STORAGE_KEY = "himasi_fitur_utama_live_cache";
export const FITUR_UTAMA_UPDATE_EVENT = "himasi:fitur-utama-updated";

const ROW_ID = "beranda";
const COLUMNS = "show_section, items";

/**
 * Judul, tautan, ikon, dan urutan selalu dari kode, jadi data tersimpan tidak bisa mengarahkan pengunjung ke situs lain
 */
function parseFiturUtamaConfig(showSection: unknown, savedItems: unknown): FiturUtamaSectionConfig {
  const saved: (Partial<Record<keyof FiturItemConfig, unknown>> | null)[] = Array.isArray(savedItems) ? savedItems : [];
  const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
  const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value : fallback);

  return {
    showSection: bool(showSection, DEFAULT_FITUR_UTAMA.showSection),
    items: DEFAULT_FITUR_UTAMA.items.map((item) => {
      const found = saved.find((savedItem) => savedItem?.id === item.id);
      return {
        ...item,
        isOpen: bool(found?.isOpen, item.isOpen),
        statusOpenText: text(found?.statusOpenText, item.statusOpenText),
        statusClosedText: text(found?.statusClosedText, item.statusClosedText),
        lockWhenClosed: bool(found?.lockWhenClosed, item.lockWhenClosed !== false),
      };
    }),
  };
}

/**
 * Menyimpan salinan data yang sudah dikonfirmasi database, lalu menyiarkan custom event
 */
function cacheFiturUtamaConfig(config: FiturUtamaSectionConfig) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FITUR_UTAMA_STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn("Gagal menyimpan salinan Fitur Utama di browser:", err);
  }
  window.dispatchEvent(new CustomEvent(FITUR_UTAMA_UPDATE_EVENT, { detail: config }));
}

/**
 * Mendapatkan data live terakhir yang tersimpan di browser ini, atau default
 */
export function getFiturUtamaConfig(): FiturUtamaSectionConfig {
  if (typeof window === "undefined") return DEFAULT_FITUR_UTAMA;
  try {
    const cached = JSON.parse(localStorage.getItem(FITUR_UTAMA_STORAGE_KEY) ?? "null");
    return parseFiturUtamaConfig(cached?.showSection, cached?.items);
  } catch (err) {
    console.warn("Gagal memuat salinan Fitur Utama, menggunakan default:", err);
    return DEFAULT_FITUR_UTAMA;
  }
}

/**
 * Mengambil data live dari database. Mengembalikan null jika gagal.
 */
export async function fetchFiturUtamaFromSupabase(): Promise<FiturUtamaSectionConfig | null> {
  try {
    const { data, error } = await supabase.from("fitur_utama").select(COLUMNS).eq("id", ROW_ID).single();
    if (error) throw error;

    const config = parseFiturUtamaConfig(data.show_section, data.items);
    cacheFiturUtamaConfig(config);
    return config;
  } catch (err) {
    console.warn("Gagal memuat Fitur Utama dari database:", err);
    return null;
  }
}

/**
 * Menyimpan ke database. Mengembalikan true hanya jika database mengonfirmasi perubahan.
 */
export async function saveFiturUtamaConfig(config: FiturUtamaSectionConfig): Promise<boolean> {
  try {
    const items = config.items.map(({ id, isOpen, statusOpenText, statusClosedText, lockWhenClosed }) => ({
      id,
      isOpen,
      statusOpenText,
      statusClosedText,
      lockWhenClosed,
    }));
    const { data, error } = await supabase
      .from("fitur_utama")
      .update({ show_section: config.showSection, items })
      .eq("id", ROW_ID)
      .select(COLUMNS)
      // Tanpa single(), perubahan yang ditolak RLS terlihat berhasil: 0 baris tanpa error
      .single();
    if (error) throw error;

    cacheFiturUtamaConfig(parseFiturUtamaConfig(data.show_section, data.items));
    return true;
  } catch (err) {
    console.error("Gagal menyimpan Fitur Utama ke database:", err);
    return false;
  }
}
