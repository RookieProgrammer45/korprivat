import 'server-only';

import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export type PublishedGoogleReview = {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  relativeTime: string | null;
};

export type PublishedGooglePlace = {
  placeId: string;
  name: string;
  rating: number;
  reviewCount: number;
  mapsUri: string;
  website: string | null;
  syncedAt: string;
  reviews: PublishedGoogleReview[];
};

const DIRECTORY = join(process.cwd(), 'data', 'google-reviews', 'places');
const PREFIX = /^([a-z]{2})-/;
const cache = new Map<string, { mtimeMs: number; rows: Map<string, PublishedGooglePlace> }>();

function asReview(value: unknown): PublishedGoogleReview | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const id = typeof row.id === 'string' ? row.id.trim() : '';
  const authorName = typeof row.authorName === 'string' ? row.authorName.trim() : '';
  const comment = typeof row.comment === 'string' ? row.comment.trim() : '';
  const rating = typeof row.rating === 'number' ? row.rating : Number.NaN;
  const relativeTime = typeof row.relativeTime === 'string' ? row.relativeTime : null;
  if (!id || !authorName || !comment || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return null;
  }
  return { id, authorName, rating, comment, relativeTime };
}

/** Parse one stored Maps listing. Invalid rows are dropped, not repaired. */
export function asPublishedGooglePlace(row: unknown): PublishedGooglePlace | null {
  if (!row || typeof row !== 'object') return null;
  const record = row as Record<string, unknown>;
  const placeId = typeof record.placeId === 'string' ? record.placeId : '';
  const name = typeof record.name === 'string' ? record.name : '';
  const rating = typeof record.rating === 'number' ? record.rating : Number.NaN;
  const reviewCount = typeof record.reviewCount === 'number' ? record.reviewCount : Number.NaN;
  const mapsUri = typeof record.mapsUri === 'string' ? record.mapsUri : '';
  const website = typeof record.website === 'string' ? record.website : null;
  const syncedAt = typeof record.syncedAt === 'string' ? record.syncedAt : '';
  if (
    !placeId ||
    !name ||
    !Number.isFinite(rating) ||
    rating < 0 ||
    rating > 5 ||
    !Number.isInteger(reviewCount) ||
    reviewCount < 1 ||
    !/^https:\/\/www\.google\.com\/maps\//i.test(mapsUri)
  ) {
    return null;
  }
  const reviews = Array.isArray(record.reviews)
    ? record.reviews.flatMap((item) => {
        const review = asReview(item);
        return review ? [review] : [];
      })
    : [];
  return {
    placeId,
    name,
    rating,
    reviewCount,
    mapsUri,
    website,
    syncedAt,
    reviews,
  };
}

function countryFor(id: string, hint?: string | null): string {
  if (hint && /^[A-Z]{2}$/.test(hint)) return hint;
  const prefixed = PREFIX.exec(id)?.[1];
  if (prefixed) return prefixed.toUpperCase();
  return 'SE';
}

function readCountry(country: string): Map<string, PublishedGooglePlace> {
  const path = join(DIRECTORY, `${country}.json`);
  let mtimeMs = 0;
  try {
    mtimeMs = statSync(path).mtimeMs;
  } catch {
    return new Map();
  }
  const cached = cache.get(country);
  if (cached && cached.mtimeMs === mtimeMs) return cached.rows;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    cache.set(country, { mtimeMs, rows: new Map() });
    return new Map();
  }
  const rows = new Map<string, PublishedGooglePlace>();
  const listings =
    parsed && typeof parsed === 'object'
      ? ((parsed as { byListingId?: Record<string, unknown> }).byListingId ?? {})
      : {};
  for (const [id, row] of Object.entries(listings)) {
    if (typeof id !== 'string' || id.length === 0) continue;
    const place = asPublishedGooglePlace(row);
    if (!place) continue;
    rows.set(id, place);
  }
  cache.set(country, { mtimeMs, rows });
  return rows;
}

/** Google Maps listing snapshot keyed by DriveLinkUp listing or catalogue object id. */
export function publishedGooglePlace(
  id: string | null | undefined,
  country?: string | null,
): PublishedGooglePlace | null {
  if (!id) return null;
  return readCountry(countryFor(id, country)).get(id) ?? null;
}
