"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Link from "next/link";
import { ArrowRight, CaretLeft, CaretRight } from "@phosphor-icons/react";
import ScrollReveal from "@/components/scroll-reveal";
import { type PengurusMember, DAFTAR_PENGURUS_HIMASI } from "@/lib/data/pengurus";
import {
  type SpotlightPosition,
  getDragStep,
  getInitials,
  getMemberPhoto,
  getVisibleOffsets,
  isPlaceholderPhoto,
  resolvePosition,
  wrapIndex,
} from "@/lib/utils/pengurus-spotlight";

interface PengurusSpotlightProps {
  members: PengurusMember[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

const AUTO_MOVE_MS = 5000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
// Backup data is only used to find whose portrait this file is, never to list members
const PORTRAIT_OWNER =
  DAFTAR_PENGURUS_HIMASI.find((member) => member.image === "/DSC01203.jpg")?.nama ?? "";

const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#00296E]";
const CARD_CLASS =
  "spotlight-card absolute top-0 aspect-[3/4] overflow-hidden rounded-[24px] shadow-[0_20px_36px_rgba(0,41,110,0.2)]";
const NAV_CLASS = `w-12 h-12 rounded-full bg-white border border-slate-300 text-[#00296E] shadow-sm flex items-center justify-center cursor-pointer transition-all motion-reduce:transition-none hover:bg-[#00296E] hover:border-[#00296E] hover:text-white active:scale-95 ${FOCUS_RING}`;

const cardPlace = (offset: number) => ({ "--o": offset }) as CSSProperties;

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function subscribeTabVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

const FOCUS_EVENTS = ["focusin", "focusout", "keyup"] as const;

function subscribeFocus(onChange: () => void) {
  FOCUS_EVENTS.forEach((type) => document.addEventListener(type, onChange));
  return () => FOCUS_EVENTS.forEach((type) => document.removeEventListener(type, onChange));
}

function MemberCard({ member, offset }: { member: PengurusMember; offset: number }) {
  const photo = getMemberPhoto(member.image, member.nama, PORTRAIT_OWNER);
  const [readyPhoto, setReadyPhoto] = useState<string | null>(null);
  const ready = photo !== null && readyPhoto === photo;

  return (
    <div
      // Navy behind a ready photo would show as a thin edge around its rounded corners
      className={`${CARD_CLASS} ${ready ? "" : "bg-[#00296E]"}`}
      style={cardPlace(offset)}
      aria-hidden={offset !== 0}
    >
      {!ready && (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center text-white font-bold text-[88px] leading-none tracking-[-0.04em]"
        >
          {getInitials(member.nama)}
        </span>
      )}
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- isPlaceholderPhoto needs the original image size
        <img
          key={photo}
          src={photo}
          alt={offset === 0 ? `Foto ${member.nama}` : ""}
          aria-hidden={!ready}
          width={450}
          height={600}
          draggable={false}
          loading="lazy"
          decoding="async"
          onLoad={({ currentTarget: img }) => {
            if (!isPlaceholderPhoto(img.naturalWidth, img.naturalHeight)) setReadyPhoto(photo);
          }}
          onError={() => setReadyPhoto(null)}
          className={`absolute inset-0 w-full h-full object-cover object-top pointer-events-none ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}

export default function PengurusSpotlight({
  members,
  loading,
  error,
  onRetry,
}: PengurusSpotlightProps) {
  const [state, setState] = useState<SpotlightPosition>({ position: 0, id: null, index: 0 });
  const [announcement, setAnnouncement] = useState("");
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    cardWidth: number;
    fraction: number;
    captured: boolean;
  } | null>(null);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true
  );
  const tabVisible = useSyncExternalStore(
    subscribeTabVisibility,
    () => !document.hidden,
    () => false
  );
  // Read from the page each time, because removing a focused element does not always fire blur.
  // Keep this function inline: a new one each render makes React check again after every update.
  const keyboardFocus = useSyncExternalStore(
    subscribeFocus,
    () => document.querySelector("#pengurus-himasi :focus-visible") !== null,
    () => false
  );

  const total = members.length;
  const position = resolvePosition(state, members.map((member) => member.id));
  const index = wrapIndex(position, total);
  const active = members[index];

  // Keep following the same person when live data is reordered, even before the first move
  if (
    active &&
    (active.id !== state.id || position !== state.position || index !== state.index)
  ) {
    setState({ position, id: active.id, index });
  }

  const move = (step: number, manual: boolean) => {
    if (total < 2) return;
    const nextPosition = position + step;
    const nextIndex = wrapIndex(nextPosition, total);
    const next = members[nextIndex];
    setState({ position: nextPosition, id: next.id, index: nextIndex });
    setAnnouncement(
      manual ? `${next.nama}, ${next.jabatan}, ${nextIndex + 1} dari ${total}` : ""
    );
  };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= 0.5),
      { threshold: 0.5 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const autoMove = useEffectEvent(() => move(1, false));
  const canAutoMove =
    total > 1 && inView && tabVisible && !reducedMotion && !hovered && !keyboardFocus && !dragging;

  useEffect(() => {
    if (!canAutoMove) return;
    const timer = setTimeout(() => autoMove(), AUTO_MOVE_MS);
    return () => clearTimeout(timer);
  }, [canAutoMove, position]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (total < 2 || !e.isPrimary || e.button !== 0) return;
    dragRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      cardWidth:
        e.currentTarget.querySelector<HTMLElement>(".spotlight-card")?.offsetWidth || 315,
      fraction: 0,
      captured: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    // The button can be released outside the stage before the pointer is captured
    if (!drag.captured && (e.buttons & 1) === 0) {
      dragRef.current = null;
      return;
    }

    const dx = e.clientX - drag.x;
    if (!drag.captured) {
      if (Math.abs(dx) <= 6 || Math.abs(dx) <= Math.abs(e.clientY - drag.y)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.captured = true;
      setDragging(true);
    }

    drag.fraction = Math.max(-1.5, Math.min(1.5, dx / (drag.cardWidth * 0.72)));
    e.currentTarget.style.setProperty("--drag", String(drag.fraction));
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>, canMove: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (!drag.captured) return;
    e.currentTarget.style.removeProperty("--drag");
    setDragging(false);
    const step = canMove ? getDragStep(drag.fraction) : 0;
    if (step !== 0) move(step, true);
  };

  const handleStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Leave browser shortcuts alone, such as Alt+Left to go back
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    move(e.key === "ArrowRight" ? 1 : -1, true);
  };

  const handleRetry = () => {
    // Retry removes its button, so keep keyboard users in this section
    titleRef.current?.focus({ preventScroll: true });
    onRetry();
  };

  return (
    <section
      ref={sectionRef}
      id="pengurus-himasi"
      aria-labelledby="pengurus-himasi-title"
      className="relative py-8 sm:py-10 px-4 sm:px-6 lg:px-12 bg-white w-full overflow-hidden scroll-mt-16"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
    >
      <ScrollReveal className="relative max-w-6xl mx-auto">
        <div className="flex items-center sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <h2
            ref={titleRef}
            id="pengurus-himasi-title"
            tabIndex={-1}
            className={`min-w-0 text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00296E] tracking-tight ${FOCUS_RING}`}
          >
            Kabinet REKSABUDAYA
          </h2>
          <Link
            href="/profil"
            className={`group/all shrink-0 min-h-11 inline-flex items-center gap-1.5 text-right text-[13px] sm:text-sm leading-snug font-semibold text-[#00296E] underline-offset-4 hover:underline active:opacity-80 ${FOCUS_RING}`}
          >
            <span className="max-w-28 sm:max-w-none">Lihat Struktur Kabinet Lengkap</span>
            <ArrowRight
              aria-hidden="true"
              className="w-4 h-4 shrink-0 transition-transform motion-reduce:transition-none group-hover/all:translate-x-1"
            />
          </Link>
        </div>

        {active ? (
          <>
            <div
              tabIndex={0}
              role="group"
              aria-roledescription="carousel"
              aria-label="Pengurus Kabinet REKSABUDAYA"
              className={`spotlight-stage relative rounded-[24px] select-none ${FOCUS_RING} ${
                total < 2 ? "" : dragging ? "spotlight-dragging cursor-grabbing" : "cursor-grab"
              }`}
              onKeyDown={handleStageKeyDown}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => endDrag(e, true)}
              onPointerCancel={(e) => endDrag(e, false)}
              // On touch, the pressed card also loses capture when the stage takes over
              onLostPointerCapture={(e) => {
                if (e.target === e.currentTarget) endDrag(e, false);
              }}
            >
              {getVisibleOffsets(total).map((offset) => {
                const place = position + offset;
                const member = members[wrapIndex(place, total)];
                return <MemberCard key={`${place}-${member.id}`} member={member} offset={offset} />;
              })}
            </div>

            <div className="mt-5 sm:mt-6 min-h-[92px] sm:min-h-[84px] text-center">
              <div key={active.id} className="spotlight-name">
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#00296E] tracking-tight leading-tight text-balance wrap-anywhere">
                  {active.nama}
                </p>
                <p className="mt-1.5 text-base text-slate-600 wrap-anywhere">{active.jabatan}</p>
              </div>
            </div>

            {total > 1 && (
              <div className="mt-3 sm:mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => move(-1, true)}
                  className={NAV_CLASS}
                  aria-label="Pengurus sebelumnya"
                >
                  <CaretLeft aria-hidden="true" className="w-5 h-5" weight="bold" />
                </button>
                <span className="min-w-[68px] text-center text-sm font-semibold tabular-nums text-[#00296E]">
                  {index + 1} / {total}
                </span>
                <button
                  type="button"
                  onClick={() => move(1, true)}
                  className={NAV_CLASS}
                  aria-label="Pengurus selanjutnya"
                >
                  <CaretRight aria-hidden="true" className="w-5 h-5" weight="bold" />
                </button>
              </div>
            )}
          </>
        ) : loading ? (
          <>
            <div className="spotlight-stage relative" aria-hidden="true">
              {[-1, 0, 1].map((offset) => (
                <div
                  key={offset}
                  className={`${CARD_CLASS} bg-[#E5F4FD]`}
                  style={cardPlace(offset)}
                />
              ))}
            </div>
            <p role="status" className="mt-6 min-h-[92px] sm:min-h-[84px] text-center text-slate-600">
              Memuat data pengurus...
            </p>
          </>
        ) : error ? (
          <div role="alert" className="py-12 text-center">
            <p className="text-slate-600">Data pengurus belum bisa dimuat.</p>
            <button
              type="button"
              onClick={handleRetry}
              className={`mt-4 min-h-11 px-6 rounded-lg bg-[#00296E] text-white text-sm font-semibold cursor-pointer transition-all motion-reduce:transition-none hover:bg-[#1f4e79] active:scale-95 ${FOCUS_RING}`}
            >
              Muat ulang
            </button>
          </div>
        ) : (
          <p className="py-12 text-center text-slate-600">Data pengurus belum tersedia.</p>
        )}

        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </ScrollReveal>
    </section>
  );
}
