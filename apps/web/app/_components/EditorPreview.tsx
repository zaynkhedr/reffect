'use client';

import { FilmIcon, FolderIcon, Logo, MacWindow, MusicIcon, NodesIcon, PauseIcon, PlayIcon, PlusIcon, SparklesIcon, SplitIcon, TextIcon, TrashIcon, UndoIcon, RedoIcon, DownloadIcon } from '@reffect/design/react';
import { appBar, CLIP_TINT, focusRing, iconBtn, panelBar, rail, railButton, sectionLabel, timelineBar, TRACK_FILL } from '@reffect/design/styles';
import { useReducedMotion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

const LOOP = 8000; // one pass of the playhead, in ms

// Clip positions are fractions of the loop.
const EFFECTS = [
  { id: 'zoom', en: 'Zoom in', ar: 'تكبير تدريجي', start: 0.06, end: 0.24 },
  { id: 'rgb', en: 'RGB split', ar: 'انفصال الألوان', start: 0.28, end: 0.48 },
  { id: 'shake', en: 'Shake', ar: 'اهتزاز', start: 0.52, end: 0.7 },
  { id: 'flash', en: 'Flash', ar: 'وميض', start: 0.76, end: 0.9 },
] as const;
const TEXT = { start: 0.14, end: 0.82 };
const WAVE = Array.from({ length: 64 }, (_, i) => 24 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45)) * 72));

const span = (start: number, end: number) => ({ left: `${start * 100}%`, width: `${(end - start) * 100}%` });
const clip = 'absolute inset-y-1 flex items-center overflow-hidden rounded-sm px-2 text-[10px] font-medium whitespace-nowrap';
const lit = 'shadow-[inset_0_0_0_2px_var(--color-fg)]';
const row = 'grid h-10 grid-cols-[4rem_1fr] border-b border-[var(--site-line)] sm:grid-cols-[7rem_1fr]';
const head = 'flex items-center gap-2 border-e border-[var(--site-line)] px-2 text-[11px] font-medium sm:px-3';
const PANELS = [
  { id: 'media', Icon: FolderIcon },
  { id: 'text', Icon: TextIcon },
  { id: 'effects', Icon: SparklesIcon },
] as const;
const item = `hover:bg-raised flex h-10 w-full items-center gap-2 rounded-md px-3 text-start text-xs ${focusRing}`;

/** The studio in miniature, built from the editor's own parts: the playhead runs, the rail switches panels,
 *  and each effect shows on the frame as it passes. */
