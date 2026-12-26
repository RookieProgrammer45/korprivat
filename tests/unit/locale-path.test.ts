import { describe, expect, it } from 'vitest';
import { defaultLocale, locales } from '@/i18n/config';
import { publicAlternates } from '@/lib/seo/alternates';
import {
  isSchoolProfilePath,
  localeHreflang,
  localeHtmlLang,
  localePath,
  localeProxyDecision,
  parseLocalePrefix,
  selectableLocalesFor,
  sitemapPathsFor,
  swedishOnlyRedirectPath,
  switchLocalePath,
  unpublishedLocaleRedirectPath,
} from '@/lib/seo/locale-path';

describe('parseLocalePrefix', () => {
  it('leaves Swedish unprefixed paths unchanged', () => {
    expect(parseLocalePrefix('/locations/se')).toEqual({
      locale: 'sv',
      pathname: '/locations/se',
      hadPrefix: false,
    });
    expect(parseLocalePrefix('/')).toEqual({
      locale: 'sv',
      pathname: '/',
      hadPrefix: false,
    });
  });

  it('strips a non-Swedish locale prefix', () => {
    expect(parseLocalePrefix('/de/locations/se')).toEqual({
      locale: 'de',
      pathname: '/locations/se',
      hadPrefix: true,
    });
    expect(parseLocalePrefix('/en')).toEqual({
      locale: 'en',
      pathname: '/',
      hadPrefix: true,
    });
    expect(parseLocalePrefix('/nb/faq')).toEqual({
      locale: 'nb',
      pathname: '/faq',
      hadPrefix: true,
    });
  });

  it('does not treat country hubs as locale prefixes', () => {
    expect(parseLocalePrefix('/locations/de')).toMatchObject({
      locale: 'sv',
      pathname: '/locations/de',
      hadPrefix: false,
    });
  });
});

describe('localePath and switchLocalePath', () => {
  it('keeps Swedish URLs unprefixed', () => {
    expect(localePath('sv', '/faq')).toBe('/faq');
    expect(localePath('sv', '/')).toBe('/');
  });

  it('prefixes non-Swedish locales', () => {
    expect(localePath('de', '/faq')).toBe('/de/faq');
    expect(localePath('en', '/')).toBe('/en');
    expect(localePath('pl', '/locations/se')).toBe('/pl/locations/se');
    // A city page not published in Polish links straight to English.
    expect(localePath('pl', '/locations/se/stockholm')).toBe('/en/locations/se/stockholm');
    expect(localePath('pl', '/locations/pl/krakow')).toBe('/pl/locations/pl/krakow');
  });

  it('switches locale without stacking prefixes', () => {
    expect(switchLocalePath('/de/faq', 'fr')).toBe('/fr/faq');
    expect(switchLocalePath('/de/faq', 'sv')).toBe('/faq');
    expect(switchLocalePath('/faq', 'en')).toBe('/en/faq');
  });

  it('keeps a licence query on the localized path', () => {
    expect(localePath('sv', '/?category=A')).toBe('/?category=A');
    expect(localePath('en', '/?category=A')).toBe('/en?category=A');
    expect(localePath('en', '/locations/se/goteborg?category=BE')).toBe(
      '/en/locations/se/goteborg?category=BE',
    );
    expect(switchLocalePath('/locations/se/goteborg', 'en', '?category=A')).toBe(
      '/en/locations/se/goteborg?category=A',
    );
    expect(switchLocalePath('/', 'sv', '?category=BE')).toBe('/?category=BE');
  });
});

describe('localeProxyDecision', () => {
  it('rewrites prefixed locales to the unprefixed route', () => {
    expect(localeProxyDecision('/de/locations/se')).toEqual({
      action: 'rewrite',
      pathname: '/locations/se',
      locale: 'de',
    });
  });

  it('redirects /sv/... to the unprefixed Swedish URL', () => {
    expect(localeProxyDecision('/sv/faq')).toEqual({
      action: 'redirect',
      pathname: '/faq',
    });
    expect(localeProxyDecision('/sv')).toEqual({
      action: 'redirect',
      pathname: '/',
    });
  });

  it('sends a translated URL of a Swedish-only page back to the Swedish URL', () => {
    expect(swedishOnlyRedirectPath('/de/trafikskola/agerskov/unik-trafik')).toBe(
      '/trafikskola/agerskov/unik-trafik',
    );
    expect(swedishOnlyRedirectPath('/en/schools/example')).toBe('/schools/example');
    expect(swedishOnlyRedirectPath('/de/blog/korkort-b-stockholm')).toBe(
      '/blog/korkort-b-stockholm',
    );
    expect(swedishOnlyRedirectPath('/en/verkstad/fr/paris')).toBeNull();
    expect(swedishOnlyRedirectPath('/blog/korkort-b-stockholm')).toBeNull();
    expect(swedishOnlyRedirectPath('/en/blog')).toBeNull();
  });

  it('leaves unprefixed Swedish paths alone', () => {
    expect(localeProxyDecision('/locations/se')).toEqual({ action: 'next' });
    expect(localeProxyDecision('/')).toEqual({ action: 'next' });
  });
});

