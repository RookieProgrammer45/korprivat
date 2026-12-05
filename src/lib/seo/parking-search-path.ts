import type { ParkingFilters } from '@/lib/discovery/parking';

/** Public comparison URL. A country or city is its own path. */
export function parkingSearchPath(filters: ParkingFilters): string {
  if (!filters.country) return '/parkering';
  const base = `/parkering/${filters.country.toLowerCase()}`;
  return filters.city ? `${base}/${filters.city}` : base;
}
