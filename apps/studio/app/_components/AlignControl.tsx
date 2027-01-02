'use client';

import { ArrowIcon, CenterIcon } from '@diamotion/design/react';
import type { AlignX, AlignY, Margins } from '@diamotion/engine';
import { actionBtn, valueBox } from '@diamotion/design/styles';
import { useState } from 'react';
import { T } from '../_lib/strings';

const XS: AlignX[] = ['left', 'center', 'right'];
const YS: AlignY[] = ['top', 'middle', 'bottom'];
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
/** Which way each anchor's arrow points, clockwise from up. */
const ANGLE: Record<AlignY, Record<AlignX, number>> = {
  top: { left: -45, center: 0, right: 45 },
  middle: { left: -90, center: 0, right: 90 },
  bottom: { left: -135, center: 180, right: 135 },
};

// Kept while the studio is open, so the next element gets the same margins.
let kept: Margins = { top: 0, right: 0, bottom: 0, left: 0 };

/** Nine anchors and a margin for each side. Changing a margin moves the element again when an anchor was chosen. */
export function AlignControl({ onAlign }: { onAlign(x: AlignX, y: AlignY, margins: Margins): void }) {
  const [margins, setMargins] = useState(kept);
  const [anchor, setAnchor] = useState<[AlignX, AlignY] | null>(null);
  const name = { top: T.sideTop, middle: T.sideCenter, bottom: T.sideBottom, left: T.sideLeft, center: T.sideCenter, right: T.sideRight };

  const apply = (next: Margins) => {
    kept = next;
    setMargins(next);
    if (anchor) onAlign(...anchor, next);
  };
  const field = (label: string, value: number, set: (v: number) => Margins, stacked = false) => (
    <label key={label} className={`text-fg-muted flex min-w-0 gap-1.5 text-xs ${stacked ? 'flex-col' : 'items-center justify-between'}`}>
      <span className="min-w-0 truncate">{label}</span>
      <span dir="ltr" className={`${valueBox} h-8 shrink-0 ${stacked ? 'w-full' : 'w-16'}`}>
        <input type="number" min={0} value={value} onChange={(e) => apply(set(Math.max(0, Number(e.target.value) || 0)))} className="w-full min-w-0 bg-transparent text-end tabular-nums outline-none" />
      </span>
    </label>
  );
  const same = SIDES.every((s) => margins[s] === margins.top);

  return (
    <div className="border-line flex flex-col gap-2 border-t pt-3">
      <div className="text-xs font-medium">{T.alignTitle}</div>
      {/* the grid is a picture of the frame: it does not mirror */}
      <div dir="ltr" className="grid grid-cols-3 gap-1">
        {YS.flatMap((y) => XS.map((x) => {
          const on = anchor?.[0] === x && anchor[1] === y;
          const label = y === 'middle' && x === 'center' ? T.sideCenter : `${name[y]} ${name[x]}`;
          return (
            <button key={`${x}-${y}`} type="button" aria-label={label} data-tip={label} aria-pressed={on} onClick={() => { setAnchor([x, y]); onAlign(x, y, margins); }}
              className={`${actionBtn} aria-pressed:!border-focus aria-pressed:bg-focus/15`}>
              {y === 'middle' && x === 'center' ? <CenterIcon /> : <ArrowIcon angle={ANGLE[y][x]} />}
            </button>
          );
        }))}
      </div>
      <div className="text-fg-muted pt-1 text-xs">{T.alignMargin}</div>
      {field(T.alignAll, same ? margins.top : 0, (v) => ({ top: v, right: v, bottom: v, left: v }))}
      <div className="grid grid-cols-2 gap-2">{SIDES.map((s) => field(name[s], margins[s], (v) => ({ ...margins, [s]: v }), true))}</div>
    </div>
  );
}
