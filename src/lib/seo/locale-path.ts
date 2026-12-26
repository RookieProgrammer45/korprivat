import { defaultLocale, isLocale, type Locale, locales } from '@/i18n/config';

/** Request header set by proxy.ts when rewriting a prefixed locale URL. */
export const LOCALE_HEADER = 'x-locale';

export const localeHreflang: Record<Locale, string> = {
  sv: 'sv-SE',
  en: 'en',
  nb: 'nb-NO',
  da: 'da-DK',
  fi: 'fi-FI',
  de: 'de',
  fr: 'fr',
  nl: 'nl',
  es: 'es',
  it: 'it',
  pl: 'pl',
};

export const localeHtmlLang: Record<Locale, string> = {
  sv: 'sv',
  en: 'en',
  nb: 'nb',
  da: 'da',
  fi: 'fi',
  de: 'de',
  fr: 'fr',
  nl: 'nl',
  es: 'es',
  it: 'it',
  pl: 'pl',
};

export function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  return withSlash.length > 1 && withSlash.endsWith('/') ? withSlash.slice(0, -1) : withSlash;
}

export function parseLocalePrefix(pathname: string): {
  locale: Locale;
  pathname: string;
  hadPrefix: boolean;
} {
  const normalized = normalizePath(pathname);
  const segments = normalized.split('/');
  const maybe = segments[1];
  if (maybe && isLocale(maybe)) {
    const rest = `/${segments.slice(2).join('/')}`.replace(/\/+$/, '');
    return {
      locale: maybe,
      pathname: rest === '' ? '/' : rest,
      hadPrefix: true,
    };
  }
  return { locale: defaultLocale, pathname: normalized, hadPrefix: false };
}

function splitPathSuffix(path: string): { pathname: string; suffix: string } {
  const cut = path.search(/[?#]/);
  if (cut === -1) return { pathname: path, suffix: '' };
  return { pathname: path.slice(0, cut) || '/', suffix: path.slice(cut) };
}

export function localePath(locale: string, path: string): string {
  const { pathname, suffix } = splitPathSuffix(path);
  const { pathname: bare } = parseLocalePrefix(pathname || '/');
  // Link straight to the English city page instead of through a redirect.
  const target = isLocale(locale) && !selectableLocalesFor(bare).includes(locale) ? 'en' : locale;
  const prefixed =
    !isLocale(target) || target === defaultLocale
      ? bare
      : bare === '/'
        ? `/${target}`
        : `/${target}${bare}`;
  return `${prefixed}${suffix}`;
}

export function switchLocalePath(currentPathname: string, nextLocale: string, search = ''): string {
  const { pathname, suffix } = splitPathSuffix(currentPathname);
  const { pathname: bare } = parseLocalePrefix(pathname || '/');
  const extra =
    suffix ||
    (search ? (search.startsWith('?') || search.startsWith('#') ? search : `?${search}`) : '');
  return localePath(nextLocale, `${bare}${extra}`);
}

export type LocaleProxyDecision =
  | { action: 'next' }
  | { action: 'redirect'; pathname: string }
  | { action: 'rewrite'; pathname: string; locale: Locale };

export function localeProxyDecision(pathname: string): LocaleProxyDecision {
  const parsed = parseLocalePrefix(pathname);
  if (!parsed.hadPrefix) return { action: 'next' };
  if (parsed.locale === defaultLocale) {
    return { action: 'redirect', pathname: parsed.pathname };
  }
  return { action: 'rewrite', pathname: parsed.pathname, locale: parsed.locale };
}

export function isSchoolProfilePath(path: string): boolean {
  const { pathname } = parseLocalePrefix(path);
  return pathname.startsWith('/trafikskola/') || pathname.startsWith('/schools/');
}

/** Swedish-only bodies (guides) stay unprefixed in the sitemap. */
export function isSwedishOnlySeoPath(path: string): boolean {
  const { pathname } = parseLocalePrefix(path);
  return pathname.startsWith('/blog/') && pathname !== '/blog';
}

/**
 * A prefixed URL whose body is only published in Swedish.
 * The proxy redirects it to the unprefixed page so Google indexes that URL.
 */
export function swedishOnlyRedirectPath(pathname: string): string | null {
  const parsed = parseLocalePrefix(pathname);
  if (!parsed.hadPrefix || parsed.locale === defaultLocale) return null;
  if (isSchoolProfilePath(parsed.pathname) || isSwedishOnlySeoPath(parsed.pathname)) {
    return parsed.pathname;
  }
  return null;
}

const COUNTRY_LOCALE: Record<string, Locale> = {
  se: 'sv',
  no: 'nb',
  dk: 'da',
  fi: 'fi',
  de: 'de',
  at: 'de',
  ch: 'de',
  fr: 'fr',
  be: 'fr',
  lu: 'fr',
  nl: 'nl',
  es: 'es',
  it: 'it',
  pl: 'pl',
};

/** Country page, or a city, region or place below it. Group 1 is the country. */
const PLACE_PAGE =
  /^\/(?:locations|verkstad|bilhandlare|reservdelar|dack|besiktning|trafikskolor|parkering|privatleasing|taxiutbildning)\/([a-z]{2})(\/[^/]+)?(?:\/|$)/;

/**
 * Languages a page is published in. The sitemap and hreflang both read this, so
 * they cannot advertise different URLs.
 */
export function publishedLocalesFor(path: string): readonly Locale[] {
  const { pathname } = parseLocalePrefix(splitPathSuffix(path).pathname);
  if (isSchoolProfilePath(pathname) || isSwedishOnlySeoPath(pathname)) return [defaultLocale];
  const country = PLACE_PAGE.exec(pathname)?.[1];
  if (!country) return locales;
  // Swedish, English, and the market's own language. All 11 locales per city
  // is hundreds of thousands of near-duplicate URLs for crawlers to fetch.
  const wanted = new Set<Locale>([defaultLocale, 'en', COUNTRY_LOCALE[country] ?? 'en']);
  return locales.filter((locale) => wanted.has(locale));
}

/**
 * Languages a visitor can pick on this page. Only city pages are limited:
 * country pages stay readable in every language, they are just not advertised.
 */
export function selectableLocalesFor(path: string): readonly Locale[] {
  const { pathname } = parseLocalePrefix(splitPathSuffix(path).pathname);
  return PLACE_PAGE.exec(pathname)?.[2] ? publishedLocalesFor(pathname) : locales;
}

/** A city URL in a language it is not published in. The proxy sends it to English. */
export function unpublishedLocaleRedirectPath(pathname: string): string | null {
  const parsed = parseLocalePrefix(pathname);
  if (!parsed.hadPrefix || selectableLocalesFor(parsed.pathname).includes(parsed.locale)) {
    return null;
  }
  return `/en${parsed.pathname}`;
}

export function sitemapPathsFor(path: string): string[] {
  const { pathname: raw, suffix } = splitPathSuffix(path);
  const { pathname } = parseLocalePrefix(raw);
  return publishedLocalesFor(pathname).map((locale) => `${localePath(locale, pathname)}${suffix}`);
}
