'use client';

import { actionBtn, outlineCard } from '@diamotion/design/styles';
import { useCallback, useEffect, useState } from 'react';
import { deleteAllData, emptyTrash, removeUnused, resetPreferences, storageEstimate, storageReport, type StorageReport } from '../_lib/storage';
import { T } from '../_lib/strings';
import { ConfirmModal } from './ConfirmModal';

export const bytes = (n: number) => {
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = n > 0 ? Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024))) : 0;
  return `${Math.round((n / 1024 ** i) * 10) / 10} ${units[i]}`;
};

type Action = { title: string; body: string; run(): Promise<void> | void; reload?: boolean };

/**
 * What the studio keeps in this browser, and ways to clear it. Deleting everything and resetting are offered on the
 * projects page only (`global`): an open editor would save its project again.
 */
export function StorageCleanup({ global }: { global: boolean }) {
  const [report, setReport] = useState<StorageReport | null>(null);
  const [usage, setUsage] = useState<number | null>(null);
  const [asking, setAsking] = useState<Action | null>(null);
  const openId = () => /\/project\/([^/?#]+)/.exec(location.pathname)?.[1];

  const refresh = useCallback(async () => {
    setReport(await storageReport(openId()));
    setUsage((await storageEstimate())?.usage ?? null);
  }, []);
  useEffect(() => { void refresh().catch(() => {}); }, [refresh]);

  if (!report) return null;
  const rows = [
    [T.stUsage, usage === null ? '—' : bytes(usage)],
    [T.stMedia, bytes(report.mediaBytes)],
    [T.stTrash, `${report.trash.count} · ${bytes(report.trash.bytes)}`],
    [T.stUnused, `${report.unused.count} · ${bytes(report.unused.bytes)}`],
  ] as const;
  const button = (label: string, disabled: boolean, action: Action, danger = false) => (
    <button type="button" disabled={disabled} onClick={() => setAsking(action)} className={`${actionBtn} disabled:pointer-events-none disabled:opacity-40 ${danger ? '!text-crimson' : ''}`}>{label}</button>
  );

  return (
    <div className="flex flex-col gap-3 py-4">
      <dl className={outlineCard}>
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 text-xs">
            <dt className="text-fg-muted">{label}</dt>
            <dd dir="ltr" className="text-fg tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {button(T.stEmptyTrash, !report.trash.count, { title: T.stEmptyTrash, body: T.stConfirm, run: emptyTrash, reload: global })}
      {button(T.stRemoveUnused, !report.unused.count, { title: T.stRemoveUnused, body: T.stUnusedHint, run: () => removeUnused(openId()) })}
      {global && (
        <>
          {button(T.stReset, false, { title: T.stReset, body: T.stResetBody, run: resetPreferences, reload: true })}
          {button(T.stDeleteAll, false, { title: T.stDeleteAll, body: T.stDeleteAllBody, run: deleteAllData, reload: true }, true)}
        </>
      )}
      {asking && (
        <ConfirmModal
          title={asking.title}
          body={asking.body}
          confirmLabel={asking.title}
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => {
            const { run, reload } = asking;
            setAsking(null);
            void Promise.resolve(run()).then(() => (reload ? location.reload() : refresh()));
          }}
        />
      )}
    </div>
  );
}
