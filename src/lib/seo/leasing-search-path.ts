import type { LeaseFilters } from '@/lib/discovery/leasing';

/** Public comparison URL. A country is its own path. */
export function leasingSearchPath(filters: LeaseFilters): string {
  if (!filters.country) return '/privatleasing';
  return `/privatleasing/${filters.country.toLowerCase()}`;
}
