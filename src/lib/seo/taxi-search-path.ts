import type { TaxiFilters } from '@/lib/discovery/taxi-training';

/** Public comparison URL. A country is its own path. Exam stays a query on that path. */
export function taxiSearchPath(filters: TaxiFilters): string {
  const base = filters.country
    ? `/taxiutbildning/${filters.country.toLowerCase()}`
    : '/taxiutbildning';
  return filters.kind === 'course' ? base : `${base}?kind=${filters.kind}`;
}
