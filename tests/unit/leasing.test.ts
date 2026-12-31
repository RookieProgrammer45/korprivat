import { describe, expect, it } from 'vitest';
import {
  compareLeasePrice,
  leaseCountries,
  leaseFiltersFromSearch,
  listLeases,
  publishedLeases,
} from '@/lib/discovery/leasing';
import { leasingSearchPath } from '@/lib/seo/leasing-search-path';
import en from '../../messages/en.json';

describe('published lease prices', () => {
  it('keeps a row only when the page named the model and the monthly amount', () => {
    const rows = publishedLeases();
    expect(rows.length).toBeGreaterThan(50);
    expect(rows.filter((row) => row.id.startsWith('se-dealer-')).length).toBeGreaterThan(20);
    expect(
      rows.some(
        (row) => row.provider === 'Lecab Bil AB' && row.model === 'Volkswagen Passat eHybrid',
      ),
    ).toBe(true);
    expect(rows.some((row) => row.provider === 'Ottos Bil AB' && row.amount === 2995)).toBe(true);
    expect(rows.some((row) => row.provider === 'Bilbyter AB' && row.amount === 2595)).toBe(true);
    expect(rows.some((row) => row.provider === 'Thunbergs Bil AB' && row.amount === 2699)).toBe(
      true,
    );
    expect(rows.some((row) => row.provider === 'Stendahls Bil AB' && row.amount === 3490)).toBe(
      true,
    );
    for (const row of rows) {
      expect(row.sourceUrl.startsWith('https://')).toBe(true);
      expect(row.model.length).toBeGreaterThan(0);
      expect(row.amount).toBeGreaterThan(0);
      expect(row.currency).toMatch(/^[A-Z]{3}$/);
      expect(row.country).toMatch(/^[A-Z]{2}$/);
      expect(['fixed', 'from', 'maximum']).toContain(row.priceKind);
      for (const note of row.notes) {
        expect(en.leasingPage.notes[note]).toEqual(expect.any(String));
      }
    }
    expect(
      rows.some((row) => row.country === 'DK' && row.provider === 'Hyundai' && row.amount === 2395),
    ).toBe(true);
    expect(
      rows.some(
        (row) => row.provider === 'Andersen Biler A/S - Gladsaxe' && row.model === 'Citroën ë-C3',
      ),
    ).toBe(true);
    expect(rows.some((row) => row.provider === 'Ejner Hessel A/S' && row.amount === 2195)).toBe(
      true,
    );
    expect(rows.some((row) => row.provider === 'Mobile AS' && row.amount === 2690)).toBe(true);
    expect(
      rows.some((row) => row.provider === 'Bilia' && row.country === 'NO' && row.amount === 3490),
    ).toBe(true);
    expect(rows.some((row) => row.provider === 'RSA BIL' && row.amount === 2995)).toBe(true);
    expect(leaseCountries()).toEqual(['DK', 'ES', 'FI', 'FR', 'GB', 'NL', 'NO', 'SE']);
  });

  it('sorts by currency rank before the monthly amount', () => {
    const rows = listLeases(leaseFiltersFromSearch({}));
    const currencies = rows.map((row) => row.currency);
    expect(currencies.indexOf('SEK')).toBeLessThan(currencies.indexOf('NOK'));
    expect(currencies.indexOf('NOK')).toBeLessThan(currencies.indexOf('EUR'));
    const sweden = rows.find((row) => row.id === 'se-vw-id-polo-life');
    const finland = rows.find((row) => row.id === 'fi-vw-id-polo-trend');
    expect(sweden && finland && compareLeasePrice(sweden, finland)).toBeLessThan(0);
  });

  it('keeps the contract facts that the page stated for that country', () => {
    const sweden = listLeases(leaseFiltersFromSearch({ country: 'SE' }));
    const polo = sweden.find((row) => row.id === 'se-vw-id-polo-life');
    expect(polo?.amount).toBe(3495);
    expect(polo?.priceKind).toBe('from');
    expect(polo?.termMonths).toBeNull();
    expect(sweden.find((row) => row.id === 'se-vw-polo-life-swe')?.amount).toBe(2995);
    expect(sweden.find((row) => row.id === 'se-vw-golf-life-edition')?.amount).toBe(3495);
    expect(sweden.find((row) => row.id === 'se-vw-id-tiguan-life-77')?.amount).toBe(5495);
    const ev2 = sweden.find((row) => row.id === 'se-kia-ev2');
    expect(ev2?.amount).toBe(3495);
    expect(ev2?.termMonths).toBe(36);
    expect(ev2?.notes).toContain('variableFee');
    const netherlands = listLeases(leaseFiltersFromSearch({ country: 'NL' }));
    expect(netherlands.find((row) => row.id === 'nl-vw-id-cross')).toMatchObject({
      amount: 439,
      place: 'Utrecht',
      mileageKm: 5000,
      mileageScope: 'year',
    });
    expect(netherlands.find((row) => row.id === 'nl-vw-id4')?.amount).toBe(569);
    expect(netherlands.find((row) => row.id === 'nl-toyota-aygo-x')).toMatchObject({
      amount: 329,
      termMonths: 72,
    });
    expect(netherlands.find((row) => row.id === 'nl-seat-ibiza')?.amount).toBe(399);
    expect(netherlands.find((row) => row.id === 'nl-hyundai-inster')?.amount).toBe(319);
    expect(
      netherlands.some((row) => row.provider === 'Van den Udenhout' && row.amount === 449),
    ).toBe(true);
    expect(netherlands.length).toBeGreaterThan(15);
    const france = listLeases(leaseFiltersFromSearch({ country: 'FR' }));
    expect(france.find((row) => row.id === 'fr-renault-twingo')?.amount).toBe(99);
    expect(france.find((row) => row.id === 'fr-peugeot-e-208')?.amount).toBe(208);
    expect(france.find((row) => row.id === 'fr-citroen-c3')?.amount).toBe(169);
    expect(france.find((row) => row.id === 'fr-toyota-aygo-x-hybrid')?.amount).toBe(169);
    expect(france.length).toBeGreaterThan(20);
    const britain = listLeases(leaseFiltersFromSearch({ country: 'GB' }));
    expect(britain.find((row) => row.id === 'gb-toyota-aygo-x')).toMatchObject({
      amount: 267,
      currency: 'GBP',
      termMonths: 36,
    });
    expect(britain.find((row) => row.id === 'gb-suzuki-e-vitara')?.amount).toBe(265);
    expect(britain.find((row) => row.id === 'gb-renault-4')?.amount).toBe(290.28);
    expect(britain.find((row) => row.id === 'gb-dacia-spring-expression')?.amount).toBe(212.41);
    expect(britain.find((row) => row.id === 'gb-byd-dolphin-boost')?.amount).toBe(246);
    expect(britain.find((row) => row.id === 'gb-ford-kuga-phev')?.amount).toBe(386);
    expect(britain.find((row) => row.id === 'gb-mazda-6e-takumi')?.amount).toBe(359);
    expect(britain.find((row) => row.id === 'gb-citroen-c4')?.amount).toBe(369);
    expect(britain.every((row) => row.mileageKm === null)).toBe(true);
    expect(britain.length).toBeGreaterThan(30);
    const spain = listLeases(leaseFiltersFromSearch({ country: 'ES' }));
    expect(spain.find((row) => row.id === 'es-toyota-aygo-x')).toMatchObject({
      amount: 240,
      currency: 'EUR',
      termMonths: 48,
      mileageKm: 10000,
      mileageScope: 'year',
    });
    expect(spain.find((row) => row.id === 'es-kia-stonic-tgdi')?.amount).toBe(263);
    expect(spain.find((row) => row.id === 'es-skoda-fabia')?.amount).toBe(209);
    expect(spain.find((row) => row.id === 'es-byd-dolphin-g')?.amount).toBe(305);
    expect(spain.find((row) => row.id === 'es-audi-a3-e-hybrid')?.amount).toBe(340);
    expect(spain.find((row) => row.id === 'es-honda-jazz-advance')).toMatchObject({
      amount: 347,
      notes: ['vatListedSeparately'],
    });
    expect(spain.find((row) => row.id === 'es-mg-mg3-hybrid')?.amount).toBe(413.93);
    expect(spain.some((row) => row.model.includes('PV5'))).toBe(false);
    expect(spain.length).toBeGreaterThan(40);
    const finland = listLeases(leaseFiltersFromSearch({ country: 'FI' }));
    expect(finland.find((row) => row.id === 'fi-vw-id-polo-trend')).toMatchObject({
      amount: 359,
      termMonths: 48,
      mileageKm: 40000,
      mileageScope: 'term',
    });
    expect(finland.some((row) => row.id === 'fi-vw-t-roc-comfort')).toBe(false);
    expect(finland.find((row) => row.id === 'fi-vw-id-cross-trend')?.amount).toBe(399);
    const norway = listLeases(leaseFiltersFromSearch({ country: 'NO' }));
    expect(norway.length).toBeGreaterThan(1);
    expect(
      listLeases(leaseFiltersFromSearch({ country: 'SE' })).some(
        (row) => row.provider === 'MMC Malmö AB',
      ),
    ).toBe(true);
    expect(norway.find((row) => row.id === 'no-vw-id-buzz-pro-short')).toMatchObject({
      amount: 5490,
      priceKind: 'fixed',
      place: 'Oslo',
      mileageKm: 45000,
      mileageScope: 'term',
    });
    expect(norway.some((row) => row.provider === 'Jæger Sentrum AS' && row.amount === 3490)).toBe(
      true,
    );
    expect(norway.some((row) => row.provider === 'Toyota' && row.amount === 3830)).toBe(true);
    expect(finland.length).toBeGreaterThan(13);
    expect(finland.some((row) => row.provider === 'Auto Sorsa Oy' && row.amount === 249)).toBe(
      true,
    );
    expect(finland.some((row) => row.provider === 'Wetteri' && row.amount === 299)).toBe(true);
    expect(finland.some((row) => row.provider === 'Hedin Automotive' && row.amount === 279)).toBe(
      true,
    );
    expect(finland.some((row) => row.provider === 'Veho' && row.amount === 515)).toBe(true);
    expect(finland.some((row) => row.provider === 'CUPRA' && row.amount === 339)).toBe(true);
    expect(finland.some((row) => row.provider === 'Kia' && row.amount === 449)).toBe(true);
    expect(leasingSearchPath(leaseFiltersFromSearch({}))).toBe('/privatleasing');
    expect(leasingSearchPath(leaseFiltersFromSearch({ country: 'NL' }))).toBe('/privatleasing/nl');
  });
});
