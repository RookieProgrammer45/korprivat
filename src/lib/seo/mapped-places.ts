import { foldWorkshopPlace, WORKSHOP_CITY_UNKNOWN } from '@/lib/discovery/workshops';

/** Every mapped city with at least one named business is a search result. */
export const MIN_INDEXED_PLACES = 1;

export const MAPPED_CATALOGUES = [
  { id: 'workshops', folder: 'workshops', path: '/verkstad' },
  { id: 'dealers', folder: 'car-dealers', path: '/bilhandlare' },
  { id: 'parts', folder: 'parts-shops', path: '/reservdelar' },
  { id: 'tires', folder: 'tire-shops', path: '/dack' },
  { id: 'inspection', folder: 'inspection-stations', path: '/besiktning' },
  { id: 'schools', folder: 'driving-schools', path: '/trafikskolor' },
] as const;

export type MappedCatalogueId = (typeof MAPPED_CATALOGUES)[number]['id'];
export type MappedCatalogue = (typeof MAPPED_CATALOGUES)[number];

export type MappedCity = {
  slug: string;
  name: string;
  count: number;
};

const PLACE_PATH =
  /^\/(?:verkstad|bilhandlare|reservdelar|dack|besiktning|trafikskolor|parkering|privatleasing|taxiutbildning)\/([a-z]{2})(?:\/|$)/;

export function catalogueById(id: MappedCatalogueId): MappedCatalogue {
  const catalogue = MAPPED_CATALOGUES.find((item) => item.id === id);
  if (!catalogue) throw new Error(`unknown catalogue ${id}`);
  return catalogue;
}

export function catalogueByFolder(folder: string): MappedCatalogue | null {
  return MAPPED_CATALOGUES.find((item) => item.folder === folder) ?? null;
}

/** URL slug for a mapped city. Accent-folded, lowercase, hyphenated. */
export function placeSlug(city: string): string {
  return foldWorkshopPlace(city)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function mappedPlacePath(base: string, country: string, citySlug?: string): string {
  const code = country.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(code)) return base;
  if (!citySlug) return `${base}/${code}`;
  return `${base}/${code}/${citySlug}`;
}

/** Country code from a regional catalogue path, for sitemap language choice. */
export function mappedPlaceCountry(path: string): string | null {
  return PLACE_PATH.exec(path)?.[1] ?? null;
}

export function citiesFromRows(rows: readonly { city: string }[]): MappedCity[] {
  const bySlug = new Map<string, { name: string; count: number; conflict: boolean }>();
  for (const row of rows) {
    if (!row.city) continue;
    const slug = placeSlug(row.city);
    if (!slug) continue;
    const current = bySlug.get(slug);
    if (!current) {
      bySlug.set(slug, { name: row.city, count: 1, conflict: false });
      continue;
    }
    if (foldWorkshopPlace(current.name) === foldWorkshopPlace(row.city)) {
      current.count += 1;
    } else {
      current.conflict = true;
    }
  }
  return [...bySlug.entries()]
    .filter(([, city]) => !city.conflict)
    .map(([slug, city]) => ({ slug, name: city.name, count: city.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'sv'));
}

export function indexableCities(cities: readonly MappedCity[]): MappedCity[] {
  return cities.filter((city) => city.count >= MIN_INDEXED_PLACES);
}

/** Pretty path for a query-string filter. Unknown cities stay on the country page. */
export function mappedPlaceRedirect(
  base: string,
  country: string,
  city: string | undefined,
  cities: readonly MappedCity[],
): string | null {
  if (!/^[A-Za-z]{2}$/.test(country.trim())) return null;
  const code = country.trim().toLowerCase();
  const wanted = city?.trim() ?? '';
  if (!wanted || wanted === WORKSHOP_CITY_UNKNOWN) return `${base}/${code}`;
  const folded = foldWorkshopPlace(wanted);
  const match = cities.find((item) => foldWorkshopPlace(item.name) === folded);
  if (!match) return `${base}/${code}`;
  return `${base}/${code}/${match.slug}`;
}
