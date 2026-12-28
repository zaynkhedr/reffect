// Where the editor lives. Override per environment with NEXT_PUBLIC_STUDIO_URL.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
/** No accounts yet: set NEXT_PUBLIC_ACCOUNTS=on (web and studio) when there are. */
export const ACCOUNTS = process.env.NEXT_PUBLIC_ACCOUNTS === 'on';
/** Shown in the footer and told to search engines. Add your profile addresses to `links`. */
export const FOUNDER = {
  name: 'Zayn Khedr',
  handle: '@zaynkhedr',
  links: [
    'https://www.producthunt.com/@zaynkhedr',
    'https://x.com/ZaynKhedr',
    'https://www.linkedin.com/in/zaynkhedr',
    'https://facebook.com/zaynkhedr',
    'https://www.youtube.com/@zaynkhedr',
    'https://www.crunchbase.com/people/zayn-khedr',
  ],
};
export const STUDIO_URL = process.env.NEXT_PUBLIC_STUDIO_URL ?? '/studio';

/** Publication details printed at the head of the terms and privacy pages. Update them with the text. */
export const LEGAL = { version: '1.0', effective: '2026-12-25', updated: '2026-12-25', publisher: 'Reffect' } as const;
