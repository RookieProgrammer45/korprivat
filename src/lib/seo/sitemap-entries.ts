import type { MetadataRoute } from 'next';
import { mappedPlaceSitemapPaths } from '@/lib/discovery/mapped-place-index';
import { navItems } from '@/lib/nav';
import { isSitemapDisallowed } from '@/lib/robots-txt';
import { sitemapPathsFor } from '@/lib/seo/locale-path';
import { seoRoutes } from '@/lib/seo-routes';
import { siteUrl } from '@/lib/site';

/** Canonical paths per catalogue file. Each path expands to a few locale URLs. */
export const CANONICAL_CHUNK = 10_000;

type Entry = { path: string; priority: number; changeFrequency: 'weekly' | 'daily' | 'monthly' };

let placePaths: string[] | null = null;

export function mappedPaths(): string[] {
  if (!placePaths) placePaths = mappedPlaceSitemapPaths();
  return placePaths;
}

export function catalogueSitemapCount(): number {
  return Math.max(1, Math.ceil(mappedPaths().length / CANONICAL_CHUNK));
}

/** Every sitemap a crawler should read, including the core file. */
export function sitemapIndexUrls(): string[] {
  return [
    `${siteUrl}/sitemap.xml`,
    ...Array.from(
      { length: catalogueSitemapCount() },
      (_, id) => `${siteUrl}/catalogue/sitemap/${id}.xml`,
    ),
  ];
}

export function expand(routes: readonly Entry[]): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];
  for (const route of routes) {
    if (!route.path.startsWith('/')) continue;
    if (route.path.includes('#')) continue;
    if (isSitemapDisallowed(route.path.split('?')[0] ?? route.path)) continue;
    for (const localized of sitemapPathsFor(route.path)) {
      if (seen.has(localized)) continue;
      seen.add(localized);
      entries.push({
        url: `${siteUrl}${localized}`,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
      });
    }
  }
  return entries;
}

export async function coreEntries(): Promise<MetadataRoute.Sitemap> {
  const routes: Entry[] = [{ path: '/', priority: 1, changeFrequency: 'weekly' }];
  for (const item of navItems) {
    if (item.requiresAuth) continue;
    if (item.catalogGated) continue;
    routes.push({ path: item.href, priority: 0.7, changeFrequency: 'weekly' });
  }
  for (const route of await seoRoutes()) {
    const frequency = route.changeFrequency ?? 'weekly';
    routes.push({
      path: route.path,
      priority: route.priority ?? 0.6,
      changeFrequency: frequency === 'daily' || frequency === 'monthly' ? frequency : 'weekly',
    });
  }
  return expand(routes);
}

export function catalogueEntries(id: number): MetadataRoute.Sitemap {
  const start = id * CANONICAL_CHUNK;
  const slice = mappedPaths().slice(start, start + CANONICAL_CHUNK);
  return expand(
    slice.map((path) => ({
      path,
      priority: path.includes('?page=')
        ? 0.4
        : path.split('/').filter(Boolean).length > 2
          ? 0.6
          : 0.75,
      changeFrequency: 'weekly' as const,
    })),
  );
}
