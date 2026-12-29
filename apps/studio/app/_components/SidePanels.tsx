'use client';

import { CATEGORY_NAMES, effectTargets, localize, type EffectCategory, type EffectDefinition } from '@reffect/engine';
import { useEffects } from '../_lib/effects';
import { T, useLocale } from '../_lib/strings';
import { useStudio } from '../_state/studio';
import { FilmIcon, FolderIcon, NodesIcon, SparklesIcon, TextIcon } from './Icons';
import { MediaPanel } from './MediaPanel';
import { NodesPanel } from './NodesPanel';
import { sectionCard, sectionLabel, isTouch } from './ui';

export type PanelId = 'media' | 'text' | 'effects' | 'nodes';

const TABS: { id: PanelId; label: () => string; Icon: typeof FolderIcon }[] = [
  { id: 'media', label: () => T.media, Icon: FolderIcon },
  { id: 'text', label: () => T.navText, Icon: TextIcon },
  { id: 'effects', label: () => T.navEffects, Icon: SparklesIcon },
  { id: 'nodes', label: () => T.navNodes, Icon: NodesIcon },
];

/** The side column: two separate cards, an icon rail and whichever panel the rail picked. */
/** Small screens: the panel tabs as a bar along the bottom, within reach of a thumb. */
export function PanelTabs({ panel, onPanel }: { panel: PanelId | null; onPanel(id: PanelId): void }) {
  return (
    <nav data-tabs className="bg-canvas grid shrink-0 auto-cols-fr grid-flow-col border-t border-[var(--site-line)] pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} type="button" aria-pressed={id === panel} onClick={() => onPanel(id)} className={`flex h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-sm text-[10px] ${id === panel ? 'bg-raised text-fg' : 'text-fg-muted'}`}>
          <Icon size={20} />
          <span className="max-w-full truncate px-1">{label()}</span>
        </button>
      ))}
    </nav>
  );
}

export function SidePanel({ panel, onPanel, onImport, compact = false, className = '' }: { panel: PanelId; onPanel(id: PanelId): void; onImport(): void; compact?: boolean; className?: string }) {
  return (
    <aside className={`flex min-h-0 min-w-0 ${className}`}>
      <nav role="tablist" aria-orientation="vertical" className={`${sectionCard} ${compact ? 'hidden!' : ''} w-14 shrink-0 items-center gap-1 border-e border-[var(--site-line)] p-2`}>
        {TABS.map(({ id, label, Icon }) => {
          const on = id === panel;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={label()}
              data-tip={id === 'nodes' ? T.nodesHint : label()}
              onClick={() => onPanel(id)}
              className={`inline-flex size-10 ${id === 'nodes' ? 'mt-auto' : ''} items-center justify-center rounded-sm outline-2 outline-transparent transition-shadow duration-200 ease-standard focus-visible:shadow-[0_0_0_2px_var(--color-fg)] ${on ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg hover:bg-raised'}`}
            >
              <Icon size={20} />
            </button>
          );
        })}
      </nav>
      <div role="tabpanel" className={`${sectionCard} flex-1`}>
        {panel === 'media' && <MediaPanel onImport={onImport} />}
        {panel === 'text' && <TextPanel />}
        {panel === 'effects' && <EffectsPanel onAdded={() => onPanel('nodes')} />}
        {panel === 'nodes' && <NodesPanel />}
      </div>
    </aside>
  );
}

function TextPanel() {
  const addText = useStudio((s) => s.addText);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center ps-3 pe-1.5">
        <h2 className={sectionLabel}>{T.navText}</h2>
      </div>
      <div className="flex flex-col gap-2 px-3 pb-3">
        <button
          type="button"
          onClick={addText}
          className="border-line-strong text-fg-muted hover:text-fg hover:bg-raised flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed text-xs outline-2 outline-transparent transition-shadow duration-200 ease-standard focus-visible:shadow-[0_0_0_2px_var(--color-fg)]"
        >
          <TextIcon size={16} />
          {T.addText}
        </button>
        <p className="text-fg-subtle px-1 text-xs">{T.addTextHint}</p>
      </div>
    </div>
  );
}

/** Every effect that can be used, by category. Double-click (or Enter) puts one on the selected clip and opens its settings. */
function EffectsPanel({ onAdded }: { onAdded(): void }) {
  const registry = useEffects();
  const locale = useLocale();
  const add = useStudio((s) => s.addEffectToSelection);
  const kinds = useStudio((s) => {
    const sel = s.selection.length === 1 ? s.history.present.tracks.flatMap((t) => t.clips).find((c) => c.id === s.selection[0]) : undefined;
    return sel?.kind ?? null;
  });
  const groups = new Map<EffectCategory | 'other', EffectDefinition[]>();
  for (const d of registry.list()) groups.set(d.category ?? 'other', [...(groups.get(d.category ?? 'other') ?? []), d]);
  const groupName = (c: EffectCategory | 'other') => (c === 'other' ? T.effectsOther : localize(CATEGORY_NAMES[c], locale));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center ps-3 pe-1.5">
        <h2 className={sectionLabel}>{T.navEffects}</h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pb-3">
        <p className="text-fg-subtle px-1 text-xs">{T.effectsHint}</p>
        {[...groups].map(([category, defs]) => (
          <section key={category} className="flex flex-col gap-1.5">
            <h3 className="text-fg-subtle px-1 text-[11px] font-medium">{groupName(category)}</h3>
            {defs.map((d) => {
              const targets = effectTargets(d);
              const usable = kinds === null ? targets.includes('adjustment') : kinds === 'effect' ? targets.includes('adjustment') : (kinds === 'video' || kinds === 'text') && targets.includes(kinds);
              const go = () => { if (add(d.id)) onAdded(); };
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => { if (isTouch()) go(); }}
                  onDoubleClick={() => { if (!isTouch()) go(); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') go(); }}
                  data-tip={d.description ? localize(d.description, locale) : undefined}
                  className={`bg-canvas hover:bg-raised flex h-10 w-full items-center gap-2 rounded-md px-3 text-start text-xs outline-2 outline-transparent transition-shadow duration-200 ease-standard focus-visible:shadow-[0_0_0_2px_var(--color-fg)] ${usable ? 'text-fg' : 'text-fg-subtle'}`}
                >
                  <SparklesIcon size={14} />
                  <span className="min-w-0 flex-1 truncate">{localize(d.name, locale)}</span>
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
