import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { emphasize, TextPage, TextSection } from '@/app/_components/TextPage';
import { routing } from '@/i18n/routing';
import { REPO_URL } from '@/lib/config';
import { ctaClass, linkFocus } from '@reffect/design/styles';

const SETUP = `git clone ${REPO_URL}.git
cd reffect
pnpm install
pnpm dev:web      # http://localhost:3000
pnpm dev:studio   # http://localhost:3001/studio`;
const CHECKS = 'pnpm typecheck && pnpm test && pnpm build';

const PACKAGES = [
  ['apps/web', 'web'],
  ['apps/studio', 'studio'],
  ['apps/android', 'android'],
  ['packages/engine', 'engine'],
  ['packages/design', 'design'],
] as const;
const DOCS = ['README.md', 'CONTRIBUTING.md', 'docs/ENGINE.md', 'docs/DESIGN.md', 'docs/BUILD-MAP.md', 'docs/DEPLOYMENT.md'];

/** Commands and paths read left to right in every language. */
const Code = ({ children }: { children: string }) => (
  <pre dir="ltr" className="bg-bg text-fg overflow-x-auto rounded-md border border-[var(--site-line)] p-4 font-mono text-xs leading-relaxed">
    <code>{children}</code>
  </pre>
);
const link = `text-fg underline decoration-[var(--color-line-strong)] underline-offset-4 hover:decoration-current ${linkFocus}`;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/developers`]));
  return { alternates: { canonical: `/${locale}/developers`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/developers` } } };
}

export default function Developers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('developers');

  return (
    <TextPage
      title={t('title')}
      lead={
        <div className="flex flex-col items-start gap-6">
          <p>{emphasize(t('lead'))}</p>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={ctaClass}>{t('repo')}</a>
        </div>
      }
    >
      <TextSection title={t('startTitle')}>
        <p>{t('requirements')}</p>
        <Code>{SETUP}</Code>
      </TextSection>
      <TextSection title={t('layoutTitle')}>
        <ul className="flex flex-col">
          {PACKAGES.map(([path, key]) => (
            <li key={path} className="flex flex-col gap-1 border-b border-[var(--site-line)] py-3 first:pt-0 last:border-b-0 sm:flex-row sm:gap-4">
              <bdi dir="ltr" className="text-fg w-40 shrink-0 font-mono text-sm">{path}</bdi>
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      </TextSection>
      <TextSection title={t('contributeTitle')}>
        <ol className="flex list-decimal flex-col gap-2 ps-5">
          {(['issue', 'branch', 'checks', 'pr'] as const).map((step) => <li key={step}>{t(step)}</li>)}
        </ol>
        <Code>{CHECKS}</Code>
      </TextSection>
      <TextSection title={t('docsTitle')}>
        <ul className="flex flex-col items-start gap-2">
          {DOCS.map((path) => (
            <li key={path}>
              <a href={`${REPO_URL}/blob/main/${path}`} target="_blank" rel="noreferrer" className={`${link} font-mono text-sm`}><bdi dir="ltr">{path}</bdi></a>
            </li>
          ))}
        </ul>
      </TextSection>
      <TextSection title={t('licenseTitle')}>
        <p>{emphasize(t('license'))}</p>
        <p>
          {t('security')}{' '}
          <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer" className={link}><bdi dir="ltr">SECURITY.md</bdi></a>
        </p>
      </TextSection>
    </TextPage>
  );
}
