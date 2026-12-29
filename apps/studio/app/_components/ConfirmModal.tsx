'use client';

import { T } from '../_lib/strings';
import { Modal } from './Modal';
import { pillSecondary } from '@reffect/design/styles';

/** A question before something that cannot be undone. Cancel has the focus, so Enter never confirms by accident. */
export function ConfirmModal({ title, body, confirmLabel, danger = false, onConfirm, onClose }: { title: string; body: string; confirmLabel: string; danger?: boolean; onConfirm(): void; onClose(): void }) {
  return (
    <Modal title={title} onClose={onClose} maxWidth="22rem" sheet>
      <p className="text-fg-muted text-center text-sm">{body}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className={`${pillSecondary} !h-10`}>{T.confirmCancel}</button>
        <button
          type="button"
          onClick={() => { onConfirm(); onClose(); }}
          className={`inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium outline-2 outline-transparent transition-shadow duration-200 focus-visible:shadow-[0_0_0_2px_var(--color-fg)] ${danger ? 'bg-crimson text-on-crimson hover:opacity-90' : 'bg-white text-black hover:bg-fg-muted'}`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
