// @vitest-environment node
// @ts-expect-error Next ships this matcher without types.
import { pathToRegexp } from 'next/dist/compiled/path-to-regexp';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { publicCacheHeaderRules, publicCacheSeconds } from '@/lib/public-page-cache';
import { proxy } from '@/proxy';

const HOST = 'https://www.drivelinkup.com';
const DAY = 86_400;

const STORED = [
  '/verkstad/se/stockholm',
  '/en/verkstad/se/stockholm',
  '/de/dack/de/berlin',
  '/VERKSTAD/se/stockholm',
  '/verkstad/us',
  '/parkering/se/stockholm',
  '/locations/se/stockholm',
  '/locations/se/stockholm/korlektion',
  '/faq',
  '/en/faq',
  '/blog/korkort-b-stockholm',
];

const FRESH = [
  '/',
  '/en',
  '/login',
  '/signup',
  '/profile',
  '/dashboard',
  '/dashboard/student',
  '/bookings/abc',
  '/checkout/success',
  '/onboarding/learner',
  '/invite/token',
  '/instructors',
  '/instructors/new',
  '/for-skolor',
  '/contact',
  '/trafikskola/stockholm/example',
  '/schools/example',
  '/bilar-till-salu/abc',
  '/verkstad',
  '/parkering',
  '/taxiutbildning/se/stockholm',
];

function call(path: string, headers: Record<string, string> = {}) {
  const response = proxy(new NextRequest(`${HOST}${path}`, { headers }));
  return {
    status: response.status,
    cdn: response.headers.get('Vercel-CDN-Cache-Control'),
    nonce: /'nonce-([^']+)'/.exec(response.headers.get('Content-Security-Policy') ?? '')?.[1],
    pageNonce: response.headers.get('x-middleware-request-x-nonce'),
    pageLocale: response.headers.get('x-middleware-request-x-locale'),
    rewrite: response.headers.get('x-middleware-rewrite'),
  };
}

beforeEach(() => vi.stubEnv('PUBLIC_PAGE_CACHE_KEY', 'dpl_test'));
afterEach(() => vi.unstubAllEnvs());

describe('which pages are stored', () => {
  it('stores public pages and nothing tied to a visitor', () => {
    for (const path of STORED) expect(publicCacheSeconds(path), path).not.toBeNull();
    for (const path of FRESH) expect(publicCacheSeconds(path), path).toBeNull();
    expect(publicCacheSeconds('/verkstad/se/stockholm')).toBe(DAY);
    expect(publicCacheSeconds('/locations/se/stockholm')).toBe(3_600);
  });

  it('matches the same paths in next.config.ts and in the proxy', () => {
    const sources = publicCacheHeaderRules().map((rule) => pathToRegexp(rule.source));
    for (const path of [...STORED, ...FRESH]) {
      const inConfig = sources.some((source) => source.test(path));
      expect(inConfig, path).toBe(publicCacheSeconds(path) !== null);
    }
  });
});

describe('proxy on stored pages', () => {
  it('repeats one nonce so a stored page still runs its scripts', () => {
    const first = call('/verkstad/se/stockholm');
    const second = call('/verkstad/se/stockholm');
    expect(first.cdn).toBe(`max-age=${DAY}`);
    expect(first.nonce).toBeTruthy();
    expect(first.nonce).toBe(second.nonce);
    expect(first.pageNonce).toBe(first.nonce);
  });

  it('keeps each language under its own internal URL', () => {
    const german = call('/de/verkstad/de/berlin');
    const swedish = call('/verkstad/de/berlin');
    expect(german.rewrite).toBe(`${HOST}/verkstad/de/berlin?__locale=de`);
    expect(german.pageLocale).toBe('de');
    expect(swedish.rewrite).toBeNull();
  });

  it('does not let a visitor choose what is stored', () => {
    expect(call('/verkstad/de/berlin', { 'x-locale': 'de' }).pageLocale).toBeNull();
    // This URL is the German cache entry, so it has to render German.
    expect(call('/verkstad/de/berlin?__locale=de').pageLocale).toBe('de');
    expect(call('/de/verkstad/de/berlin?__locale=en').rewrite).toBe(
      `${HOST}/verkstad/de/berlin?__locale=de`,
    );
  });

  it('gives the same language when the rewritten URL passes through again', () => {
    const rewritten = new URL(call('/de/verkstad/de/berlin?page=2').rewrite ?? '');
    const again = call(`${rewritten.pathname}${rewritten.search}`, { 'x-locale': 'de' });
    expect(again.status).toBe(200);
    expect(again.pageLocale).toBe('de');
  });
});

describe('proxy on every other page', () => {
  it('keeps a per-request nonce and stores nothing', () => {
    for (const path of FRESH) {
      const first = call(path);
      expect(first.cdn, path).toBe('no-store');
      expect(first.nonce, path).not.toBe(call(path).nonce);
      expect(first.nonce, path).not.toBe(call('/faq').nonce);
    }
  });

  it('stores nothing when the deployment is unknown', () => {
    vi.stubEnv('PUBLIC_PAGE_CACHE_KEY', '');
    const first = call('/verkstad/se/stockholm');
    expect(first.cdn).toBe('no-store');
    expect(first.nonce).not.toBe(call('/verkstad/se/stockholm').nonce);
  });
});
