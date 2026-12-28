import { GoogleReviewQuotes } from '@/components/custom/google-review-quotes';
import { publishedGooglePlace } from '@/lib/discovery/published-google';

/** Google Maps rating and quoted reviews for a catalogue object. */
export function CatalogueGoogleReviews({
  objectId,
  country,
  compact = true,
}: {
  objectId: string;
  country?: string;
  compact?: boolean;
}) {
  const place = publishedGooglePlace(objectId, country);
  if (!place) return null;
  return (
    <GoogleReviewQuotes
      items={place.reviews}
      average={place.rating}
      count={place.reviewCount}
      mapsUri={place.mapsUri}
      limit={compact ? 2 : 5}
      compact={compact}
    />
  );
}
