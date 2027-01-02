'use client';

import { useState } from 'react';
import { helpUrl } from '../_lib/links';
import { T, useLocale } from '../_lib/strings';
import { FeedbackModal } from './FeedbackModal';
import { HelpIcon, MessageIcon } from '@diamotion/design/react';
import { ghostBtn } from '@diamotion/design/styles';

/** Help and Send feedback. Icons alone where the header is tight, with their words on wide screens. */
export function HelpFeedback({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const locale = useLocale();
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <button type="button" aria-haspopup="dialog" aria-label={T.feedbackTitle} data-tip={T.feedbackTitle} onClick={() => setOpen(true)} className={ghostBtn}>
        <MessageIcon size={16} />
        <span className="hidden xl:inline">{T.feedbackTitle}</span>
      </button>
      <a href={helpUrl(locale)} target="_blank" rel="noreferrer" aria-label={T.help} data-tip={T.help} className={ghostBtn}>
        <HelpIcon size={16} />
        <span className="hidden xl:inline">{T.help}</span>
      </a>
      {open && <FeedbackModal onClose={() => setOpen(false)} />}
    </div>
  );
}
