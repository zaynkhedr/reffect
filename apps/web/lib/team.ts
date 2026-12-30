import data from '@/content/team.json';

/** Text per language; English is required and stands in for any language that is missing. */
type Localized = { en: string } & Partial<Record<string, string>>;

export interface Member {
  id: string;
  name: string;
  handle: string;
  /** A path under public/, served and resized by the host's CDN. */
  photo: string;
  links: string[];
  role: Localized;
  bio: Localized;
}

/** The people behind Reffect. To add someone, add an entry to content/team.json and their photo to public/team. */
export const TEAM: Member[] = data;

export const localized = (text: Localized, locale: string) => text[locale] ?? text.en;
