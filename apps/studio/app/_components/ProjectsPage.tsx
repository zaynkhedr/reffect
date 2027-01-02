'use client';

import Link from 'next/link';
import { GridSkeleton } from './Skeleton';
import { SettingsButton } from './SettingsModal';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createBlankProject, daysLeft, deleteProject, duplicateProject, listProjects, purgeExpired, renameProjectRecord, restoreProject, storageEstimate, trashProject, type ProjectRecord } from '../_lib/storage';
import { DEFAULT_PROJECT_NAME, LOCALES, T, useLocale } from '../_lib/strings';
import { AccountNav } from './AccountNav';
import { ConfirmModal } from './ConfirmModal';
import { HelpFeedback } from './HelpFeedback';
import { FilmIcon, MoreIcon, SearchIcon, GridViewIcon, ListViewIcon } from '@diamotion/design/react';
import { Logo } from '@diamotion/design/react';
import { PromptModal } from './PromptModal';
import { ToolTiles } from './ToolTiles';
import { ThemeToggle } from '@diamotion/design/react';
import { createBtn, iconBtn, searchField, segment, segmented, tab as tabStyle, tabs } from '@diamotion/design/styles';
import { column, pillSecondary } from '@diamotion/design/styles';

const bytes = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

function duration(us: number): string {
  const s = Math.round(us / 1e6);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function ago(ts: number, locale: string): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const sec = Math.round((ts - Date.now()) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of steps) if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit);
  return rtf.format(0, 'second');
}

/** The places a project can be. Drafts and Deleted appear only while they hold something. */
const TABS = ['active', 'drafts', 'deleted'] as const;
type Tab = (typeof TABS)[number];
/** A draft has no clips yet. */
const tabOf = (p: ProjectRecord): Tab => (p.deletedAt ? 'deleted' : p.durationUs > 0 ? 'active' : 'drafts');

const VIEW_KEY = 'diamotion.studio.projectsView';

type Dialog = { kind: 'rename' | 'delete' | 'forever'; project: ProjectRecord } | null;

