import { describe, expect, it } from 'vitest';
import { sitemapPathsFor } from '@/lib/seo/locale-path';
import {
  citiesFromRows,
  indexableCities,
  MIN_INDEXED_PLACES,
  mappedPlacePath,
  mappedPlaceRedirect,
  placeSlug,
} from '@/lib/seo/mapped-places';

describe('mapped place urls', () => {
  it('folds city names into stable slugs', () => {
    expect(placeSlug('Paris')).toBe('paris');
    expect(placeSlug('Cape Town')).toBe('cape-town');
    expect(placeSlug('Köln')).toBe('koln');
    expect(placeSlug('Göteborg')).toBe('goteborg');
  });

  it('builds country and city paths', () => {
    expect(mappedPlacePath('/verkstad', 'FR')).toBe('/verkstad/fr');
    expect(mappedPlacePath('/verkstad', 'fr', 'paris')).toBe('/verkstad/fr/paris');
  });

  it('indexes a city once it has enough businesses and sends the query there', () => {
    const rows = [{ city: 'Paris' }, { city: 'Paris' }, { city: 'Paris' }, { city: 'Lyon' }];
    const cities = citiesFromRows(rows);
    expect(indexableCities(cities).map((city) => city.slug)).toEqual(['paris', 'lyon']);
    expect(cities.find((city) => city.slug === 'lyon')?.count).toBe(1);
    expect(MIN_INDEXED_PLACES).toBe(1);
    expect(mappedPlaceRedirect('/verkstad', 'FR', 'Paris', cities)).toBe('/verkstad/fr/paris');
    expect(mappedPlaceRedirect('/verkstad', 'FR', 'Lyon', cities)).toBe('/verkstad/fr/lyon');
    expect(mappedPlaceRedirect('/verkstad', 'FR', undefined, cities)).toBe('/verkstad/fr');
  });

  it('lists Swedish, English, and the local language for a regional catalogue url', () => {
    expect(sitemapPathsFor('/verkstad/fr/paris')).toEqual([
      '/verkstad/fr/paris',
      '/en/verkstad/fr/paris',
      '/fr/verkstad/fr/paris',
    ]);
    expect(sitemapPathsFor('/verkstad/us/phoenix')).toEqual([
      '/verkstad/us/phoenix',
      '/en/verkstad/us/phoenix',
    ]);
    expect(sitemapPathsFor('/verkstad')).toContain('/de/verkstad');
  });
});
