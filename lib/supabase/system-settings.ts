import { supabase } from "./client";

export interface MaintenanceSettings {
  enabled: boolean;
  message: string;
  estimatedEnd: string;
  updatedAt?: string;
}

export const DEFAULT_MAINTENANCE_STATE: MaintenanceSettings = {
  enabled: false,
  message: "Layanan HIMASI sedang diperbarui oleh administrator untuk peningkatan performa dan keamanan.",
  estimatedEnd: "~15-30 Menit",
};

/**
 * Safely parse maintenance payload from Supabase or localStorage
 */
export function parseMaintenancePayload(data: unknown): MaintenanceSettings {
  if (!data) {
    return { ...DEFAULT_MAINTENANCE_STATE };
  }

  let parsed: any = data;
  if (typeof data === "string") {
    try {
      parsed = JSON.parse(data);
    } catch {
      return { ...DEFAULT_MAINTENANCE_STATE };
    }
  }

  if (typeof parsed !== "object" || parsed === null) {
    return { ...DEFAULT_MAINTENANCE_STATE };
  }

  return {
    enabled: Boolean(parsed.enabled),
    message: typeof parsed.message === "string" && parsed.message.trim() ? parsed.message : DEFAULT_MAINTENANCE_STATE.message,
    estimatedEnd: typeof parsed.estimatedEnd === "string" && parsed.estimatedEnd.trim() ? parsed.estimatedEnd : DEFAULT_MAINTENANCE_STATE.estimatedEnd,
    updatedAt: parsed.updatedAt,
  };
}

/**
 * Get static fallback state when offline or disconnected
 */
export function getMaintenanceFallback(): MaintenanceSettings {
  return { ...DEFAULT_MAINTENANCE_STATE };
}

/**
 * Get maintenance mode status from local storage and/or cookie
 */
export function getClientMaintenanceMode(): MaintenanceSettings {
  if (typeof window === "undefined") {
    return getMaintenanceFallback();
  }
  try {
    const local = window.localStorage.getItem("himasi_maintenance_mode");
    if (local) {
      return parseMaintenancePayload(local);
    }
  } catch {
    // Ignore storage read errors
  }
  return getMaintenanceFallback();
}

/**
 * Save maintenance mode status to local storage and document cookie
 */
export function saveClientMaintenanceMode(
  enabled: boolean,
  message?: string,
  estimatedEnd?: string
): MaintenanceSettings {
  const payload: MaintenanceSettings = {
    enabled,
    message: message || DEFAULT_MAINTENANCE_STATE.message,
    estimatedEnd: estimatedEnd || DEFAULT_MAINTENANCE_STATE.estimatedEnd,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("himasi_maintenance_mode", JSON.stringify(payload));
      // Also set document cookie for 30 days
      document.cookie = `himasi_maintenance_mode=${enabled ? "true" : "false"}; path=/; max-age=2592000; SameSite=Lax`;
    } catch (err) {
      console.error("Failed to persist client maintenance mode:", err);
    }
  }

  return payload;
}

/**
 * Status pemeliharaan dari database (system_settings). Database adalah sumber kebenaran: baris tidak ada berarti
 * pemeliharaan mati. Simpanan browser hanya dipakai bila database tidak terjangkau.
 */
export async function getMaintenanceMode(): Promise<MaintenanceSettings> {
  const fallback = getClientMaintenanceMode();
  try {
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "maintenance_mode")
      .maybeSingle();

    if (!error) {
      const parsed = parseMaintenancePayload(data?.value);
      if (typeof window !== "undefined") {
        saveClientMaintenanceMode(parsed.enabled, parsed.message, parsed.estimatedEnd);
      }
      return parsed;
    }
    console.warn("Gagal membaca pengaturan pemeliharaan, memakai simpanan browser:", error.message);
  } catch (err) {
    console.warn("Could not load maintenance settings from Supabase, using fallback:", err);
  }

  return fallback;
}

/**
 * Menyimpan status pemeliharaan ke database. Galat dilempar (tabel tidak ada, bukan Super Admin); simpanan
 * browser diperbarui hanya setelah database menerima.
 */
export async function setMaintenanceMode(
  enabled: boolean,
  message?: string,
  estimatedEnd?: string
): Promise<MaintenanceSettings> {
  const payload: MaintenanceSettings = {
    enabled,
    message: message || DEFAULT_MAINTENANCE_STATE.message,
    estimatedEnd: estimatedEnd || DEFAULT_MAINTENANCE_STATE.estimatedEnd,
    updatedAt: new Date().toISOString(),
  };

  const { error } = await supabase.from("system_settings").upsert(
    { key: "maintenance_mode", value: payload, updated_at: payload.updatedAt },
    { onConflict: "key" }
  );
  if (error) throw new Error(error.message);

  saveClientMaintenanceMode(payload.enabled, payload.message, payload.estimatedEnd);
  return payload;
}

/** Status pemeliharaan untuk pengunjung ini. Hanya Super Admin (pemegang tab Pengguna) yang tidak tertahan. */
export async function getMaintenanceGate(): Promise<MaintenanceSettings & { blocked: boolean }> {
  const settings = await getMaintenanceMode();
  if (!settings.enabled) return { ...settings, blocked: false };
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return { ...settings, blocked: true };
    const { data: isSuperAdmin } = await supabase.rpc("can_access_tab", { tab: "users" });
    return { ...settings, blocked: isSuperAdmin !== true };
  } catch {
    return { ...settings, blocked: true };
  }
}

/**
 * Memanggil onChange saat status pemeliharaan berubah, dan saat tab dibuka lagi (HP memutus koneksi realtime
 * ketika layar terkunci). Mengembalikan fungsi untuk berhenti.
 */
export function watchMaintenance(onChange: () => void): () => void {
  const onVisible = () => {
    if (document.visibilityState === "visible") onChange();
  };
  document.addEventListener("visibilitychange", onVisible);

  let channel: ReturnType<typeof supabase.channel> | null = null;
  try {
    channel = supabase
      .channel("system_settings_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "system_settings", filter: "key=eq.maintenance_mode" },
        () => onChange()
      )
      .subscribe();
  } catch (err) {
    console.warn("Pemantauan status pemeliharaan gagal:", err);
  }

  return () => {
    document.removeEventListener("visibilitychange", onVisible);
    if (channel) void supabase.removeChannel(channel);
  };
}
