import 'server-only';
import dataset from '../../../data/google-reviews/shared-places.json';

const unattributable = new Set(
  dataset.places.flatMap((place) => place.listings.map((listing) => listing.id)),
);

/**
 * False when the stored Google business is attached to several listings, so its
 * rating and reviews may belong to another school.
 */
export function hasOwnGoogleRating(listingId: string): boolean {
  return !unattributable.has(listingId);
}
