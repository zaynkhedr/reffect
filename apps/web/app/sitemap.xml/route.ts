import { routing } from '@/i18n/routing';
import { FOUNDER, SITE_URL } from '@/lib/config';

// A route rather than sitemap.ts: that convention writes a priority of 1.0 as "1".
export const dynamic = 'force-static';

const entry = (url: string, priority: number, extra = '') => `<url>\n<loc>${url}</loc>\n${extra}<priority>${priority.toFixed(1)}</priority>\n</url>\n`;

export function GET() {
  // One entry per page and language, each naming all its translations.
  const pages = ['', '/about', '/changelog', '/support', '/terms', '/privacy'].flatMap((path) => {
    const links = [...routing.locales.map((l) => [l, l]), ['x-default', routing.defaultLocale]]
      .map(([lang, l]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${SITE_URL}/${l}${path}" />\n`)
      .join('');
    const image = path === '/about' && FOUNDER.photo ? `<image:image>\n<image:loc>${SITE_URL}${FOUNDER.photo}</image:loc>\n</image:image>\n` : '';
    return routing.locales.map((l) => entry(`${SITE_URL}/${l}${path}`, path ? 0.3 : 1, links + image));
  });
  // The studio has one address; it picks its language itself.
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.join('')}${entry(`${SITE_URL}/studio`, 0.8)}</urlset>
`;
  return new Response(body, { headers: { 'content-type': 'application/xml' } });
}
