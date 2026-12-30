'use client';

import { CATEGORY_NAMES, effectTargets, localize, type EffectCategory, type EffectDefinition } from '@reffect/engine';
import { useEffects } from '../_lib/effects';
import { T, useLocale } from '../_lib/strings';
import { useStudio } from '../_state/studio';
import { DEFAULT_TEXT_BOX, type TextStyle } from '@reffect/engine';
import { removeTemplate, TEXT_TEMPLATES, useSavedTemplates } from '../_lib/text-templates';
import { builtInNames, CaptionsPanel } from './CaptionsPanel';
import { FilmIcon, FolderIcon, NodesIcon, SparklesIcon, CaptionsIcon, TextIcon, TrashIcon } from '@reffect/design/react';
import { MediaPanel } from './MediaPanel';
import { NodesPanel } from './NodesPanel';
import { actionBtn, panelBar, rail, railButton, railButtonOff, railButtonOn, sectionCard, sectionLabel, iconBtn } from '@reffect/design/styles';
import { isTouch } from './ui';

export type PanelId = 'media' | 'text' | 'captions' | 'effects' | 'nodes';

const TABS: { id: PanelId; label: () => string; Icon: typeof FolderIcon }[] = [
  { id: 'media', label: () => T.media, Icon: FolderIcon },
  { id: 'text', label: () => T.navText, Icon: TextIcon },
  { id: 'captions', label: () => T.navCaptions, Icon: CaptionsIcon },
  { id: 'effects', label: () => T.navEffects, Icon: SparklesIcon },
  { id: 'nodes', label: () => T.navNodes, Icon: NodesIcon },
];

/** The side column: two separate cards, an icon rail and whichever panel the rail picked. */
/** Small screens: the panel tabs as a bar along the bottom, within reach of a thumb. */
export function PanelTabs({ panel, onPanel }: { panel: PanelId | null; onPanel(id: PanelId): void }) {
  return (
    <nav data-tabs className="bg-canvas grid shrink-0 auto-cols-fr grid-flow-col border-t border-[var(--site-line)] pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} type="button" aria-pressed={id === panel} onClick={() => onPanel(id)} className={`flex h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-sm text-[10px] ${id === panel ? railButtonOn : railButtonOff}`}>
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
      <nav role="tablist" aria-orientation="vertical" className={`${rail} ${compact ? 'hidden!' : ''}`}>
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
              data-tip-side="end"
              onClick={() => onPanel(id)}
              className={`${railButton} ${id === 'nodes' ? 'mt-auto' : ''} ${on ? railButtonOn : railButtonOff}`}
            >
              <Icon size={20} />
            </button>
          );
        })}
      </nav>
      <div role="tabpanel" className={`${sectionCard} flex-1`}>
        {panel === 'media' && <MediaPanel onImport={onImport} />}
        {panel === 'text' && <TextPanel />}
        {panel === 'captions' && <CaptionsPanel />}
        {panel === 'effects' && <EffectsPanel onAdded={() => onPanel('nodes')} />}
        {panel === 'nodes' && <NodesPanel />}
      </div>
    </aside>
  );
}

/** One template: a sample drawn the way it will look. Selecting the card adds it. */
function TemplateCard({ id, style, label, onAdd }: { id: string; style: Partial<TextStyle>; label: string; onAdd(id: string): void }) {
  const box = style.background ? (style.box ?? DEFAULT_TEXT_BOX) : null;
  return (
    <button type="button" onClick={() => onAdd(id)} className="group flex min-w-0 flex-col gap-1.5 rounded-md text-start outline-2 outline-transparent focus-visible:shadow-[0_0_0_2px_var(--color-focus)]">
      {/* the sample sits on a dark frame in both themes, like text over video */}
      <span aria-hidden dir="auto" className="group-hover:border-focus flex aspect-video w-full items-center justify-center overflow-hidden rounded-md border border-[var(--site-line)] bg-[#1a191d]">
        <span
          style={{
            fontSize: id === 'title' || id === 'outline' ? 22 : 15,
            fontWeight: style.weight ?? 700,
            color: style.color ?? '#FFFFFF',
            background: box ? `color-mix(in srgb, ${style.background} ${box.opacity * 100}%, transparent)` : undefined,
            borderRadius: box ? `${box.radius}em` : undefined,
            padding: box ? `${box.padY}em ${box.padX}em` : undefined,
            textShadow: style.shadow === null ? undefined : '1px 1px 4px rgb(0 0 0 / 0.64)',
            WebkitTextStroke: style.stroke ? `3px ${style.stroke.color}` : undefined,
            paintOrder: 'stroke fill',
          }}
        >
          {T.textSample}
        </span>
      </span>
      <span className="text-fg-muted group-hover:text-fg truncate px-0.5 text-xs">{label}</span>
    </button>
  );
}

function TextPanel() {
  const addText = useStudio((s) => s.addText);
  const names = builtInNames();
  const saved = useSavedTemplates();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={panelBar}>
        <h2 className={sectionLabel}>{T.navText}</h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pt-1 pb-3">
        <button
          type="button"
          onClick={() => addText()}
          className={actionBtn}
        >
          <TextIcon size={16} />
          {T.addText}
        </button>
        <p className="text-fg-subtle px-1 text-xs">{T.addTextHint}</p>
        <h3 className={`${sectionLabel} px-1 pt-3`}>{T.textTemplates}</h3>
        <div className="grid grid-cols-2 gap-2">
          {TEXT_TEMPLATES.map((t) => <TemplateCard key={t.id} id={t.id} style={t.style} label={names[t.id]} onAdd={addText} />)}
        </div>
        {saved.length > 0 && (
          <>
            <h3 className={`${sectionLabel} px-1 pt-3`}>{T.tplMine}</h3>
            <div className="grid grid-cols-2 gap-2">
              {saved.map((t) => (
                <div key={t.id} className="relative min-w-0">
                  <TemplateCard id={t.id} style={t.style} label={t.name ?? ''} onAdd={addText} />
                  <button type="button" aria-label={T.tplDelete} data-tip={T.tplDelete} onClick={() => removeTemplate(t.id)} className={`${iconBtn} bg-canvas/85 absolute end-1 top-1 !size-7`}>
                    <TrashIcon size={14} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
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
      <div className={panelBar}>
        <h2 className={sectionLabel}>{T.navEffects}</h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pt-1 pb-3">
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
