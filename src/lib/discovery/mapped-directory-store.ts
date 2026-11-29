import 'server-only';

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseWorkshop, type Workshop } from '@/lib/discovery/workshops';

/** Mapped business lists. A folder is one catalogue, and a file is one country. */
const FOLDERS = new Set([
  'car-dealers',
  'parts-shops',
  'tire-shops',
  'inspection-stations',
  'driving-schools',
  'taxi-schools',
]);

const cache = new Map<string, { mtimeMs: number; rows: Workshop[] }>();

function directory(folder: string): string | null {
  if (!FOLDERS.has(folder)) return null;
  return join(process.cwd(), 'data', folder);
}

function readCountry(folder: string, country: string): Workshop[] {
  const root = directory(folder);
  if (!root) return [];
  const path = join(root, `${country}.json`);
  let mtimeMs = 0;
  try {
    mtimeMs = statSync(path).mtimeMs;
  } catch {
    return [];
  }
  const key = `${folder}/${country}`;
  const cached = cache.get(key);
  if (cached && cached.mtimeMs === mtimeMs) return cached.rows;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    cache.set(key, { mtimeMs, rows: [] });
    return [];
  }
  const rows =
    parsed && typeof parsed === 'object' && Array.isArray((parsed as { rows?: unknown }).rows)
      ? (parsed as { rows: unknown[] }).rows
      : [];
  const businesses = rows.flatMap((row) => {
    const business = parseWorkshop(country, row);
    return business ? [business] : [];
  });
  cache.set(key, { mtimeMs, rows: businesses });
  return businesses;
}

export function mappedCountries(folder: string): string[] {
  const root = directory(folder);
  if (!root) return [];
  try {
    return readdirSync(root)
      .filter((name) => /^[A-Z]{2}\.json$/.test(name))
      .map((name) => name.slice(0, 2))
      .sort();
  } catch {
    return [];
  }
}

export function mappedInCountry(folder: string, country: string): Workshop[] {
  if (!/^[A-Z]{2}$/.test(country)) return [];
  return readCountry(folder, country);
}
