import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { publishedPrices } from '@/lib/discovery/published-prices';
import { STOCKHOLM_ADDED_LISTINGS } from '@/lib/discovery/stockholm-added-listings';

describe('STOCKHOLM_ADDED_LISTINGS', () => {
  it('adds the confirmed Stockholm schools that were missing from the city catalogue', () => {
    expect(STOCKHOLM_ADDED_LISTINGS.map((row) => row.name)).toEqual([
      'Eriksdals Trafikskola',
      'Jarla Trafikskola Odenplan',
      'Ringens Bilskola',
      'S:t Görans Trafikskola',
      'Södermalms Trafikskola AB',
      'Trafiko',
    ]);
    expect(new Set(STOCKHOLM_ADDED_LISTINGS.map((row) => row.id)).size).toBe(
      STOCKHOLM_ADDED_LISTINGS.length,
    );
    expect(STOCKHOLM_ADDED_LISTINGS.every((row) => row.city === 'Stockholm')).toBe(true);
  });

  it('links website prices for the schools that publish them', () => {
    const priced = STOCKHOLM_ADDED_LISTINGS.filter((row) => row.expectPublishedLesson);
    expect(priced.length).toBeGreaterThan(0);
    for (const row of priced) {
      expect(publishedPrices(row.id)?.lesson?.priceSek).toBeGreaterThan(0);
    }
  });
});
