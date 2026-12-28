import { useMessages, useTranslations } from 'next-intl';
import { emphasize, TextPage, TextSection } from './TextPage';

export function LegalPage({ page }: { page: 'terms' | 'privacy' }) {
  const t = useTranslations('footer');
  const sections = useMessages().legalPages as Record<'terms' | 'privacy', string[][]>;
  return (
    <TextPage title={t(page)} lead={<p className="text-sm">{t('updated')}</p>}>
      {sections[page].map(([title, body]) => (
        <TextSection key={title} title={title!}>
          <p>{emphasize(body!)}</p>
        </TextSection>
      ))}
    </TextPage>
  );
}
