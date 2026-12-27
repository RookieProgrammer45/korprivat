import 'server-only';
import dataset from '../../../data/google-reviews/published-places.json';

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

const byListing = new Map<string, PublishedGooglePlace>();

for (const [id, row] of Object.entries(
  (dataset as { byListingId?: Record<string, unknown> }).byListingId ?? {},
)) {
  if (typeof id !== 'string' || id.length === 0) continue;
  const place = asPublishedGooglePlace(row);
  if (!place) continue;
  byListing.set(id, place);
}

/** Google Maps listing snapshot keyed by DriveLinkUp listing or catalogue object id. */
export function publishedGooglePlace(id: string | null | undefined): PublishedGooglePlace | null {
  if (!id) return null;
  return byListing.get(id) ?? null;
}
