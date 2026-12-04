import type { ReactNode } from "react";

export interface DataCardMeta {
  label: string;
  value: ReactNode;
}

export interface DataCardProps {
  title: ReactNode;
  media?: ReactNode; // thumbnail/ikon kiri
  badges?: ReactNode; // status, kategori
  meta?: DataCardMeta[]; // semua kolom tabel yang bukan judul/lencana/aksi
  actions?: ReactNode; // tombol aksi baris
  children?: ReactNode; // isi tambahan (mis. pratinjau pesan)
}

export function DataCard({ title, media, badges, meta, actions, children }: DataCardProps) {
  return (
    <div className="p-3.5 space-y-2">
      <div className="flex items-start gap-3">
        {media && <div className="shrink-0">{media}</div>}
        <div className="min-w-0 flex-1">
          {badges && <div className="flex items-center gap-1.5 flex-wrap">{badges}</div>}
          <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 break-words mt-1">{title}</h4>
        </div>
      </div>
      {meta && meta.length > 0 && (
        <dl className="space-y-1 text-[11px] font-mono">
          {meta.map((m) => (
            <div key={m.label} className="flex flex-wrap items-baseline gap-x-2 min-w-0">
              <dt className="text-slate-400 dark:text-slate-500 shrink-0">{m.label}:</dt>
              <dd className="min-w-0 break-words text-slate-600 dark:text-slate-300">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
      {actions && (
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#00296E]/15 dark:border-white/10 [&_button]:min-h-10 [&_a]:min-h-10 [&_button]:inline-flex [&_a]:inline-flex [&_button]:items-center [&_a]:items-center">
          {actions}
        </div>
      )}
    </div>
  );
}

export function DataCardList({ children, empty, isEmpty }: { children: ReactNode; empty?: ReactNode; isEmpty?: boolean }) {
  return (
    <div className="lg:hidden divide-y divide-[#00296E]/10 dark:divide-white/5">
      {isEmpty ? empty : children}
    </div>
  );
}
