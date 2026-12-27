import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  catalogueEntries,
  catalogueSitemapCount,
  coreEntries,
  mappedPaths,
  sitemapIndexUrls,
} from '@/lib/seo/sitemap-entries';

describe('sitemap index', () => {
  it('keeps every sitemap file under the search-engine URL limit', async () => {
    const core = await coreEntries();
    expect(core.length).toBeGreaterThan(100);
    expect(core.length).toBeLessThanOrEqual(50_000);
    const places = mappedPaths();
    expect(places.length).toBeGreaterThan(1_000);
    expect(catalogueSitemapCount()).toBeGreaterThan(1);
    const first = catalogueEntries(0);
    expect(first.length).toBeGreaterThan(0);
    expect(first.length).toBeLessThanOrEqual(50_000);
    expect(sitemapIndexUrls()[0]).toContain('/sitemap.xml');
    expect(sitemapIndexUrls().some((url) => url.includes('/catalogue/sitemap/0.xml'))).toBe(true);
  });
});
