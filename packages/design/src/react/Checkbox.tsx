import type { InputHTMLAttributes } from 'react';

/** A macOS-style checkbox: a small rounded square that fills with the accent. A real input underneath. */
export function Checkbox({ className = '', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <span className={`relative inline-flex size-4 shrink-0 ${className}`}>
      <input
        type="checkbox"
        {...props}
        className="peer border-line-strong bg-canvas checked:bg-focus checked:border-focus ease-standard size-full appearance-none rounded-[5px] border shadow-[inset_0_1px_2px_rgb(0_0_0/0.12)] outline-2 outline-transparent transition-[background-color,border-color,box-shadow] duration-150 focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-focus)_35%,transparent)] disabled:opacity-50"
      />
      <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-canvas pointer-events-none absolute inset-0 size-full opacity-0 peer-checked:opacity-100">
        <path d="m4 8.4 2.7 2.6L12 5.4" />
      </svg>
    </span>
  );
}
