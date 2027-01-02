'use client';

import { actionBtn, sectionLabel, valueField, panelHead, panelTools } from '@diamotion/design/styles';
import { useRef, useState } from 'react';
import { selectProject, useStudio } from '../_state/studio';
import { formatTime } from '../_lib/render';
import { T } from '../_lib/strings';
import { TEXT_TEMPLATES, useSavedTemplates, type BuiltInId } from '../_lib/text-templates';
import { Select } from './Select';

export const builtInNames = (): Record<BuiltInId, string> => ({ plain: T.tplPlain, title: T.tplTitle, caption: T.tplCaption, highlight: T.tplHighlight, pill: T.tplPill, outline: T.tplOutline });

/** Captions: typed one per line or imported from a subtitle file, then listed in time order. */
export function CaptionsPanel() {
  const project = useStudio(selectProject);
  const add = useStudio((s) => s.addCaptions);
  const clear = useStudio((s) => s.removeCaptions);
  const select = useStudio((s) => s.select);
  const seek = useStudio((s) => s.seek);
  const selection = useStudio((s) => s.selection);
  const toast = useStudio((s) => s.showToast);
  const saved = useSavedTemplates();
  const [input, setInput] = useState('');
  const [template, setTemplate] = useState('caption');
  const file = useRef<HTMLInputElement>(null);
  const names = builtInNames();
  const captions = project.tracks.flatMap((t) => t.clips).flatMap((c) => (c.kind === 'text' && c.caption ? [c] : [])).sort((a, b) => a.start - b.start);
  const chosen = TEXT_TEMPLATES.some((t) => t.id === template) || saved.some((t) => t.id === template) ? template : 'caption';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={panelHead}>
        <h2 className={sectionLabel}>{T.navCaptions}</h2>
      </div>
      <div className={panelTools}>
        <button type="button" className={actionBtn} onClick={() => file.current?.click()}>{T.capImport}</button>
        <button type="button" disabled={!input.trim()} className={`${actionBtn} disabled:pointer-events-none disabled:opacity-40`} onClick={() => { if (add(input, chosen)) setInput(''); else toast(T.capInvalid); }}>
          {T.capCreate}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-2">
        <textarea dir={input ? 'auto' : undefined} rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder={T.capText} aria-label={T.capText} className={`${valueField} shrink-0 resize-y py-2 text-sm`} />
        <p className="text-fg-subtle px-1 text-xs">{T.capHint}</p>
        <input ref={file} type="file" accept=".srt,.vtt,text/vtt" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void f.text().then(setInput); }} />
        <label className="text-fg-muted flex items-center justify-between gap-3 text-xs">
          {T.capTemplate}
          <Select value={chosen} onChange={(e) => setTemplate(e.target.value)} className={`${valueField} h-8 w-36 !px-2`}>
            {TEXT_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{names[t.id]}</option>)}
            {saved.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </label>
        {captions.length > 0 && (
          <>
            <ul className="flex flex-col pt-2">
              {captions.map((c) => (
                <li key={c.id}>
                  <button type="button" aria-pressed={selection.includes(c.id)} onClick={() => { select(c.id); seek(c.start); }} className="hover:bg-raised aria-pressed:bg-focus/15 flex w-full gap-2 rounded-sm px-2 py-1.5 text-start text-xs outline-2 outline-transparent focus-visible:shadow-[0_0_0_2px_var(--color-focus)]">
                    <bdi dir="ltr" className="text-fg-subtle shrink-0 tabular-nums">{formatTime(c.start)}</bdi>
                    <bdi dir="auto" className="text-fg min-w-0 truncate">{c.text}</bdi>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={`${actionBtn} !text-crimson`} onClick={clear}>{T.capClear}</button>
          </>
        )}
      </div>
    </div>
  );
}
