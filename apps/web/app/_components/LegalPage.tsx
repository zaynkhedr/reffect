import { useMessages, useTranslations } from 'next-intl';

export function LegalPage({ page }: { page: 'terms' | 'privacy' }) {
  const t = useTranslations('footer');
  const sections = useMessages().legalPages as Record<'terms' | 'privacy', string[][]>;
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-2xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-fg text-3xl font-semibold">{t(page)}</h1>
        <p className="text-fg-muted text-sm">{t('updated')}</p>
      </header>
      {sections[page].map(([title, body]) => (
        <section key={title} className="flex flex-col gap-2">
          <h2 className="text-fg text-lg font-semibold">{title}</h2>
          <p className="text-fg-muted leading-relaxed">{body}</p>
        </section>
      ))}
    </main>
  );
}
