// Which public pages Vercel's CDN may store, and for how long.
//
// A stored page is sent to every visitor, so a page belongs here only if it is
// the same for everyone: no session, no visitor country, no text written by
// users. The home page and the catalogue front pages are left out because they
// are sorted by visitor country. Taxi pages are left out because they copy
// every query parameter into their links.
//
// Imported by next.config.ts, so keep this file free of `@/` imports.

import { defaultLocale, locales } from '../i18n/config';

export const VERCEL_CACHE_HEADER = 'Vercel-CDN-Cache-Control';

/** Added by the proxy to the internal URL so each language is stored separately. */
export const CACHE_LOCALE_PARAM = '__locale';

const DAY = 86_400;
const HOUR = 3_600;

const PREFIXES = locales.filter((locale) => locale !== defaultLocale).join('|');

const RULES: readonly { seconds: number; path: string }[] = [
  // Read from files in the repository, so they change only with a deployment.
  {
    seconds: DAY,
    path: '(?:verkstad|bilhandlare|reservdelar|dack|besiktning|trafikskolor|parkering|privatleasing)/[a-z]{2}(?:/[^/]+)?',
  },
  {
    seconds: DAY,
    path: '(?:faq|privacy|terms|om-oss|pricing|handledare|southern-sweden|western-northern-sweden|locations|blog(?:/[^/]+)?)',
  },
  // Swedish cities list schools from the database, so a change shows within the hour.
  { seconds: HOUR, path: 'locations/[a-z]{2}(?:/[^/]+){0,2}' },
];

function sourcePattern(path: string): string {
  return `(?:(?:${PREFIXES})/)?${path}`;
}

// Case-insensitive because Next matches header sources that way. A path that
// only one side recognised would be stored with a nonce the header lacks.
const COMPILED = RULES.map((rule) => ({
  seconds: rule.seconds,
  pattern: new RegExp(`^/${sourcePattern(rule.path)}/?$`, 'i'),
}));

/** Seconds the CDN may keep this page, or null when it must be rendered fresh. */
export function publicCacheSeconds(pathname: string): number | null {
  return COMPILED.find((rule) => rule.pattern.test(pathname))?.seconds ?? null;
}

/** Same rules in the shape `headers()` in next.config.ts expects. */
export function publicCacheHeaderRules(): {
  source: string;
  headers: { key: string; value: string }[];
}[] {
  return RULES.map((rule) => ({
    source: `/:page(${sourcePattern(rule.path)})`,
    headers: [{ key: VERCEL_CACHE_HEADER, value: `max-age=${rule.seconds}` }],
  }));
}

/** Set at build time by next.config.ts. Empty means do not store anything. */
export function publicCacheKey(): string {
  return process.env.PUBLIC_PAGE_CACHE_KEY ?? '';
}
