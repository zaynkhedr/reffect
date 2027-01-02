import { type Project } from '@diamotion/engine';

/** A web font as bytes, to hand to a worker that has no access to the page's fonts. */
export interface FontData {
  family: string;
  data: ArrayBuffer;
  weight: string;
  style: string;
  unicodeRange: string;
}

const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong']);

/** The family names in a CSS font stack, without quotes and without the generic ones: `"Readex Pro", system-ui` gives `Readex Pro`. */
export function familiesOf(stack: string): string[] {
  return stack
    .split(',')
    .map((f) => f.trim().replace(/^["']|["']$/g, '').trim())
    .filter((f) => f && !GENERIC.has(f.toLowerCase()));
}

/** Every family the text clips of a project ask for. */
export function textFamilies(project: Project): Set<string> {
  const out = new Set<string>();
  for (const t of project.tracks) for (const c of t.clips) if (c.kind === 'text') for (const f of familiesOf(c.style.fontFamily)) out.add(f);
  return out;
}

const fontFaceRules = (rules: CSSRuleList, base: string, into: { rule: CSSFontFaceRule; base: string }[], depth = 0): void => {
  if (depth > 5) return;
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSFontFaceRule) into.push({ rule, base });
    else if (rule instanceof CSSImportRule && rule.styleSheet) {
      try { fontFaceRules(rule.styleSheet.cssRules, rule.styleSheet.href ?? base, into, depth + 1); } catch { /* another site's sheet: not readable */ }
    } else if ('cssRules' in rule) fontFaceRules((rule as CSSGroupingRule).cssRules, base, into, depth + 1);
  }
};

/**
 * The files of the web fonts a project's text uses, read from the page's own @font-face rules, so a worker can draw the
 * same text. Fonts the page does not declare (the system's own, like Arial) need nothing. Throws when a declared font
 * cannot be fetched, so the caller can export on the page instead of with the wrong letters.
 */
export async function collectFontData(project: Project): Promise<FontData[]> {
  const wanted = textFamilies(project);
  if (!wanted.size) return [];
  const found: { rule: CSSFontFaceRule; base: string }[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try { fontFaceRules(sheet.cssRules, sheet.href ?? document.baseURI, found); } catch { /* not readable */ }
  }
  const fetched = new Map<string, Promise<ArrayBuffer>>();
  const out: FontData[] = [];
  for (const { rule, base } of found) {
    const family = rule.style.getPropertyValue('font-family').trim().replace(/^["']|["']$/g, '');
    if (!wanted.has(family)) continue;
    const url = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(rule.style.getPropertyValue('src'))?.[1];
    if (!url) continue;
    const href = new URL(url, base).href;
    if (!fetched.has(href)) fetched.set(href, fetch(href).then((r) => { if (!r.ok) throw new Error(`font ${r.status}`); return r.arrayBuffer(); }));
    out.push({
      family,
      data: await fetched.get(href)!,
      weight: rule.style.getPropertyValue('font-weight').trim() || 'normal',
      style: rule.style.getPropertyValue('font-style').trim() || 'normal',
      unicodeRange: rule.style.getPropertyValue('unicode-range').trim() || 'U+0-10FFFF',
    });
  }
  return out;
}
