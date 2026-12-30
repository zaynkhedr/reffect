import type { ReactNode } from 'react';
import { ChevronDownIcon } from './icons';

/**
 * A boxed question or heading that opens to show its content: a 1px hairline around both, and a chevron that turns.
 * It is the browser's own details element, so it works without script and with the keyboard. Give several the same
 * `name` to keep only one open.
 */
export function Disclosure({ summary, name, children }: { summary: ReactNode; name?: string; children: ReactNode }) {
  return (
    <details name={name} className="disclosure">
      <summary>
        <span className="min-w-0">{summary}</span>
        <ChevronDownIcon size={18} className="disclosure-chevron" />
      </summary>
      <div className="disclosure-body">{children}</div>
    </details>
  );
}
