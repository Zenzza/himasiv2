// Rules and permission matrix for Role-Based Access Control (RBAC)

const ROLE_PERMISSIONS = {
  super_admin: {
    tabs: [
      "overview",
      "banner",
      "berita",
      "kartu-qr",
      "dokumen",
      "kalender",
      "persuratan",
      "voting",
      "content-planner",
      "aspirasi",
      "apresiasi",
      "absensi",
      "rekap-absensi",
      "database",
      "users",
      "audit-log",
      "shortlink",
      "sertifikat",
    ],
    // Urutan section di Dasbor Ringkasan (Blok Jobdesk)
    overviewSections: ["presensi_kegiatan", "berita_saya", "antrean_review_berita", "konten_saya", "konten_minggu_ini", "surat_tanda_tangan", "aspirasi_terbuka", "apresiasi_baru", "agenda_kalender", "audit_log", "kontrol_sistem"],
    canPublish: true,
    canEditPublished: true,
  },
  bph: {
    tabs: [
      "overview",
      "berita",
      "kartu-qr",
      "dokumen",
      "kalender",
      "persuratan",
      "voting",
      "content-planner",
      "aspirasi",
      "apresiasi",
      "absensi",
      "rekap-absensi",
      "audit-log",
      "shortlink",
      "sertifikat",
    ],
    // Urutan section di Dasbor Ringkasan (Blok Jobdesk)
    overviewSections: ["presensi_kegiatan", "konten_minggu_ini", "surat_tanda_tangan", "aspirasi_terbuka", "antrean_review_berita", "audit_log"],
    canPublish: true,
    canEditPublished: true,
  },
  medkominfo: {
    tabs: [
      "overview",
      "berita",
      "kartu-qr",
      "dokumen",
      "kalender",
      "content-planner",
      "aspirasi",
      "apresiasi",
      "shortlink",
      "sertifikat",
    ],
    // Urutan section di Dasbor Ringkasan (Blok Jobdesk)
    overviewSections: ["antrean_review_berita", "konten_minggu_ini", "aspirasi_terbuka", "apresiasi_baru"],
    canPublish: true,
    canEditPublished: true,
  },
  humas: {
    tabs: [
      "overview",
      "berita",
      "dokumen",
      "kalender",
      "content-planner",
      "aspirasi",
      "apresiasi",
      "shortlink",
    ],
    // Urutan section di Dasbor Ringkasan (Blok Jobdesk)
    overviewSections: ["berita_saya", "konten_saya", "agenda_kalender", "aspirasi_terbuka", "apresiasi_baru"],
    canPublish: false,
    canEditPublished: false,
  },
  biskraf: {
    tabs: [
      "overview",
      "berita",
      "dokumen",
      "kalender",
      "content-planner",
      "aspirasi",
      "apresiasi",
      "shortlink",
    ],
    // Urutan section di Dasbor Ringkasan (Blok Jobdesk)
    overviewSections: ["berita_saya", "konten_saya", "agenda_kalender", "aspirasi_terbuka", "apresiasi_baru"],
    canPublish: false,
    canEditPublished: false,
  },
  // Role awal akun baru: tidak bisa membuka apa pun sampai Super Admin memberi role
  misterius: {
    tabs: [],
    overviewSections: [],
    canPublish: false,
    canEditPublished: false,
  },
};

// Tab tujuan tiap section overview; section hanya boleh dimiliki role yang bisa membuka tab ini
const OVERVIEW_SECTION_TAB = {
  berita_saya: "berita",
  antrean_review_berita: "berita",
  konten_saya: "content-planner",
  konten_minggu_ini: "content-planner",
  agenda_kalender: "kalender",
  apresiasi_baru: "apresiasi",
  aspirasi_terbuka: "aspirasi",
  presensi_kegiatan: "absensi",
  surat_tanda_tangan: "persuratan",
  audit_log: "audit-log",
  kontrol_sistem: "users",
};

// Role kosong atau tak dikenal diperlakukan sebagai misterius (tanpa akses)
function getOverviewSections(role) {
  if (!role || !ROLE_PERMISSIONS[role]) role = "misterius";
  return ROLE_PERMISSIONS[role].overviewSections;
}

function canAccessTab(role, tabKey) {
  if (!role || !ROLE_PERMISSIONS[role]) role = "misterius";
  return ROLE_PERMISSIONS[role].tabs.includes(tabKey);
}

function canPublishContent(role) {
  if (!role || !ROLE_PERMISSIONS[role]) return false;
  return Boolean(ROLE_PERMISSIONS[role].canPublish);
}

function canEditPublishedContent(role) {
  if (!role || !ROLE_PERMISSIONS[role]) return false;
  return Boolean(ROLE_PERMISSIONS[role].canEditPublished);
}

const ROLE_LABELS = {
  super_admin: "Super Admin",
  bph: "BPH (Pimpinan)",
  medkominfo: "Medkominfo",
  humas: "HUMAS",
  biskraf: "BISKRAF",
  misterius: "Misterius",
};

const ROLE_BADGE_STYLES = {
  super_admin: "bg-purple-100 text-purple-800 border-purple-200",
  bph: "bg-emerald-100 text-emerald-800 border-emerald-200",
  medkominfo: "bg-sky-100 text-[#00296E] border-sky-200",
  humas: "bg-amber-100 text-amber-800 border-amber-200",
  biskraf: "bg-orange-100 text-orange-800 border-orange-200",
  misterius: "bg-slate-100 text-slate-700 border-slate-200",
};

module.exports = {
  ROLE_PERMISSIONS,
  OVERVIEW_SECTION_TAB,
  getOverviewSections,
  canAccessTab,
  canPublishContent,
  canEditPublishedContent,
  ROLE_LABELS,
  ROLE_BADGE_STYLES,
};

