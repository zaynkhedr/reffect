/** Where Help leads: the site's support page, outside the studio's /studio base path. */
export const helpUrl = (locale: string) => process.env.NEXT_PUBLIC_HELP_URL ?? `/${locale}/support`;

/**
 * Where feedback goes. With NEXT_PUBLIC_FEEDBACK_URL set, the message is posted there as JSON. Without it, the
 * feedback dialog opens a prefilled new issue at NEXT_PUBLIC_FEEDBACK_ISSUES_URL.
 */
export const FEEDBACK_URL = process.env.NEXT_PUBLIC_FEEDBACK_URL ?? null;
export const FEEDBACK_ISSUES_URL = process.env.NEXT_PUBLIC_FEEDBACK_ISSUES_URL ?? 'https://github.com/zaynovich/diamotion-feedback/issues/new';
