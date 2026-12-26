import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({ prisma: {} }));

import { toPublicInstructor } from '@/lib/business/public-instructor';
import { hasOwnGoogleRating } from '@/lib/discovery/google-rating-match';
import dataset from '../../data/google-reviews/shared-places.json';

function publicRow(id: string) {
  return toPublicInstructor(
    {
      id,
      userId: null,
      name: 'City Trafikskola',
      city: 'Kalmar',
      serviceArea: null,
      categories: ['B'],
      hourlyRateSek: 0,
      bio: '',
      photoUrl: '',
      englishSpeaking: false,
      cancellationPolicyTier: null,
      bookingMode: null,
      providerRole: 'SCHOOL',
      googleRating: 4.5,
      googleReviewCount: 11,
      googleMapsUri: 'https://maps.google.com/?cid=1',
    },
    { verificationStatus: 'verified', reviewSummary: { count: 0, averageRating: null } },
    null,
  );
}

describe('Google rating attribution', () => {
  it('lists only places attached to more than one listing, each listing once', () => {
    const ids = dataset.places.flatMap((place) => place.listings.map((listing) => listing.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(dataset.places.every((place) => place.listings.length > 1)).toBe(true);
  });

  it('hides the rating, count and Maps link of a shared place', () => {
    for (const place of dataset.places) {
      for (const listing of place.listings) {
        expect(hasOwnGoogleRating(listing.id)).toBe(false);
        expect(publicRow(listing.id)).toMatchObject({
          googleRating: null,
          googleReviewCount: null,
          googleMapsUri: null,
        });
      }
    }
  });

  it('keeps the rating of a listing with its own place', () => {
    expect(publicRow('own-place')).toMatchObject({ googleRating: 4.5, googleReviewCount: 11 });
  });
});
