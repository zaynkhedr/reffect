'use client';

import type { TextClip } from '@diamotion/engine';
import { actionBtn } from '@diamotion/design/styles';
import { useState } from 'react';
import { selectProject, useStudio } from '../_state/studio';
import { T } from '../_lib/strings';
import { saveTemplate, useSavedTemplates } from '../_lib/text-templates';
import { PromptModal } from './PromptModal';

/**
 * Keeps a text clip's look as a template, and keeps captions that follow a template alike: updating a saved template
 * restyles every clip linked to it, in one undo step.
 */
export function TemplateActions({ clip }: { clip: TextClip }) {
  const project = useStudio(selectProject);
  const run = useStudio((s) => s.run);
  const saved = useSavedTemplates();
  const [naming, setNaming] = useState(false);

  const look = { style: clip.style, place: { x: clip.transform.x, y: clip.transform.y } };
  const linked = clip.caption?.template;
  const own = saved.find((t) => t.id === linked);
  const texts = project.tracks.flatMap((t) => t.clips).filter((c): c is TextClip => c.kind === 'text');

  /** Gives this clip's look to the other clips chosen, and links them all to `template`. */
  const restyle = (chosen: TextClip[], template: string) =>
    run(chosen.map((c) => ({ type: 'updateClip' as const, clipId: c.id, patch: { style: clip.style, transform: look.place, caption: { template } } })));

  return (
    <div className="flex flex-col gap-2">
      {own && (
        <button type="button" className={actionBtn} onClick={() => { saveTemplate({ ...own, ...look }); restyle(texts.filter((c) => c.caption?.template === own.id), own.id); }}>
          {T.tplUpdate}
        </button>
      )}
      {clip.caption && (
        <button type="button" className={actionBtn} onClick={() => restyle(texts.filter((c) => c.caption), clip.caption!.template)}>
          {T.tplApplyAll}
        </button>
      )}
      <button type="button" className={actionBtn} onClick={() => setNaming(true)}>{T.tplSave}</button>
      {naming && (
        <PromptModal
          title={T.tplSave}
          initial={clip.text.slice(0, 24)}
          onClose={() => setNaming(false)}
          onSubmit={(name) => {
            setNaming(false);
            const id = saveTemplate({ name, ...look });
            if (clip.caption) restyle([clip], id);
          }}
        />
      )}
    </div>
  );
}
