"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "@phosphor-icons/react";

export type DashboardModalSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";

export interface DashboardModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  variant?: "form" | "konfirmasi";
  size?: DashboardModalSize;
  busy?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

// Kelas literal agar Tailwind dapat memindai tiap ukuran.
const LEBAR: Record<DashboardModalSize, string> = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-md",
  lg: "sm:max-w-lg",
  xl: "sm:max-w-xl",
  "2xl": "sm:max-w-2xl",
  "3xl": "sm:max-w-3xl",
  "4xl": "sm:max-w-4xl",
};

const LEBAR_KONFIRMASI: Record<DashboardModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
};

// Modal terbuka paling atas = elemen terakhir; hanya ia yang menanggapi Esc.
const tumpukan: symbol[] = [];
// Kunci scroll body bertingkat: dilepas hanya saat modal terakhir tertutup.
let jumlahKunci = 0;
let overflowAsal = "";

export default function DashboardModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  variant = "form",
  size,
  busy = false,
  footer,
  children,
}: DashboardModalProps) {
  const judulId = useId();
  const konfirmasi = variant === "konfirmasi";
  const lebar = (konfirmasi ? LEBAR_KONFIRMASI : LEBAR)[size ?? (konfirmasi ? "sm" : "lg")];
  const panelRef = useRef<HTMLDivElement>(null);
  const downDiLatar = useRef(false);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    if (!open) return;
    const id = Symbol("dashboard-modal");
    const fokusAsal = document.activeElement as HTMLElement | null;
    tumpukan.push(id);
    if (jumlahKunci++ === 0) {
      overflowAsal = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; // sudah ditangani lapisan di atas (mis. palet perintah)
      if (e.key === "Escape" && tumpukan.at(-1) !== id) return;
      if (e.key === "Escape" && !busyRef.current) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      tumpukan.splice(tumpukan.indexOf(id), 1);
      if (--jumlahKunci === 0) document.body.style.overflow = overflowAsal;
      if (fokusAsal?.isConnected) fokusAsal.focus();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const tutup = () => {
    if (busy) return;
    onClose();
  };

  return createPortal(
    <div
      className={`no-print fixed inset-0 z-[100] flex bg-black/70 backdrop-blur-xs animate-in fade-in duration-200 ${
        konfirmasi ? "items-center justify-center p-4" : "items-stretch justify-center sm:items-center sm:p-4"
      }`}
      onPointerDown={(e) => {
        downDiLatar.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // Seret seleksi teks yang berakhir di latar tidak boleh menutup form.
        if (e.target === e.currentTarget && downDiLatar.current) tutup();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={judulId}
        onClick={(e) => e.stopPropagation()}
        className={`flex flex-col w-full overflow-hidden rounded-none bg-white dark:bg-[#001438] border border-[#00296E]/20 dark:border-white/10 shadow-2xl outline-none animate-in zoom-in-95 duration-200 ${
          konfirmasi
            ? `${lebar} max-h-[calc(100dvh-2rem)]`
            : `h-dvh sm:h-auto sm:max-h-[calc(100dvh-2rem)] ${lebar}`
        }`}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233]">
          <div className="flex min-w-0 items-center gap-2.5">
            {icon}
            <div className="min-w-0">
              <h3 id={judulId} className="text-base font-bold text-[#00296E] dark:text-white uppercase tracking-wider">
                {title}
              </h3>
              {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={tutup}
            disabled={busy}
            aria-label="Tutup"
            className="shrink-0 w-10 h-10 rounded-none flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">{children}</div>

        {footer && (
          <div
            className={`shrink-0 flex flex-wrap items-center justify-end gap-2 px-4 pt-4 sm:px-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233]${
              konfirmasi ? " max-lg:[&_button]:min-h-10" : " max-lg:[&_button]:min-h-10"
            }`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
