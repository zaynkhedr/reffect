'use client';

import { useState } from 'react';
import { collectDiagnostics } from '../_lib/diagnostics';
import { FEEDBACK_ISSUES_URL, FEEDBACK_URL } from '../_lib/links';
import { T, useLocale } from '../_lib/strings';
import { useStudio } from '../_state/studio';
import { Modal } from './Modal';
import { pillPrimary, pillSecondary } from '@reffect/design/styles';

const ISSUE_BODY_LIMIT = 5000; // a link that is too long is refused by the browser or the site
const MAX = 4000;

type Kind = 'problem' | 'idea' | 'other';
const GITHUB_LABEL: Record<Kind, string | null> = { problem: 'bug', idea: 'enhancement', other: null };

/** A message to the team. Technical details (never the project) can go with it. */
export function FeedbackModal({ onClose }: { onClose(): void }) {
  const locale = useLocale();
  const [kind, setKind] = useState<Kind>('problem');
  const [message, setMessage] = useState('');
  const [withDetails, setWithDetails] = useState(true);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = message.trim().length > 0 && !sending;

  const send = async () => {
    const text = message.trim();
    if (!text || sending) return;
    setSending(true);
    setFailed(false);
    const details = withDetails ? await collectDiagnostics() : null;
    try {
      if (FEEDBACK_URL) {
        const res = await fetch(FEEDBACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, message: text, locale, details }) });
        if (!res.ok) throw new Error(String(res.status));
        useStudio.getState().showToast(T.feedbackThanks);
      } else {
        const body = `${text}${details ? `\n\n<details><summary>Technical details</summary>\n\n\`\`\`json\n${JSON.stringify(details, null, 2)}\n\`\`\`\n</details>` : ''}`.slice(0, ISSUE_BODY_LIMIT);
        const label = GITHUB_LABEL[kind];
        window.open(`${FEEDBACK_ISSUES_URL}?title=${encodeURIComponent(text.split('\n')[0]!.slice(0, 80))}&body=${encodeURIComponent(body)}${label ? `&labels=${label}` : ''}`, '_blank', 'noopener,noreferrer');
      }
      onClose();
    } catch {
      setFailed(true);
      setSending(false);
    }
  };

  const kinds: [Kind, string][] = [['problem', T.feedbackProblem], ['idea', T.feedbackIdea], ['other', T.feedbackOther]];

  return (
    <Modal title={T.feedbackTitle} onClose={onClose} maxWidth="34rem">
      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-sm">{T.feedbackIntro}</p>

        <div role="radiogroup" aria-label={T.feedbackKind} className="bg-canvas flex gap-1 rounded-md p-1">
          {kinds.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={kind === id}
              onClick={() => setKind(id)}
              className={`h-8 flex-1 rounded-[calc(var(--radius-md)-4px)] text-xs font-medium outline-2 outline-transparent transition-colors duration-200 focus-visible:shadow-[0_0_0_1px_rgb(255_255_255/0.35)] ${kind === id ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <textarea
            dir="auto"
            autoFocus
            rows={7}
            maxLength={MAX}
            value={message}
            placeholder={T.feedbackPlaceholder}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void send(); }}
            className="bg-canvas text-fg placeholder:text-fg-subtle focus:bg-raised min-h-40 w-full resize-none rounded-md p-3 pb-7 text-sm outline-none transition-colors duration-200 focus-visible:shadow-[0_0_0_1px_rgb(255_255_255/0.28)]"
          />
          <bdi dir="ltr" className="text-fg-subtle pointer-events-none absolute bottom-2 end-3 text-[11px] tabular-nums">{message.length}/{MAX}</bdi>
        </div>

        <label className="text-fg-muted flex items-start gap-2.5 text-xs">
          <input type="checkbox" checked={withDetails} onChange={(e) => setWithDetails(e.target.checked)} className="accent-cyan mt-0.5 size-4 shrink-0" />
          {T.feedbackInclude}
        </label>

        {!FEEDBACK_URL && <p className="text-fg-subtle text-[11px]">{T.feedbackOpensIssue}</p>}
        {failed && <p role="alert" className="text-crimson text-xs">{T.feedbackFailed}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={pillSecondary}>{T.confirmCancel}</button>
          <button type="button" disabled={!ready} onClick={() => void send()} className={`${pillPrimary} min-w-24`}>{T.feedbackSend}</button>
        </div>
      </div>
    </Modal>
  );
}
