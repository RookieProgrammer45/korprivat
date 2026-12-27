// Stockholm city schools that were in the price dataset or on the school's
// own site, but had no DriveLinkUp listing. Directory rows only: contact the
// school, no booking surfaces, no authorised/verified claim in the bio.

export type StockholmAddedListing = {
  id: string;
  name: string;
  city: 'Stockholm';
  email: string | null;
  bio: string;
  website: string;
  expectPublishedLesson: boolean;
};

export const STOCKHOLM_ADDED_LISTINGS: readonly StockholmAddedListing[] = [
  {
    id: 'f1da0672-1c4e-424e-ae89-d83085388faa',
    name: 'Eriksdals Trafikskola',
    city: 'Stockholm',
    email: 'info@eriksdalstrafikskola.nu',
    bio: 'Trafikskola i Stockholm. Adress: Ringvägen 36, 118 67. Mer info: https://eriksdalstrafikskola.nu',
    website: 'https://eriksdalstrafikskola.nu',
    expectPublishedLesson: false,
  },
  {
    id: '9876234e-d8e2-4721-a7e9-71cd1964edc9',
    name: 'Jarla Trafikskola Odenplan',
    city: 'Stockholm',
    email: 'odenplan@jarlatrafikskola.se',
    bio: 'Trafikskola i Stockholm, serviceområde Odenplan. Adress: Karlbergsvägen 18, 113 27. Mer info: https://jarlatrafikskola.se/skolor/odenplan/',
    website: 'https://jarlatrafikskola.se/skolor/odenplan/',
    expectPublishedLesson: true,
  },
  {
    id: '9c9834f3-6961-421f-9068-646173837471',
    name: 'Ringens Bilskola',
    city: 'Stockholm',
    email: 'info@ringensbilskola.se',
    bio: 'Trafikskola i Stockholm. Adress: Ringvägen 89 B, 116 61. Mer info: https://ringensbilskola.se',
    website: 'https://ringensbilskola.se',
    expectPublishedLesson: true,
  },
  {
    id: '5ef9f9d5-ba5f-4769-8a46-384b4126bb8d',
    name: 'S:t Görans Trafikskola',
    city: 'Stockholm',
    email: 'info@trafikskolan.net',
    bio: 'Trafikskola i Stockholm. Adress: Lindhagensplan 45, 112 43. Mer info: https://www.trafikskolan.net',
    website: 'https://www.trafikskolan.net',
    expectPublishedLesson: true,
  },
  {
    id: '2c67f2f1-54e3-496f-91f9-d9cfce60338e',
    name: 'Södermalms Trafikskola AB',
    city: 'Stockholm',
    email: 'info@sodermalmstrafikskola.com',
    bio: 'Trafikskola i Stockholm. Adress: Östgötagatan 48 A, 116 64. Mer info: https://sodermalmstrafikskola.com',
    website: 'https://sodermalmstrafikskola.com',
    expectPublishedLesson: true,
  },
  {
    id: 'b1a91214-6189-4ba1-9991-5a34639c12f4',
    name: 'Trafiko',
    city: 'Stockholm',
    email: 'hej@trafiko.se',
    bio: 'Trafikskola i Stockholm. Mer info: https://trafiko.se',
    website: 'https://trafiko.se',
    expectPublishedLesson: true,
  },
];
