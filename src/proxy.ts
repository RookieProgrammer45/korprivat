//
// Must live under src/ (same convention as instrumentation.ts). Next 16
// webpack production builds only scan the parent of src/app, so a root-level
// proxy.ts is compiled in `next dev` and skipped on Vercel — locale prefixes
// then 404 and CSP never ships.
//
// Do NOT create `middleware.ts`. This file owns:
//   - CSP with per-request nonce (shared nonce on CDN-stored public pages)
//   - frame-ancestors 'none'
//   - Optional edge checks (compose carefully; prefer page/API guards for auth)
//
// CSP is built in `src/lib/csp.ts`: script-src stays strict (nonce +
// 'strict-dynamic'). style-src allows 'unsafe-inline' for Radix/shadcn.
// Posture locked by tests/unit/csp.test.ts.

import { type NextRequest, NextResponse } from 'next/server';
import { isLocale } from '@/i18n/config';
import { blockedCrawlerMayRead, isBlockedCrawler } from '@/lib/crawler-policy';
import { buildCsp, createCspNonce, publicPageNonce } from '@/lib/csp';
import { cspExtraSources } from '@/lib/csp-extra-sources';
import {
  CACHE_LOCALE_PARAM,
  publicCacheKey,
  publicCacheSeconds,
  VERCEL_CACHE_HEADER,
} from '@/lib/public-page-cache';
import {
  LOCALE_HEADER,
  localeProxyDecision,
  swedishOnlyRedirectPath,
  unpublishedLocaleRedirectPath,
} from '@/lib/seo/locale-path';

export function proxy(request: NextRequest) {
  const cacheKey = publicCacheKey();
  const cacheSeconds = cacheKey ? publicCacheSeconds(request.nextUrl.pathname) : null;
  const nonce = cacheKey && cacheSeconds ? publicPageNonce(cacheKey) : createCspNonce();
  const isDev = process.env.NODE_ENV === 'development';

  // Edge contributions (rate-limit, etc.) may be added here intentionally.
  // Auth / verification redirects stay in src/lib/dashboard-guard.ts and
  // signup-resume — not in this file unless there is a clear edge need.

  const csp = buildCsp(nonce, isDev, process.env.NEXT_PUBLIC_API_URL ?? '', cspExtraSources);

  if (
    isBlockedCrawler(request.headers.get('user-agent')) &&
    !blockedCrawlerMayRead(request.nextUrl.pathname)
  ) {
    const response = new NextResponse('Forbidden', { status: 403 });
    response.headers.set('Content-Security-Policy', csp);
    return freshDocument(response);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);
  if (cacheSeconds) {
    // On a stored page only the URL may decide the language. A visitor sending
    // x-locale could otherwise get German stored under the Swedish URL. Reading
    // the internal parameter back also keeps a second pass through this proxy
    // (Next does that when the host names differ) on the same language.
    requestHeaders.delete(LOCALE_HEADER);
    const stored = request.nextUrl.searchParams.get(CACHE_LOCALE_PARAM);
    if (stored && isLocale(stored)) requestHeaders.set(LOCALE_HEADER, stored);
  }

  const published =
    swedishOnlyRedirectPath(request.nextUrl.pathname) ??
    unpublishedLocaleRedirectPath(request.nextUrl.pathname);
  if (published) {
    const url = request.nextUrl.clone();
    url.pathname = published;
    const response = NextResponse.redirect(url, 308);
    response.headers.set('Content-Security-Policy', csp);
    return freshDocument(response);
  }

  const decision = localeProxyDecision(request.nextUrl.pathname);
  if (decision.action === 'redirect') {
    const url = request.nextUrl.clone();
    url.pathname = decision.pathname;
    const response = NextResponse.redirect(url, 308);
    response.headers.set('Content-Security-Policy', csp);
    return freshDocument(response);
  }
  if (decision.action === 'rewrite') {
    requestHeaders.set(LOCALE_HEADER, decision.locale);
    const url = request.nextUrl.clone();
    url.pathname = decision.pathname;
    // Vercel stores pages by the rewritten URL, where /de/x and /x are the same
    // path. Without the language in that URL they would share one stored page.
    if (cacheSeconds) url.searchParams.set(CACHE_LOCALE_PARAM, decision.locale);
    const response = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    response.headers.set('Content-Security-Policy', csp);
    return cacheSeconds ? storedDocument(response, cacheSeconds) : freshDocument(response);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return cacheSeconds ? storedDocument(response, cacheSeconds) : freshDocument(response);
}

/** Vercel keeps a copy, browsers do not. A new deployment starts an empty cache. */
function storedDocument(response: NextResponse, seconds: number): NextResponse {
  response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  response.headers.set(VERCEL_CACHE_HEADER, `max-age=${seconds}`);
  return response;
}

/** Phone, desktop, and the store app all open the same host. Do not let any of them keep an old page. */
function freshDocument(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set(VERCEL_CACHE_HEADER, 'no-store');
  return response;
}

export const config = {
  // Prefetch must run this proxy. The App Router caches a prefetched locale
  // URL, and skipping the rewrite stored a 404. Choosing a language then
  // fell through to a full document load instead of swapping the page.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