describe('publicAlternates', () => {
  it('gives each language a unique URL and keeps Swedish unprefixed', () => {
    const alts = publicAlternates('/locations', 'de');
    expect(alts.canonical).toBe('/de/locations');
    expect(alts.languages['sv-SE']).toMatch(/\/locations$/);
    expect(alts.languages['sv-SE']).not.toContain('/sv/');
    expect(alts.languages.en).toMatch(/\/en\/locations$/);
    expect(alts.languages['nb-NO']).toMatch(/\/nb\/locations$/);
    expect(alts.languages.de).toMatch(/\/de\/locations$/);
    expect(alts.languages['x-default']).toBe(alts.languages['sv-SE']);
  });

  it('uses the unprefixed path as the Swedish canonical', () => {
    const alts = publicAlternates('/faq', 'sv');
    expect(alts.canonical).toBe('/faq');
    expect(alts.languages['sv-SE']).toBe(alts.languages['x-default']);
  });
});

describe('published languages', () => {
  it('advertises exactly the languages in the sitemap', () => {
    for (const path of ['/faq', '/verkstad/us', '/verkstad/se/stockholm', '/locations/de/berlin']) {
      const advertised = Object.entries(publicAlternates(path, 'sv').languages)
        .filter(([key]) => key !== 'x-default')
        .map(([, url]) => new URL(url).pathname);
      expect(advertised.sort()).toEqual([...sitemapPathsFor(path)].sort());
    }
  });

  it('sends extra city languages to English and keeps the published ones', () => {
    expect(unpublishedLocaleRedirectPath('/pl/verkstad/se/stockholm')).toBe(
      '/en/verkstad/se/stockholm',
    );
    expect(unpublishedLocaleRedirectPath('/fr/locations/se/stockholm/korlektion')).toBe(
      '/en/locations/se/stockholm/korlektion',
    );
    for (const path of [
      '/verkstad/se/stockholm',
      '/en/verkstad/se/stockholm',
      '/de/verkstad/de/berlin',
      '/pl/verkstad/se',
      '/pl/faq',
      '/pl',
    ]) {
      expect(unpublishedLocaleRedirectPath(path)).toBeNull();
    }
  });

  it('offers a visitor only languages the city page exists in', () => {
    expect(selectableLocalesFor('/de/verkstad/de/berlin')).toEqual(['sv', 'en', 'de']);
    expect(selectableLocalesFor('/verkstad/se/stockholm')).toEqual(['sv', 'en']);
    expect(selectableLocalesFor('/verkstad/se')).toHaveLength(locales.length);
    expect(selectableLocalesFor('/faq')).toHaveLength(locales.length);
  });
});

describe('swedishCanonicalAlternates', () => {
  it('does not advertise untranslated language versions', async () => {
    const { swedishCanonicalAlternates } = await import('@/lib/seo/alternates');
    const alts = swedishCanonicalAlternates('/blog/riskutbildning-korkort-b');
    expect(alts.canonical).toBe('/blog/riskutbildning-korkort-b');
    expect(Object.keys(alts.languages).sort()).toEqual(['sv-SE', 'x-default'].sort());
    const school = swedishCanonicalAlternates('/trafikskola/stockholm/example');
    expect(school.canonical).toBe('/trafikskola/stockholm/example');
    expect(school.languages.de).toBeUndefined();
    expect(school.languages['sv-SE']).toMatch(/\/trafikskola\/stockholm\/example$/);
  });
});

describe('sitemapPathsFor', () => {
  it('adds locale prefixes for hubs and editorial pages, not school profiles', () => {
    const hub = sitemapPathsFor('/locations/se/stockholm');
    expect(hub).toContain('/locations/se/stockholm');
    expect(hub).toContain('/en/locations/se/stockholm');
    expect(hub).not.toContain('/de/locations/se/stockholm');
    expect(hub).toHaveLength(2);
    expect(sitemapPathsFor('/locations/de/berlin')).toEqual([
      '/locations/de/berlin',
      '/en/locations/de/berlin',
      '/de/locations/de/berlin',
    ]);
    expect(sitemapPathsFor('/dack/de/berlin')).toEqual([
      '/dack/de/berlin',
      '/en/dack/de/berlin',
      '/de/dack/de/berlin',
    ]);

    const school = sitemapPathsFor('/trafikskola/stockholm/fogels-trafikskola-abcd1234');
    expect(school).toEqual(['/trafikskola/stockholm/fogels-trafikskola-abcd1234']);
    expect(isSchoolProfilePath('/schools/some-slug')).toBe(true);
    expect(sitemapPathsFor('/blog/riskutbildning-korkort-b')).toEqual([
      '/blog/riskutbildning-korkort-b',
    ]);
    expect(sitemapPathsFor('/blog')).toContain('/de/blog');
  });

  it('does not invent a /sv prefix', () => {
    expect(sitemapPathsFor('/faq')).not.toContain('/sv/faq');
    expect(sitemapPathsFor('/')).toContain('/');
    expect(sitemapPathsFor('/')).toContain('/en');
    expect(sitemapPathsFor('/')).not.toContain('/sv');
  });
});

describe('locale catalogs', () => {
  it('covers the major-search locale set', () => {
    expect(defaultLocale).toBe('sv');
    expect([...locales]).toEqual([
      'sv',
      'en',
      'nb',
      'da',
      'fi',
      'de',
      'fr',
      'nl',
      'es',
      'it',
      'pl',
    ]);
    expect(localeHreflang.sv).toBe('sv-SE');
    expect(localeHtmlLang.de).toBe('de');
  });
});