export function EditorPreview({ title }: { title: string }) {
  const t = useTranslations('home.demo');
  const arabic = useLocale() === 'ar';
  const name = (e: (typeof EFFECTS)[number]) => (arabic ? e.ar : e.en);
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const time = useRef(0.34);
  const scrubbing = useRef(false);
  const playing = useRef(true);
  const [isPlaying, setPlaying] = useState(true);
  const [panel, setPanel] = useState<(typeof PANELS)[number]['id']>('media');
  const [now, setNow] = useState({ effect: 'rgb', text: true, second: 2 });

  const seek = (p: number) => {
    time.current = p;
    root.current?.style.setProperty('--p', `${p * 100}%`);
    const effect = EFFECTS.find((e) => p >= e.start && p < e.end)?.id ?? '';
    const text = p >= TEXT.start && p < TEXT.end;
    const second = Math.floor((p * LOOP) / 1000);
    setNow((prev) => (prev.effect === effect && prev.text === text && prev.second === second ? prev : { effect, text, second }));
  };
  const setPlay = (on: boolean) => {
    playing.current = on;
    setPlaying(on);
  };
  // Choosing something from a panel shows it, held still.
  const show = (p: number) => {
    setPlay(false);
    seek(p);
  };

  // Stays paused for anyone who asked for less motion, until they press play.
  useEffect(() => {
    if (reduce) setPlay(false);
  }, [reduce]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0;
    let last = 0;
    const tick = (at: number) => {
      if (last && playing.current && !scrubbing.current) seek((time.current + (at - last) / LOOP) % 1);
      last = at;
      frame = requestAnimationFrame(tick);
    };
    // Runs only while on screen.
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (!scrubbing.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    seek(Math.min(0.999, Math.max(0, (e.clientX - box.left) / box.width)));
  };
  const release = () => {
    scrubbing.current = false;
  };

  const is = (id: string) => now.effect === id;
  const clock = (s: number) => `0:0${s}:00`;

  return (
    <div ref={root} role="group" aria-label="Reffect Studio" className="mx-auto flex h-[min(44rem,calc(100svh-10rem))] min-h-[32rem] w-full flex-col select-none" style={{ '--p': '34%' } as React.CSSProperties}>
      <MacWindow title="Reffect Studio" className="h-full">
        <div className={appBar}>
          <span className="flex h-full w-14 shrink-0 items-center justify-center border-e border-[var(--site-line)]">
            <span className={`${railButton} bg-raised`}><Logo size={20} /></span>
          </span>
          <span className="truncate px-1 text-xs">{title}</span>
          <span className="text-fg-subtle hidden text-[11px] sm:inline">{t('saved')}</span>
          <span aria-hidden className="text-fg-muted ms-auto flex items-center gap-1">
            <span className={iconBtn}><UndoIcon /></span>
            <span className={iconBtn}><RedoIcon /></span>
            <span className="flex h-8 items-center gap-1.5 px-2 text-xs"><DownloadIcon />{t('export')}</span>
          </span>
        </div>

        <div className="flex min-h-0 flex-1">
          <div className={`${rail} max-sm:hidden`}>
            {PANELS.map(({ id, Icon }) => (
              <button key={id} type="button" aria-label={t(id)} aria-pressed={panel === id} onClick={() => setPanel(id)} className={`${railButton} ${panel === id ? 'bg-raised text-fg' : 'text-fg-muted hover:bg-raised hover:text-fg'}`}>
                <Icon size={20} />
              </button>
            ))}
            <span aria-hidden className={`${railButton} text-fg-muted mt-auto`}><NodesIcon size={20} /></span>
          </div>

          <div className="hidden w-56 shrink-0 flex-col border-e border-[var(--site-line)] md:flex">
            <div className={panelBar}><span className={sectionLabel}>{t(panel)}</span></div>
            <div className="flex min-h-0 flex-col gap-1 overflow-hidden px-2">
              {panel === 'media' && [['clip.mp4', FilmIcon], ['music.mp3', MusicIcon]].map(([name, Icon]) => {
                const Glyph = Icon as typeof FilmIcon;
                return (
                  <button key={name as string} type="button" onClick={() => show(0)} className={item}>
                    <Glyph size={14} /><bdi dir="ltr">{name as string}</bdi>
                  </button>
                );
              })}
              {panel === 'text' && (
                <button type="button" onClick={() => show(TEXT.start + 0.01)} className={item}>
                  <TextIcon size={14} /><span className="truncate">{title}</span>
                </button>
              )}
              {panel === 'effects' && EFFECTS.map((e) => (
                <button key={e.id} type="button" aria-pressed={is(e.id)} onClick={() => show((e.start + e.end) / 2)} className={`${item} ${is(e.id) ? 'bg-raised' : ''}`}>
                  <SparklesIcon size={14} />{name(e)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className={panelBar}><span className={sectionLabel}>{t('preview')}</span></div>
            <div className="flex min-h-0 flex-1 justify-center px-3">
              <div className="relative aspect-[9/16] h-full max-w-full overflow-hidden rounded-sm bg-black">
                <div className={`absolute inset-0 transition-transform duration-700 ease-standard ${is('zoom') ? 'scale-125' : ''} ${is('shake') ? 'preview-shake' : ''}`}>
                  <div className="absolute inset-0 bg-linear-to-b from-[#26252c] to-[#0d0c10]" />
                  <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMax slice" className={`absolute inset-0 size-full ${is('rgb') ? '[filter:drop-shadow(6px_0_0_var(--color-cyan))_drop-shadow(-6px_0_0_var(--color-crimson))]' : ''}`}>
                    <circle cx="176" cy="56" r="14" fill="#e4e4e7" />
                    <path d="M0 180V132l64-48 56 44 48-32 80 56 40-20 32 16v32Z" fill="#52525b" />
                    <path d="M0 180v-24l88-32 72 40 56-20 104 36Z" fill="#27272a" />
                  </svg>
                  <p dir="auto" className={`absolute inset-x-2 bottom-1/5 text-center text-sm font-semibold text-white sm:text-base ${now.text ? '' : 'invisible'} ${is('rgb') ? '[text-shadow:2px_0_var(--color-cyan),-2px_0_var(--color-crimson)]' : 'drop-shadow-lg'}`}>
                    {title}
                  </p>
                </div>
                {is('flash') && <div className="preview-flash absolute inset-0 bg-white" />}
              </div>
            </div>
            <div dir="ltr" className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center px-3">
              <span className="text-fg-muted font-mono text-[11px] tabular-nums">{clock(now.second)} <span className="text-fg-subtle">/ {clock(LOOP / 1000)}</span></span>
              <button type="button" aria-label={t(isPlaying ? 'pause' : 'play')} onClick={() => setPlay(!isPlaying)} className={`bg-raised text-fg inline-flex size-8 items-center justify-center rounded-full ${focusRing}`}>
                {isPlaying ? <PauseIcon /> : <PlayIcon />}
              </button>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--site-line)]">
          <div className={timelineBar}>
            <span className={sectionLabel}>{t('timeline')}</span>
            <span aria-hidden className="text-fg-muted ms-3 flex gap-0.5">
              <span className={iconBtn}><SplitIcon /></span>
              <span className={iconBtn}><TrashIcon /></span>
              <span className={iconBtn}><PlusIcon /></span>
            </span>
          </div>
          {/* time runs left to right in every language, as in the editor. Drag anywhere to scrub. */}
          <div dir="ltr" className="relative">
            <div className="grid h-6 grid-cols-[4rem_1fr] border-b border-[var(--site-line)] sm:grid-cols-[7rem_1fr]">
              <span className="border-e border-[var(--site-line)]" />
              <span className="text-fg-subtle flex text-[10px] tabular-nums">
                {Array.from({ length: LOOP / 1000 }, (_, i) => <span key={i} className="border-fg/15 flex-1 border-s ps-1 pt-1">{`0:0${i}`}</span>)}
              </span>
            </div>
            <div className={row}>
              <span className={`${head} ${TRACK_FILL.amber}`}><TextIcon size={14} /><span className="max-sm:hidden">{t('text')}</span></span>
              <div className="relative">
                <div className={`${clip} ${CLIP_TINT.amber} ${now.text ? lit : ''}`} style={span(TEXT.start, TEXT.end)}><span className="truncate">{title}</span></div>
              </div>
            </div>
            <div className={row}>
              <span className={`${head} ${TRACK_FILL.green}`}><SparklesIcon size={14} /><span className="max-sm:hidden">{t('effects')}</span></span>
              <div className="relative">
                {EFFECTS.map((e) => (
                  <div key={e.id} className={`${clip} ${CLIP_TINT.green} ${is(e.id) ? lit : ''}`} style={span(e.start, e.end)}>{name(e)}</div>
                ))}
              </div>
            </div>
            <div className={`${row} border-b-0`}>
              <span className={`${head} ${TRACK_FILL.cyan}`}><FilmIcon size={14} /></span>
              <div className="relative">
                <div className={`${clip} inset-x-0 justify-between gap-px bg-black/80`}>
                  {WAVE.map((h, i) => <span key={i} className="w-0.5 rounded-full bg-white/45" style={{ height: `${h * 0.8}%` }} />)}
                </div>
              </div>
            </div>
            {/* the lane area only: the playhead starts where the track buttons end */}
            <div
              className="absolute inset-y-0 right-0 left-16 cursor-col-resize touch-pan-y sm:left-28"
              onPointerDown={(e) => {
                scrubbing.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                scrub(e);
              }}
              onPointerMove={scrub}
              onPointerUp={release}
              onPointerCancel={release}
            >
              <div className="bg-amber pointer-events-none absolute inset-y-0 left-[var(--p)] w-0.5 -translate-x-1/2">
                <span className="bg-amber absolute top-0 left-1/2 size-2.5 -translate-x-1/2 rounded-b-full" />
              </div>
            </div>
          </div>
        </div>
      </MacWindow>
    </div>
  );
}
