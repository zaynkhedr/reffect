'use client';

import { valueField } from '@diamotion/design/styles';
import { useState } from 'react';
import { T } from '../_lib/strings';
import { Modal } from './Modal';
import { pillPrimary, pillSecondary } from '@diamotion/design/styles';

/** Asks for one line of text. Enter saves. */
export function PromptModal({ title, initial, placeholder, onSubmit, onClose }: { title: string; initial: string; placeholder?: string; onSubmit(value: string): void; onClose(): void }) {
  const [value, setValue] = useState(initial);
  const submit = () => { onSubmit(value.trim()); onClose(); };
  return (
    <Modal title={title} onClose={onClose} maxWidth="22rem" sheet>
      <input
        dir="auto"
        autoFocus
        maxLength={80}
        value={value}
        placeholder={placeholder}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
        className={`${valueField} h-9 w-full text-sm`}
      />
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className={`${pillSecondary} !h-10`}>{T.confirmCancel}</button>
        <button type="button" onClick={submit} className={`${pillPrimary} !h-10`}>{T.save}</button>
      </div>
    </Modal>
  );
}
