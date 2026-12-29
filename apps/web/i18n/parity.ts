import en from '../messages/en.json';
import ar from '../messages/ar.json';
import de from '../messages/de.json';
import es from '../messages/es.json';
import fr from '../messages/fr.json';
import ja from '../messages/ja.json';
import ko from '../messages/ko.json';
import zh from '../messages/zh.json';
import fa from '../messages/fa.json';
import he from '../messages/he.json';
import ru from '../messages/ru.json';

// Compile-time check: every message file has the same keys as English.
export const _allKeys: (typeof en)[] = [ar, de, es, fr, ja, ko, zh, fa, he, ru];
export const _enHas_ar: typeof ar = en;
export const _enHas_de: typeof de = en;
export const _enHas_es: typeof es = en;
export const _enHas_fr: typeof fr = en;
export const _enHas_ja: typeof ja = en;
export const _enHas_ko: typeof ko = en;
export const _enHas_zh: typeof zh = en;
export const _enHas_fa: typeof fa = en;
export const _enHas_he: typeof he = en;
export const _enHas_ru: typeof ru = en;
