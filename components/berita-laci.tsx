"use client";

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowRight, CaretLeft, CaretRight, ShareNetwork } from "@phosphor-icons/react";
import ScrollReveal from "@/components/scroll-reveal";
import type { BeritaItem } from "@/lib/types/berita";
import { formatBeritaDate } from "@/lib/utils/slug";
import { getDragStep, wrapIndex } from "@/lib/utils/pengurus-spotlight";
import { HOME_NEWS_LIMIT, getStackDepth } from "@/lib/utils/berita-laci";

interface BeritaLaciProps {
  news: BeritaItem[];
  loading: boolean;
  onShare: (item: BeritaItem) => void;
}

const AUTOPLAY_MS = 5500;
const LEAVE_MS = 450;
const MOVE_PX = 6; // more than this between press and release counts as a swipe, not a tap
const MAX_VISIBLE_DEPTH = 3;

const arrowClass =
  "w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-slate-200/90 hover:border-[#00296E] hover:bg-[#00296E] hover:text-white text-[#00296E] flex items-center justify-center transition-colors active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0094E0]";

function AllNewsLink({ className }: { className: string }) {
  return (
    <Link href="/berita" className={`items-center gap-1.5 text-xs sm:text-sm font-bold text-[#00296E] hover:text-[#0094E0] transition-colors group/all ${className}`}>
      <span>Lihat Semua Berita</span>
      <ArrowRight className="w-4 h-4 group-hover/all:translate-x-1 transition-transform" />
    </Link>
  );
}

