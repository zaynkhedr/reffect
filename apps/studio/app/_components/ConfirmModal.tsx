'use client';

import { T } from '../_lib/strings';
import { Modal } from './Modal';
import { dangerBtn, pillPrimary, pillSecondary } from '@diamotion/design/styles';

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
          className={danger ? dangerBtn : `${pillPrimary} !h-10`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
