import {
  ROLE_PERMISSIONS,
  OVERVIEW_SECTION_TAB as OVERVIEW_SECTION_TAB_CONST,
  getOverviewSections as getOverviewSectionsRule,
  canAccessTab as canAccessTabRule,
  canPublishContent as canPublishContentRule,
  canEditPublishedContent as canEditPublishedContentRule,
  ROLE_LABELS as ROLE_LABELS_CONST,
  ROLE_BADGE_STYLES as ROLE_BADGE_STYLES_CONST,
} from "./auth-rules";

export type UserRole = "super_admin" | "bph" | "medkominfo" | "humas" | "biskraf" | "misterius";

export type ContentStatus = "draft" | "pending_review" | "published" | "rejected";

export type DashboardTabKey =
  | "overview"
  | "banner"
  | "berita"
  | "kartu-qr"
  | "dokumen"
  | "kalender"
  | "persuratan"
  | "content-planner"
  | "aspirasi"
  | "apresiasi"
  | "absensi"
  | "rekap-absensi"
  | "database"
  | "users"
  | "audit-log"
  | "shortlink"
  | "sertifikat"
  | "kas"
  | "informasi"
  | "oprec"
  | "voting";

export type TabKey = DashboardTabKey;

export type OverviewSectionKey =
  | "berita_saya"
  | "antrean_review_berita"
  | "konten_saya"
  | "konten_minggu_ini"
  | "agenda_kalender"
  | "apresiasi_baru"
  | "aspirasi_terbuka"
  | "presensi_kegiatan"
  | "surat_tanda_tangan"
  | "audit_log"
  | "kontrol_sistem";

export interface UserProfile {
  id: string;
  email: string;
  nama_lengkap: string;
  jabatan: string;
  divisi: string;
  role: UserRole;
  avatar_url?: string;
  /** Kabinet yang dikelola akun ini; kosong = belum ditetapkan. */
  kabinet_id?: string | null;
  created_at: string;
}

export const ROLE_LABELS: Record<UserRole, string> = ROLE_LABELS_CONST;

export const ROLE_BADGE_STYLES: Record<UserRole, string> = ROLE_BADGE_STYLES_CONST;

export function canAccessTab(role: UserRole | string | undefined | null, tabKey: DashboardTabKey | string): boolean {
  return canAccessTabRule(role, tabKey);
}

export const OVERVIEW_SECTION_TAB: Record<OverviewSectionKey, DashboardTabKey> = OVERVIEW_SECTION_TAB_CONST as Record<OverviewSectionKey, DashboardTabKey>;

export function getOverviewSections(role: UserRole | string | undefined | null): OverviewSectionKey[] {
  return getOverviewSectionsRule(role) as OverviewSectionKey[];
}

export function canPublishContent(role: UserRole | string | undefined | null): boolean {
  return canPublishContentRule(role);
}

export function canEditPublishedContent(role: UserRole | string | undefined | null): boolean {
  return canEditPublishedContentRule(role);
}

export { ROLE_PERMISSIONS };

