"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export interface FilterChipsRowProps {
  ariaLabel: string;
  activeKey: string; // berubah → chip aktif di-scroll ke pandangan
  children: ReactNode; // tombol chip milik modul, masing-masing dengan aria-pressed
  className?: string;
}

export default function FilterChipsRow({ ariaLabel, activeKey, children, className = "" }: FilterChipsRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [kiri, setKiri] = useState(false);
  const [kanan, setKanan] = useState(false);

  const ukur = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setKiri(el.scrollLeft > 1);
    setKanan(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ukur]);

  // Geser dengan mouse: scrollbar disembunyikan di bawah lg dan mouse tidak bisa menggeser seperti jari.
  const seret = useRef<{ x: number; awal: number; geser: boolean } | null>(null);
  const selesai = () => {
    if (ref.current) ref.current.style.scrollSnapType = "";
  };

  const keyAsal = useRef(activeKey);
  useEffect(() => {
    // Lewati render pertama agar halaman tidak melompat saat dimuat.
    if (keyAsal.current === activeKey) return;
    keyAsal.current = activeKey;
    ref.current
      ?.querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [activeKey]);

  return (
    <div className="relative min-w-0">
      <div
        ref={ref}
        role="group"
        aria-label={ariaLabel}
        onScroll={ukur}
        onPointerDown={(e) => {
          seret.current = null;
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          seret.current = { x: e.clientX, awal: e.currentTarget.scrollLeft, geser: false };
        }}
        onPointerMove={(e) => {
          const s = seret.current;
          if (!s || !(e.buttons & 1)) return;
          const jarak = e.clientX - s.x;
          if (!s.geser) {
            if (Math.abs(jarak) < 5) return;
            s.geser = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.style.scrollSnapType = "none";
          }
          e.currentTarget.scrollLeft = s.awal - jarak;
        }}
        onPointerUp={selesai}
        onPointerCancel={selesai}
        onClickCapture={(e) => {
          // detail 0 = klik dari keyboard, jangan ditelan.
          if (seret.current?.geser && e.detail > 0) {
            e.preventDefault();
            e.stopPropagation();
          }
          seret.current = null;
        }}
        className={`flex overflow-x-auto max-lg:snap-x max-lg:[scrollbar-width:none] max-lg:[&::-webkit-scrollbar]:hidden max-lg:[&>button]:snap-start [&>button]:shrink-0 [&>button]:min-h-10 lg:[&>button]:min-h-0 ${className}`}
      >
        {children}
      </div>
      {kiri && (
        <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white to-transparent dark:from-[#001438] lg:hidden" />
      )}
      {kanan && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white to-transparent dark:from-[#001438] lg:hidden" />
      )}
    </div>
  );
}
