import 'server-only';

import { mappedCountries, mappedInCountry } from '@/lib/discovery/mapped-directory-store';
import { workshopCountries, workshopsInCountry } from '@/lib/discovery/workshop-store';
import { WORKSHOP_PAGE_SIZE, type Workshop } from '@/lib/discovery/workshops';
import {
  catalogueById,
  citiesFromRows,
  indexableCities,
  MAPPED_CATALOGUES,
  type MappedCatalogue,
  type MappedCatalogueId,
} from '@/lib/seo/mapped-places';

export function countriesFor(catalogue: MappedCatalogue): string[] {
  if (catalogue.folder === 'workshops') return workshopCountries();
  return mappedCountries(catalogue.folder);
}

export function rowsFor(catalogue: MappedCatalogue, country: string): Workshop[] {
  const code = country.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return [];
  if (catalogue.folder === 'workshops') return workshopsInCountry(code);
  return mappedInCountry(catalogue.folder, code);
}

/** Country and city URLs worth submitting to search. The school hub is included. */
export function mappedPlaceSitemapPaths(): string[] {
  const paths: string[] = [];
  for (const catalogue of MAPPED_CATALOGUES) {
    if (catalogue.id === 'schools') paths.push(catalogue.path);
    for (const country of countriesFor(catalogue)) {
      const rows = rowsFor(catalogue, country);
      if (rows.length === 0) continue;
      paths.push(`${catalogue.path}/${country.toLowerCase()}`);
      for (const city of indexableCities(citiesFromRows(rows))) {
        const path = `${catalogue.path}/${country.toLowerCase()}/${city.slug}`;
        paths.push(path);
        const pages = Math.ceil(city.count / WORKSHOP_PAGE_SIZE);
        for (let page = 2; page <= pages; page += 1) paths.push(`${path}?page=${page}`);
      }
    }
  }
  return paths;
}

export function catalogueRows(id: MappedCatalogueId, country: string): Workshop[] {
  return rowsFor(catalogueById(id), country);
}
