import 'server-only';
import dataset from '../../../data/google-reviews/published-places.json';

export type PublishedGooglePlace = {
  placeId: string;
  name: string;
  rating: number;
  reviewCount: number;
  mapsUri: string;
  website: string | null;
  syncedAt: string;
};

const byListing = new Map<string, PublishedGooglePlace>();

for (const [id, row] of Object.entries(
  (dataset as { byListingId?: Record<string, Record<string, unknown>> }).byListingId ?? {},
)) {
  if (typeof id !== 'string' || id.length === 0) continue;
  const placeId = typeof row.placeId === 'string' ? row.placeId : '';
  const name = typeof row.name === 'string' ? row.name : '';
  const rating = typeof row.rating === 'number' ? row.rating : Number.NaN;
  const reviewCount = typeof row.reviewCount === 'number' ? row.reviewCount : Number.NaN;
  const mapsUri = typeof row.mapsUri === 'string' ? row.mapsUri : '';
  const website = typeof row.website === 'string' ? row.website : null;
  const syncedAt = typeof row.syncedAt === 'string' ? row.syncedAt : '';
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
    continue;
  }
  byListing.set(id, {
    placeId,
    name,
    rating,
    reviewCount,
    mapsUri,
    website,
    syncedAt,
  });
}

/** Google Maps listing snapshot keyed by DriveLinkUp listing id. */
export function publishedGooglePlace(id: string | null | undefined): PublishedGooglePlace | null {
  if (!id) return null;
  return byListing.get(id) ?? null;
}
