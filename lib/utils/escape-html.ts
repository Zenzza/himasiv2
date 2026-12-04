const GANTI: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Untuk isian pengguna yang disisipkan ke HTML email. */
export function escapeHtml(teks: string): string {
  return String(teks).replace(/[&<>"']/g, (k) => GANTI[k]);
}
