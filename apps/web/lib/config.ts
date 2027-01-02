import { TEAM } from './team';

// Where the editor lives. Override per environment with NEXT_PUBLIC_STUDIO_URL.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
/** The name as each script writes it, told to search engines beside "Diamotion". */
export const BRAND_ALIASES = ['دايموشن', 'دایموشن', 'דיאמושן', 'डायमोशन', 'ダイアモーション', '다이아모션', 'Даймоушен', '戴莫申'];
/** No accounts yet: set NEXT_PUBLIC_ACCOUNTS=on (web and studio) when there are. */
export const ACCOUNTS = process.env.NEXT_PUBLIC_ACCOUNTS === 'on';
/** Shown in the footer and told to search engines: the first person in content/team.json. */
export const FOUNDER = TEAM[0]!;
export const STUDIO_URL = process.env.NEXT_PUBLIC_STUDIO_URL ?? '/studio';

/** Publication details printed at the head of the terms and privacy pages. Update them with the text. */
export const LEGAL = { version: '1.0', effective: '2026-12-25', updated: '2026-12-31', publisher: 'Diamotion' } as const;