/** Every saved project of this browser: open, rename, duplicate, delete, start a new one. */
export default function ProjectsPage() {
  const router = useRouter();
  const locale = useLocale();
  const [items, setItems] = useState<ProjectRecord[] | null>(null);
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [picked, setTab] = useState<Tab | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'recent' | 'name'>('recent');

  const [view, setView] = useState<'grid' | 'list'>('grid');
  // Remembered in this browser; storage may be blocked.
  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === 'list') setView('list');
    } catch { /* the grid will do */ }
  }, []);
  const show = (next: 'grid' | 'list') => {
    setView(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* lasts for this visit */ }
  };
  const list = view === 'list';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = LOCALES[locale].dir;
  }, [locale]);

  const reload = async () => {
    await purgeExpired().catch(() => undefined);
    setItems(await listProjects().catch(() => []));
    setUsage(await storageEstimate());
  };
  useEffect(() => { void reload(); }, []);

  const posters = useMemo(() => new Map((items ?? []).filter((p) => p.poster).map((p) => [p.id, URL.createObjectURL(p.poster!)])), [items]);
  useEffect(() => () => { for (const url of posters.values()) URL.revokeObjectURL(url); }, [posters]);

  const create = async () => { router.push(`/project/${await createBlankProject()}`); };

  const title = (p: ProjectRecord) => (p.name === DEFAULT_PROJECT_NAME || p.name === '' ? T.untitled : p.name);
  const count = (key: Tab) => (items ?? []).filter((p) => tabOf(p) === key).length;
  // The picked tab while it holds something; otherwise the current projects, or the drafts if there are none.
  const tab: Tab = picked && (picked === 'active' || count(picked) > 0) ? picked : !count('active') && count('drafts') ? 'drafts' : 'active';
  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = (items ?? [])
    .filter((p) => tabOf(p) === tab && title(p).toLocaleLowerCase(locale).includes(needle))
    .sort((x, y) => (sort === 'name' ? title(x).localeCompare(title(y), locale) : y.updatedAt - x.updatedAt));
  const empty = items?.length === 0;

  const tabName = { active: T.tabActive, drafts: T.tabDrafts, deleted: T.tabDeleted };

  // The whole frame is shown, whatever its shape, over a blurred copy of itself instead of black bars.
  const preview = (p: ProjectRecord) => {
    const poster = posters.get(p.id);
    return (
      <div className="bg-panel relative flex aspect-video items-center justify-center overflow-hidden rounded-xl">
        {poster ? (
          <>
            <img src={poster} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl" />
            <img src={poster} alt="" className="relative size-full object-contain" />
          </>
        ) : (
          <span className="text-fg-subtle"><FilmIcon size={32} /></span>
        )}
        <span className="absolute end-2 bottom-2 rounded-sm bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums"><bdi>{p.durationUs > 0 ? duration(p.durationUs) : T.projectsEmpty}</bdi></span>
      </div>
    );
  };

  const createButton = (
    <button type="button" onClick={create} className={createBtn}>
      {T.projectsCreate}
    </button>
  );

  // An app shell: the bars stay put and only the middle scrolls (the document itself never does).
  return (
    <div className="bg-canvas text-fg flex h-dvh flex-col">
      <header className="shrink-0 overflow-hidden border-b border-[var(--site-line)] [scrollbar-gutter:stable]">
        <div className={`${column} flex h-16 items-center gap-2`}>
          <Logo size={24} wordmark product="Studio" />
          <span className="ms-auto" />
          <ThemeToggle aria-label={T.theme} data-tip={T.theme} className={iconBtn} />
          <SettingsButton global />
          <HelpFeedback />
          <AccountNav />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable]">
        <div className={`${column} flex flex-1 flex-col !px-0`}>
          {/* The first screen, sized for an app: all of it while there is nothing else, a band after. */}
          <section className={`bg-panel grain flex shrink-0 border-b border-[var(--site-line)] px-4 sm:px-8 ${empty ? 'flex-1 flex-col items-center justify-center gap-8 py-12 text-center' : 'flex-wrap items-center justify-between gap-6 py-8 sm:py-12'}`}>
            {empty && <ToolTiles />}
            <div className={`flex flex-col gap-2 ${empty ? 'items-center' : ''}`}>
              <h1 className={`headline font-semibold ${empty ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>{empty ? T.projectsEmptyTitle : T.newProject}</h1>
              <p className="text-fg/55 max-w-xl text-sm leading-relaxed text-balance sm:text-base">{empty ? T.projectsEmptyBody : T.newProjectHint}</p>
            </div>
            {createButton}
          </section>

          {!empty && (
            <>
              <div className="bg-canvas sticky top-0 z-10 flex flex-wrap items-center gap-x-4 border-b border-[var(--site-line)] px-4 sm:px-8">
                <div role="group" aria-label={T.projectsTitle} className={`${tabs} my-2`}>
                  {TABS.filter((key) => key === 'active' || count(key) > 0).map((key) => (
                    <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={tabStyle}>
                      {tabName[key]}
                      <bdi className="font-normal tabular-nums">{count(key)}</bdi>
                    </button>
                  ))}
                </div>
                <div role="group" aria-label={`${T.viewGrid} / ${T.viewList}`} className={`${segmented} ms-auto sm:order-last sm:ms-0`}>
                  {([['grid', T.viewGrid, GridViewIcon], ['list', T.viewList, ListViewIcon]] as const).map(([key, label, Icon]) => (
                    <button key={key} type="button" aria-label={label} title={label} aria-pressed={view === key} onClick={() => show(key)} className={`${segment} !px-2`}>
                      <Icon size={16} />
                    </button>
                  ))}
                </div>
                <div className="flex w-full items-center gap-2 py-2 sm:ms-auto sm:w-auto">
                <label className="relative flex min-w-0 flex-1 items-center sm:w-56 sm:flex-none">
                  <span className="text-fg-subtle pointer-events-none absolute start-3"><SearchIcon size={14} /></span>
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={T.projectsSearch} placeholder={T.projectsSearch} className={searchField} />
                </label>
                <div role="group" aria-label={T.projectsSort} className={segmented}>
                  {([['recent', T.projectsSortRecent], ['name', T.projectsSortName]] as const).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)} className={segment}>{label}</button>
                  ))}
                </div>
                </div>
              </div>

              {items === null ? (
                <GridSkeleton label={T.projectsLoading} />
              ) : shown.length === 0 ? (
                <p role="status" className="text-fg-muted px-4 py-16 text-center text-sm">{needle ? T.projectsNoMatch : T.tabEmpty}</p>
              ) : (
                // Separate cards: the picture, then its name and its menu beside it.
                <ul className={list ? 'flex flex-col px-4 sm:px-8' : 'grid grid-cols-1 gap-x-4 gap-y-8 px-4 py-6 sm:grid-cols-2 sm:px-8 lg:grid-cols-3'}>
                  {shown.map((p) => (
                    <li key={p.id} className={`group relative flex min-w-0 ${list ? 'items-center gap-4 border-b border-[var(--site-line)] py-3 last:border-b-0' : 'flex-col gap-3'}`}>
                      <div className={list ? 'w-28 shrink-0 sm:w-44' : ''}>{preview(p)}</div>
                      {p.deletedAt ? (
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                          <div className="flex flex-col gap-1">
                            <bdi dir="auto" className="truncate text-sm font-semibold">{title(p)}</bdi>
                            <span className="text-fg-subtle text-xs">{T.trashDeletes.replace('{when}', new Intl.RelativeTimeFormat(locale).format(daysLeft(p.deletedAt), 'day'))}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={async () => { await restoreProject(p.id); await reload(); }} className={pillSecondary}>{T.trashRestore}</button>
                            <button type="button" onClick={() => setDialog({ kind: 'forever', project: p })} className={`${pillSecondary} !text-crimson`}>{T.trashForever}</button>
                          </div>
                        </div>
                      ) : (
                        <div className={`flex items-start gap-2 ${list ? 'min-w-0 flex-1' : ''}`}>
                          {/* the link's cover makes the whole card open the project */}
                          <Link href={`/project/${p.id}`} className="flex min-w-0 flex-1 flex-col gap-1 outline-2 outline-transparent after:absolute after:-inset-1 after:rounded-xl focus-visible:after:shadow-[0_0_0_2px_var(--color-focus)]">
                            <bdi dir="auto" className="truncate text-sm font-semibold">{title(p)}</bdi>
                            <span className="text-fg-subtle truncate text-xs">{`${T.projectsEdited} ${ago(p.updatedAt, locale)}`}</span>
                          </Link>
                          <CardMenu
                            onRename={() => setDialog({ kind: 'rename', project: p })}
                            onDuplicate={async () => { await duplicateProject(p.id, (n) => `${n} (${T.projectsCopySuffix})`); await reload(); }}
                            onDelete={() => setDialog({ kind: 'delete', project: p })}
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </main>

      {/* The app's status bar: where the work is kept and how much room it takes. */}
      <footer className="text-fg-subtle shrink-0 overflow-hidden border-t border-[var(--site-line)] text-xs [scrollbar-gutter:stable]">
        <div className={`${column} flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 py-2`}>
          {usage && (
            <span className="flex items-center gap-2">
              <span aria-hidden className="bg-raised h-1 w-16 overflow-hidden rounded-full">
                <span className="bg-fg block h-full" style={{ width: `${Math.min(100, Math.max(2, (usage.usage / (usage.quota || 1)) * 100))}%` }} />
              </span>
              {T.projectsStorage.replace('{used}', bytes(usage.usage)).replace('{quota}', bytes(usage.quota))}
            </span>
          )}
          <span className="hidden md:inline">{T.footerLocal}</span>
          {/* plain links: these pages belong to the site, outside the studio's /studio base path */}
          <a href={`/${locale}/terms`} className="hover:text-fg ms-auto">{T.termsLink}</a>
          <a href={`/${locale}/privacy`} className="hover:text-fg">{T.privacyLink}</a>
        </div>
      </footer>

      {dialog?.kind === 'rename' && (
        <PromptModal
          title={T.renamePromptTitle}
          initial={dialog.project.name === DEFAULT_PROJECT_NAME ? '' : dialog.project.name}
          placeholder={T.untitled}
          onSubmit={async (name) => { await renameProjectRecord(dialog.project.id, name || DEFAULT_PROJECT_NAME); await reload(); }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmModal danger title={T.confirmDeleteTitle} body={T.trashBody} confirmLabel={T.confirmDelete} onConfirm={async () => { await trashProject(dialog.project.id); await reload(); }} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === 'forever' && (
        <ConfirmModal danger title={T.trashForeverTitle} body={T.confirmDeleteBody} confirmLabel={T.trashForever} onConfirm={async () => { await deleteProject(dialog.project.id); await reload(); }} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}

/** The ⋯ on a project card. */
function CardMenu({ onRename, onDuplicate, onDelete }: { onRename(): void; onDuplicate(): void; onDelete(): void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  const item = (label: string, run: () => void, danger = false) => (
    <button type="button" role="menuitem" onClick={() => { setOpen(false); run(); }} data-danger={danger || undefined} className="menu-item">{label}</button>
  );
  return (
    <div ref={root} className="relative z-10 shrink-0">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={T.projectMenu} onClick={() => setOpen((o) => !o)} className="text-fg-muted hover:text-fg hover:bg-raised inline-flex size-8 items-center justify-center rounded-sm opacity-0 outline-2 outline-transparent transition-[opacity,box-shadow] duration-200 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 focus-visible:shadow-[0_0_0_2px_var(--color-fg)] aria-expanded:opacity-100">
        <MoreIcon size={16} />
      </button>
      {open && (
        <div role="menu" className="menu-surface absolute end-0 top-full z-20 mt-2 flex w-40 flex-col">
          {item(T.renameProject, onRename)}
          {item(T.projectsDuplicate, onDuplicate)}
          {item(T.deleteProject, onDelete, true)}
        </div>
      )}
    </div>
  );
}
