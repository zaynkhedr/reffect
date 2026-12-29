'use client';

import { projectDuration } from '@reffect/engine';
import Link from 'next/link';
import { useState } from 'react';
import { T } from '../_lib/strings';
import { selectCanRedo, selectCanUndo, selectProject, useStudio } from '../_state/studio';
import { AccountNav } from './AccountNav';
import { ExportCard } from './ExportCard';
import { SettingsButton } from './SettingsModal';
import { CheckIcon, DownloadIcon, RedoIcon, UndoIcon } from '@reffect/design/react';
import { ThemeToggle } from '@reffect/design/react';
import { HelpFeedback } from './HelpFeedback';
import { Logo } from '@reffect/design/react';
import { ProjectName } from './ProjectName';
import { appBar, ghostBtn, iconBtn, railButton } from '@reffect/design/styles';

// Leaves the studio, so it is the one thing here that is a real link.
/** The logo is the way back to the projects, in a cell as wide as the side rail beneath it so the two line up.
 *  The project is saved as it is edited and once more on the way out. */
function HomeLogo() {
  return (
    <div className="flex h-full w-14 shrink-0 items-center justify-center border-e border-[var(--site-line)]">
      <Link href="/" aria-label={T.backToProjects} data-tip={T.backToProjects} data-tip-side="end" className={`${railButton} hover:bg-raised`}>
        <Logo size={20} />
      </Link>
    </div>
  );
}

/** Everything at the start of the header: the logo (back to projects), the project's name, and whether it is saved. */
function StartCluster({ onExport, onImport, exportDisabled }: { onExport?: () => void; onImport?: () => void; exportDisabled?: boolean }) {
  return (
    <>
      <HomeLogo />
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
      <header className={`${appBar} ${className}`}>
        <StartCluster onImport={onImport} />
        <span className="ms-auto" />
        <ThemeToggle aria-label={T.theme} data-tip={T.theme} className={iconBtn} />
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
    <header className={`relative ${appBar} ${className}`}>
      <StartCluster onExport={openExport} onImport={onImport} exportDisabled={duration === 0} />
      <bdi dir="ltr" className="bg-bg text-fg-muted pointer-events-none absolute start-1/2 hidden h-7 -translate-x-1/2 items-center rounded-full px-3 text-[11px] tabular-nums lg:flex rtl:translate-x-1/2">{width}×{height} · {fps} fps</bdi>
      <div className="ms-auto flex items-center gap-1">
        <ThemeToggle aria-label={T.theme} data-tip={T.theme} className={iconBtn} />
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
