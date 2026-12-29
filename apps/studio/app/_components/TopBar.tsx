'use client';

import { projectDuration } from '@reffect/engine';
import Link from 'next/link';
import { useState } from 'react';
import { T } from '../_lib/strings';
import { selectCanRedo, selectCanUndo, selectProject, useStudio } from '../_state/studio';
import { AccountNav } from './AccountNav';
import { ExportCard } from './ExportCard';
import { SettingsButton } from './SettingsModal';
import { ArrowStartIcon, CheckIcon, DownloadIcon, RedoIcon, UndoIcon } from './Icons';
import { ThemeToggle } from './ThemeToggle';
import { HelpFeedback } from './HelpFeedback';
import { Logo } from './Logo';
import { ProjectName } from './ProjectName';
import { ghostBtn, iconBtn } from './ui';

// Leaves the studio, so it is the one thing here that is a real link.
/** The logo in a box as wide as the side rail beneath it (56px), so the two line up. */
function LogoBox() {
  return <div className="flex h-9 w-14 shrink-0 items-center justify-center"><Logo size={20} /></div>;
}

/** Back to the projects page. The project is saved as it is edited and once more on the way out. */
function BackButton() {
  return (
    <Link href="/" aria-label={T.backToProjects} data-tip={T.backToProjects} className={ghostBtn}>
      <span className="inline-flex rtl:-scale-x-100"><ArrowStartIcon size={16} /></span>
      <span className="hidden md:inline">{T.projectsTitle}</span>
    </Link>
  );
}

/** Everything at the start of the header: logo, back, the project's name, and whether it is saved. */
function StartCluster({ onExport, onImport, exportDisabled }: { onExport?: () => void; onImport?: () => void; exportDisabled?: boolean }) {
  return (
    <>
      <LogoBox />
      <BackButton />
      <div className="hidden min-w-0 sm:block"><ProjectName onExport={onExport} onImport={onImport} exportDisabled={exportDisabled} /></div>
      <SaveStatus />
    </>
  );
}

/** Whether the latest edit has reached storage. */
function SaveStatus() {
  const state = useStudio((s) => s.saveState);
  if (state === 'idle') return null;
  const label = state === 'saving' ? T.saveSaving : state === 'saved' ? T.saveSaved : T.saveError;
  return (
    <span aria-live="polite" className={`hidden items-center gap-1 text-[11px] lg:inline-flex ${state === 'error' ? 'text-crimson' : 'text-fg-subtle'}`}>
      {state === 'saved' && <CheckIcon size={12} />}
      {label}
    </span>
  );
}

export function TopBar({ className = '', onImport, minimal = false }: { className?: string; onImport: () => void; minimal?: boolean }) {
  const { width, height, fps } = useStudio((s) => selectProject(s).settings);
  const duration = useStudio((s) => projectDuration(selectProject(s)));
  const [exporting, setExporting] = useState(false);
  const [openSignal, setOpenSignal] = useState(0);
  const openExport = () => { setExporting(true); setOpenSignal((n) => n + 1); };
  const canUndo = useStudio(selectCanUndo);
  const canRedo = useStudio(selectCanRedo);
  const { undo, redo } = useStudio.getState();

  if (minimal) {
    return (
    <>
      <header className={`flex h-12 shrink-0 items-center gap-2 border-b border-[var(--site-line)] pe-3 ${className}`}>
        <StartCluster onImport={onImport} />
        <span className="ms-auto" />
        <ThemeToggle />
        <SettingsButton />
        <HelpFeedback />
        <AccountNav compact className="hidden lg:inline-flex" />
      </header>
    {exporting && <ExportCard openSignal={openSignal} onClose={() => setExporting(false)} />}
    </>
    );
  }

  return (
    <>
    <header className={`relative flex h-12 shrink-0 items-center gap-2 border-b border-[var(--site-line)] pe-3 ${className}`}>
      <StartCluster onExport={openExport} onImport={onImport} exportDisabled={duration === 0} />
      <bdi dir="ltr" className="bg-bg text-fg-muted pointer-events-none absolute start-1/2 hidden h-7 -translate-x-1/2 items-center rounded-full px-3 text-[11px] tabular-nums lg:flex rtl:translate-x-1/2">{width}×{height} · {fps} fps</bdi>
      <div className="ms-auto flex items-center gap-1">
        <ThemeToggle />
        <SettingsButton />
        <button type="button" aria-label={T.undo} data-tip={`${T.undo} (Ctrl+Z)`} disabled={!canUndo} onClick={undo} className={iconBtn}><span className="inline-flex rtl:-scale-x-100"><UndoIcon /></span></button>
        <button type="button" aria-label={T.redo} data-tip={`${T.redo} (Ctrl+Shift+Z)`} disabled={!canRedo} onClick={redo} className={iconBtn}><span className="inline-flex rtl:-scale-x-100"><RedoIcon /></span></button>
        <button type="button" disabled={duration === 0} onClick={openExport} aria-label={T.exportTitle} data-tip={duration === 0 ? T.exportEmpty : T.exportTitle} className={ghostBtn}>
          <DownloadIcon size={16} />
          <span className="hidden md:inline">{T.export}</span>
        </button>
        <HelpFeedback />
        <AccountNav compact className="ms-1 hidden lg:inline-flex" />
      </div>
    </header>
    {exporting && <ExportCard openSignal={openSignal} onClose={() => setExporting(false)} />}
    </>
  );
}
