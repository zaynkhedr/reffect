'use client';

import { effectTargets, localize } from '@diamotion/engine';
import { DownloadIcon, FilmIcon, PlayIcon, RedoIcon, SearchIcon, SparklesIcon, SplitIcon, TextIcon, TrashIcon, UndoIcon, UploadIcon } from '@diamotion/design/react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { effectClipLabel, useEffects } from '../_lib/effects';
import { T, useLocale } from '../_lib/strings';
import { selectProject, useStudio } from '../_state/studio';

interface Result { id: string; section: string; kind?: string; label: string; alias?: string; icon: ReactNode; disabled?: boolean; run(): void }

/** Search for anything in the editor: effects, clips on the timeline, media and actions. Ctrl + K (or Meta + K) opens it. */
export function CommandSearch({ onImport, onExport }: { onImport(): void; onExport(): void }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault();
        // another dialog in front keeps the keyboard
        setOpen((was) => was || !document.querySelector('[aria-modal="true"]'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={T.search} className="border-[var(--site-line)] bg-canvas text-fg-subtle hover:text-fg hover:bg-raised ease-standard inline-flex size-8 shrink-0 items-center justify-center gap-2 rounded-md border text-xs outline-2 outline-transparent transition-shadow focus-visible:shadow-[0_0_0_2px_var(--color-focus)] lg:absolute lg:start-1/2 lg:w-72 lg:-translate-x-1/2 lg:justify-start lg:px-3 lg:rtl:translate-x-1/2">
        <SearchIcon size={14} />
        <span className="hidden lg:inline">{T.search}</span>
        <kbd className="ms-auto hidden font-sans text-[10px] lg:inline"><bdi dir="ltr">Ctrl K</bdi></kbd>
      </button>
      {open && <Palette onClose={() => setOpen(false)} onImport={onImport} onExport={onExport} />}
    </>
  );
}

function Palette({ onClose, onImport, onExport }: { onClose(): void; onImport(): void; onExport(): void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const registry = useEffects();
  const project = useStudio(selectProject);
  const selection = useStudio((s) => s.selection);
  const s = useStudio.getState();

  const clips = project.tracks.flatMap((t) => t.clips);
  const selected = selection.length === 1 ? clips.find((c) => c.id === selection[0]) : undefined;
  const kind = selected?.kind ?? null;
  const clipName = (c: (typeof clips)[number]) => (c.kind === 'text' ? c.text : c.kind === 'effect' ? effectClipLabel(c, locale) : project.media[c.mediaId]?.name ?? '');
  const kindName = { video: T.kindVideo, audio: T.kindAudio, text: T.navText, effect: T.navEffects } as Record<string, string>;
  const time = (us: number) => `${Math.floor(us / 60e6)}:${String(Math.floor(us / 1e6) % 60).padStart(2, '0')}`;

  const all: Result[] = [
    ...registry.list().map((d): Result => {
      const targets = effectTargets(d);
      const onSelection = kind === 'effect' ? targets.includes('adjustment') : (kind === 'video' || kind === 'text') && targets.includes(kind);
      // An effect that can be a layer of its own is always available: it lets go of a clip that cannot take it.
      const usable = onSelection || targets.includes('adjustment');
      return { id: `effect:${d.id}`, section: T.navEffects, label: localize(d.name, locale), alias: localize(d.name, 'en'), kind: usable ? undefined : T.searchNeedsClip, icon: <SparklesIcon size={14} />, disabled: !usable, run: () => { if (!onSelection) s.select(null); s.addEffectToSelection(d.id); } };
    }),
    ...clips.map((c): Result => ({ id: `clip:${c.id}`, section: T.timeline, kind: `${kindName[c.kind]} · ${time(c.start)}`, label: clipName(c), icon: c.kind === 'text' ? <TextIcon size={14} /> : c.kind === 'effect' ? <SparklesIcon size={14} /> : <FilmIcon size={14} />, run: () => { s.select(c.id); s.seek(c.start); } })),
    ...Object.values(project.media).map((m): Result => ({ id: `media:${m.id}`, section: T.media, label: m.name, icon: <FilmIcon size={14} />, run: () => s.addMediaToTimeline(m.id) })),
    ...([
      ['text', T.addText, 'add text', <TextIcon key="i" size={14} />, () => s.addText()],
      ['import', T.import, 'import', <UploadIcon key="i" size={14} />, onImport],
      ['export', T.exportTitle, 'export', <DownloadIcon key="i" size={14} />, onExport],
      ['play', T.play, 'play pause', <PlayIcon key="i" size={14} />, () => s.togglePlay()],
      ['split', T.split, 'split cut', <SplitIcon key="i" size={14} />, () => s.splitAtPlayhead()],
      ['delete', T.delete, 'delete remove', <TrashIcon key="i" size={14} />, () => s.deleteSelected()],
      ['undo', T.undo, 'undo', <UndoIcon key="i" size={14} />, () => s.undo()],
      ['redo', T.redo, 'redo', <RedoIcon key="i" size={14} />, () => s.redo()],
    ] as const).map(([id, label, alias, icon, run]): Result => ({ id, section: T.searchActions, label, alias, icon, disabled: (id === 'delete' && selection.length === 0) || (id === 'export' && clips.length === 0), run })),
  ];

  // Every word typed has to be found in the name, its English name, its section or its kind.
  const words = query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  const found = all.filter((r) => {
    const text = `${r.label} ${r.alias ?? ''} ${r.section} ${r.kind ?? ''}`.toLocaleLowerCase(locale);
    return words.every((w) => text.includes(w));
  });
  // In each section, what can be done now comes first.
  const order = [...new Set(found.map((r) => r.section))];
  found.sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section) || Number(!!a.disabled) - Number(!!b.disabled));
  const at = Math.min(index, Math.max(0, found.length - 1));

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [at, query]);

  const run = (r: Result | undefined) => {
    if (!r || r.disabled) return;
    onClose();
    r.run();
  };
  const key = (e: KeyboardEvent) => {
    e.stopPropagation(); // the editor's shortcuts wait while this is open
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex(found.length ? (at + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(found[at]);
    } else if (e.key === 'Tab') e.preventDefault(); // focus stays in the field
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-3 pt-16" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={T.search} className="menu-surface flex max-h-[70dvh] w-full max-w-xl flex-col">
        <label className="flex items-center gap-2 border-b border-[var(--menu-edge)] px-2 pb-1.5">
          <SearchIcon size={16} />
          <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setIndex(0); }} onKeyDown={key} placeholder={T.searchPlaceholder} role="combobox" aria-expanded aria-controls="command-results" aria-activedescendant={found[at] ? `command-${found[at].id}` : undefined} className="placeholder:text-fg-subtle h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </label>
        <div ref={list} id="command-results" role="listbox" className="flex min-h-0 flex-col overflow-y-auto pt-1.5">
          {found.map((r, i) => (
            <div key={r.id}>
              {r.section !== found[i - 1]?.section && <p className="text-fg-subtle px-3 pt-2 pb-1 text-[11px] font-medium">{r.section}</p>}
              <button type="button" tabIndex={-1} role="option" id={`command-${r.id}`} aria-selected={i === at} disabled={r.disabled} onPointerMove={() => setIndex(i)} onClick={() => run(r)} className={`menu-item !justify-start !gap-2 ${i === at && !r.disabled ? 'bg-focus text-canvas' : ''}`}>
                {r.icon}
                <bdi dir="auto" className="min-w-0 flex-1 truncate">{r.label}</bdi>
                <span className="shrink-0 text-[10px] opacity-70">{r.kind ?? r.section}</span>
              </button>
            </div>
          ))}
          {found.length === 0 && <p role="status" className="text-fg-muted px-3 py-8 text-center text-xs">{T.searchNone}</p>}
        </div>
      </div>
    </div>
  );
}