/** Category, title, meta, excerpt and actions, shared by the stage panel and the front card of the stack. */
function StoryText({ item, onShare, titleSize, excerpt = true }: { item: BeritaItem; onShare: (item: BeritaItem) => void; titleSize: string; excerpt?: boolean }) {
  return (
    <>
      <p className="text-xs font-semibold text-[#0094E0]">{item.category_label}</p>
      <h3 className={`mt-1.5 font-bold text-[#00296E] leading-snug text-balance line-clamp-2 ${titleSize}`}>
        <Link href={`/berita/${item.slug}`} draggable={false} className="hover:text-[#0094E0] transition-colors">
          {item.title}
        </Link>
      </h3>
      <p className="mt-2 text-xs text-slate-500">
        {formatBeritaDate(item.published_at)}
        {item.read_time && <> · {item.read_time}</>}
      </p>
      {excerpt && <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3 max-w-[60ch]">{item.excerpt}</p>}
      <div className="mt-5 flex items-center gap-2">
        <Link
          href={`/berita/${item.slug}`}
          draggable={false}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#00296E] hover:bg-[#0094E0] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
        >
          Baca berita
          <ArrowRight className="w-4 h-4" weight="bold" />
        </Link>
        <button
          type="button"
          onClick={() => onShare(item)}
          className="w-10 h-10 rounded-full border border-slate-200 hover:border-[#00296E] text-[#00296E] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Bagikan Berita"
          title="Bagikan Tautan Berita"
        >
          <ShareNetwork className="w-4 h-4" weight="bold" />
        </button>
      </div>
    </>
  );
}

export default function BeritaLaci({ news, loading, onShare }: BeritaLaciProps) {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [announce, setAnnounce] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const press = useRef<{ x: number; moved: boolean } | null>(null);
  const swiped = useRef(false);
  const readerRef = useRef<HTMLElement>(null);
  const focusReader = useRef(false);

  const total = news.length;
  const current = total > 0 ? wrapIndex(active, news.length) : 0;
  const story = news[current];
  // A real link to /berita filed last, so the drawer and the stack keep their depth while only a few news are out
  const showArchive = news.length < HOME_NEWS_LIMIT;
  // Indexes of the news after the current one, in reading order, for the stage's "Berikutnya" pile
  const nextUp = Array.from({ length: Math.max(total - 1, 0) }, (_, i) => wrapIndex(current + 1 + i, total)).slice(0, MAX_VISIBLE_DEPTH);

  const move = (step: number, byUser: boolean) => {
    if (total <= 1 || step === 0) return;
    if (step > 0) setLeaving(current); // the front card falls off only when moving forward
    setActive(wrapIndex(current + step, total));
    setAnnounce(byUser);
  };

  const open = (index: number) => {
    if (index === current) return;
    setActive(index);
    setAnnounce(true);
    focusReader.current = true;
  };

  // The opened map turns invisible and leaves the tab order, so focus follows the story to the reader
  useEffect(() => {
    if (!focusReader.current) return;
    focusReader.current = false;
    readerRef.current?.querySelector<HTMLAnchorElement>("h3 a")?.focus({ preventScroll: true });
  }, [current]);

  useEffect(() => {
    if (leaving === null) return;
    const id = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  const advance = useEffectEvent(() => move(1, false));
  useEffect(() => {
    if (total <= 1 || hovered || focused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(advance, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [total, hovered, focused]);

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = press.current;
    press.current = null;
    swiped.current = !!start?.moved;
    if (start?.moved) move(getDragStep((e.clientX - start.x) / e.currentTarget.offsetWidth), true);
  };

  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (!swiped.current) return;
    swiped.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <ScrollReveal className="relative max-w-6xl mx-auto">
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={onBlur}
      >
        <div className="flex items-end justify-between gap-5 mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00296E] tracking-tight">Kabar Terkini HIMASI</h2>
          <div className="flex items-center gap-3 shrink-0">
            <AllNewsLink className="hidden sm:inline-flex mr-2" />
            {!loading && news.length > 1 && (
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => move(-1, true)} className={arrowClass} aria-label="Berita Sebelumnya">
                  <CaretLeft className="w-5 h-5" weight="bold" />
                </button>
                <button type="button" onClick={() => move(1, true)} className={arrowClass} aria-label="Berita Selanjutnya">
                  <CaretRight className="w-5 h-5" weight="bold" />
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="animate-pulse" aria-hidden="true">
            <div className="hidden lg:grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12">
              <div className="space-y-3">
                <div className="aspect-[16/9] rounded-3xl bg-slate-100" />
                <div className="w-28 h-3 rounded-full bg-slate-100" />
                <div className="w-full h-6 rounded bg-slate-100" />
                <div className="w-2/3 h-6 rounded bg-slate-100" />
              </div>
              <div className="flex gap-6 pt-12">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="w-24 h-72 rounded-2xl bg-slate-100 -skew-y-6" />
                ))}
              </div>
            </div>
            <div className="lg:hidden pt-16">
              <div className="aspect-[16/10] rounded-3xl bg-slate-100" />
              <div className="mt-4 w-28 h-3 rounded-full bg-slate-100" />
              <div className="mt-3 w-full h-5 rounded bg-slate-100" />
            </div>
          </div>
        ) : !story ? (
          <div className="py-12 text-center bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-slate-500 text-sm">Belum ada kabar berita terbaru.</p>
          </div>
        ) : (
          <>
            {/* Always polite: flipping aria-live together with the text gets skipped by screen readers */}
            <p className="sr-only" aria-live="polite">
              {announce ? story.title : ""}
            </p>

            {/* Wide screens: a wide photo with the story panel floating over it, the next news piled up beside it */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-[minmax(0,1fr)_260px] xl:grid-cols-[minmax(0,1fr)_300px] gap-10 items-end">
                <article key={story.id} ref={readerRef} className="laci-reader relative pb-16">
                  <Link href={`/berita/${story.slug}`} className="block aspect-[16/8.4] rounded-[30px] overflow-hidden bg-slate-100">
                    <img src={story.image_url} alt={story.title} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  </Link>
                  <div className="absolute left-8 right-20 xl:right-36 bottom-0 bg-white rounded-3xl p-7 shadow-[0_30px_60px_-24px_rgba(0,41,110,0.35)] ring-1 ring-[#00296E]/5">
                    <StoryText item={story} onShare={onShare} titleSize="text-xl xl:text-2xl" excerpt={false} />
                  </div>
                </article>

                <div>
                  <p className="text-xs font-semibold text-slate-500">{nextUp.length > 0 ? "Berikutnya" : "Arsip"}</p>
                  <div className="laci-next relative h-[330px] mt-14">
                    {nextUp.map((i, depth) => {
                      const item = news[i];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => open(i)}
                          tabIndex={depth === 0 ? 0 : -1}
                          aria-hidden={depth > 0 || undefined}
                          aria-label={`Buka berita: ${item.title}`}
                          className="laci-peek text-left bg-white border border-slate-200 rounded-[22px] overflow-hidden shadow-[0_20px_40px_-20px_rgba(0,41,110,0.3)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0094E0]"
                          style={{ "--depth": depth, zIndex: MAX_VISIBLE_DEPTH - depth } as CSSProperties}
                        >
                          <img src={item.image_url} alt="" loading="lazy" decoding="async" className="w-full h-[58%] object-cover" />
                          <span className="block p-4">
                            <span className="block text-[11px] font-semibold text-[#0094E0]">{item.category_label}</span>
                            <span className="mt-1 block text-sm font-bold leading-snug text-[#00296E] line-clamp-3">{item.title}</span>
                          </span>
                        </button>
                      );
                    })}
                    {showArchive && nextUp.length < MAX_VISIBLE_DEPTH && (
                      <Link
                        href="/berita"
                        className="laci-peek laci-archive flex flex-col justify-end p-6 rounded-[22px] bg-[#00296E] text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0094E0]"
                        style={{ "--depth": nextUp.length, zIndex: 0 } as CSSProperties}
                      >
                        <span className="text-xs font-semibold text-[#7FD0F5]">Arsip berita</span>
                        <span className="mt-1 text-xl font-bold leading-snug">Semua kabar HIMASI</span>
                        <ArrowRight className="mt-4 w-5 h-5" weight="bold" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {total > 1 && (
                <div className="mt-8 flex items-center gap-5">
                  <span className="text-[13px] font-bold text-[#00296E] tabular-nums">
                    {String(current + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                  </span>
                  <div className="flex-1 flex gap-2.5">
                    {news.map((item, i) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => open(i)}
                        aria-label={`Buka berita ${i + 1}: ${item.title}`}
                        aria-current={i === current || undefined}
                        className="flex-1 py-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0094E0] rounded"
                      >
                        <span className={`block h-1 rounded-full overflow-hidden ${i < current ? "bg-[#00296E]" : "bg-slate-200"}`}>
                          {i === current && (
                            <span
                              // Autoplay restarts its full interval after a pause, so the bar restarts with it
                              key={`${story.id}-${hovered || focused}`}
                              className="laci-progress block h-full bg-[#0094E0]"
                              style={{ animationDuration: `${AUTOPLAY_MS}ms`, animationPlayState: hovered || focused ? "paused" : "running" }}
                            />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Phones and tablets: the same news stacked into the screen, swipe to deal the next card */}
            <div
              className="laci-stack grid lg:hidden max-w-2xl mx-auto select-none"
              onPointerDown={(e) => {
                press.current = { x: e.clientX, moved: false };
                swiped.current = false; // a swipe released outside fires no click to clear it
              }}
              onPointerMove={(e) => {
                if (!press.current || press.current.moved || Math.abs(e.clientX - press.current.x) <= MOVE_PX) return;
                // Captured only now, so a plain tap still reaches the link under the finger
                press.current.moved = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (press.current = null)}
              onClickCapture={onClickCapture}
            >
              {news.map((item, i) => {
                const depth = getStackDepth(i, current, total);
                const isLeaving = i === leaving && depth !== 0;
                return (
                  <article
                    key={item.id}
                    inert={depth !== 0}
                    className={`laci-card bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-[0_10px_30px_-12px_rgba(0,41,110,0.18)] ${depth > MAX_VISIBLE_DEPTH && !isLeaving ? "is-buried" : ""} ${isLeaving ? "is-leaving" : ""}`}
                    style={{ "--depth": depth, zIndex: isLeaving ? total + 1 : total - depth } as CSSProperties}
                  >
                    <img src={item.image_url} alt={depth === 0 ? item.title : ""} draggable={false} loading="lazy" decoding="async" className="w-full aspect-[16/10] sm:aspect-[16/8] object-cover pointer-events-none" />
                    <div className="p-5 sm:p-6">
                      <StoryText item={item} onShare={onShare} titleSize="text-lg sm:text-xl" />
                    </div>
                  </article>
                );
              })}
              {showArchive && (
                // Only its top edge peeks out; the visible "Lihat Semua Berita" link carries it for keyboards and screen readers
                <Link
                  href="/berita"
                  tabIndex={-1}
                  aria-hidden="true"
                  draggable={false}
                  className={`laci-card laci-archive rounded-3xl bg-[#00296E] text-white px-5 pt-1.5 text-[11px] font-semibold ${total > MAX_VISIBLE_DEPTH ? "is-buried" : ""}`}
                  style={{ "--depth": total, zIndex: 0 } as CSSProperties}
                >
                  Arsip berita · Lihat semua
                </Link>
              )}
            </div>
          </>
        )}

        <div className="mt-8 text-center sm:hidden">
          <AllNewsLink className="inline-flex" />
        </div>
      </div>
    </ScrollReveal>
  );
}
