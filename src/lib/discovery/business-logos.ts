import 'server-only';
import logos from '../../../data/business-logos/logos.json';
import prices from '../../../data/school-prices/school-prices.json';

const byKey = logos.byKey as Record<string, string>;

const schoolIdByListing = new Map<string, string>();
for (const school of prices.schools as Array<{ id?: string; listingIds?: string[] }>) {
  if (typeof school.id !== 'string' || school.id.length === 0) continue;
  for (const listingId of school.listingIds ?? []) {
    if (typeof listingId === 'string' && listingId.length > 0) {
      schoolIdByListing.set(listingId, school.id);
    }
  }
}

function httpLogo(id: string | null | undefined): string | null {
  if (!id) return null;
  const url = byKey[id];
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null;
}

/** Logo URL scraped from the business's own site, keyed by listing or catalogue id. */
export function publishedLogo(id: string | null | undefined): string | null {
  const direct = httpLogo(id);
  if (direct) return direct;
  if (!id) return null;
  return httpLogo(schoolIdByListing.get(id));
}
