import type { ReactNode } from 'react';

const NAMES = /(Diamotion|Zayn Khedr|MP4)/;

/** Sets product and people's names a step heavier, in any language. */
export function emphasize(text: string): ReactNode {
  return text.split(NAMES).map((part, i) =>
    i % 2 ? <strong key={i} className="text-fg font-semibold"><bdi>{part}</bdi></strong> : part,
  );
}

/** The edge the landing page's cards have. A card is `relative rounded-xl` with this as its first child. */
export const cardEdge = <span aria-hidden className="fade-stroke" />;

/** A text page as a stack of cards: the title, then one card per section. */
export function TextPage({ title, lead, children }: { title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col gap-3 pb-3">
      <header className="relative flex flex-col gap-4 rounded-xl px-4 py-16 sm:px-8 sm:py-24">
        {cardEdge}
        <h1 className="text-fg text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
        <div className="text-fg-muted max-w-2xl leading-relaxed">{lead}</div>
      </header>
      {children}
    </main>
  );
}

/** Heading in the first column, content in the other two. */
export function TextSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="relative grid gap-4 rounded-xl px-4 py-8 sm:px-8 md:grid-cols-3 md:gap-8 md:py-12">
      {cardEdge}
      <h2 className="text-fg text-lg font-semibold">{title}</h2>
      <div className="text-fg-muted flex max-w-2xl min-w-0 flex-col gap-4 leading-relaxed md:col-span-2">{children}</div>
    </section>
  );
}
