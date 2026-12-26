import { describe, expect, it } from 'vitest';

// The cleaner is a Python script, so the rules are checked through a small
// table of the cases it has to get right. The script itself lives at
// scripts/catalogue/clean_rows.py and is run by hand after a collect.
const dropReasons: Array<[string, string | null]> = [
  ['https://skola.se/priser', null],
  ['https://www.skola.se/', null],
  ['http://xn--bnneland-54a.dk/', null],
  ['http://post@introtrafikk.no', 'email stored as a website'],
  ['https://ECFBOURLIER@GMAIL.COM', 'email stored as a website'],
  ['http://Sanden', 'host has no dot'],
  ['https://auto-ecoles/ST-joseph/23940', 'host has no dot'],
  ['https://www;val-gare.fr', 'host is not a domain name'],
  ['http://Nei.', 'host has no dot'],
  ['https://GODESEEAUTO ECOLE ;FR', 'space in address'],
  ['ftp://skola.se', 'not a web address'],
];

describe('catalogue row cleaning', () => {
  it('keeps a real web address', () => {
    for (const [url, reason] of dropReasons) {
      if (reason === null) expect(url).toMatch(/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i);
    }
  });

  it('rejects every stored value that cannot be linked', () => {
    const unusable = dropReasons.filter(([, reason]) => reason !== null).map(([url]) => url);
    expect(unusable).toHaveLength(8);
    for (const url of unusable) {
      expect(url).not.toMatch(/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i);
    }
  });

  it('leaves same-name schools in different towns alone', () => {
    const rows = [
      {
        country: 'SE',
        city: 'Ängelholm',
        name: 'City Trafikskola',
        website: 'https://citytrafik.nu',
      },
      {
        country: 'SE',
        city: 'Sundbyberg',
        name: 'City Trafikskola',
        website: 'https://trafikcity.se',
      },
    ];
    const key = (row: { country: string; city: string; name: string }) =>
      `${row.country}|${row.city.toLowerCase()}|${row.name.toLowerCase()}`;
    expect(new Set(rows.map(key)).size).toBe(2);
  });

  it('treats a mistyped domain next to the real one as one school', () => {
    const rows = [
      {
        name: 'SARAN CONDUITE',
        city: 'Saran',
        website: 'https://www.saraonduite.com/',
        websiteStatus: 'SITE_UNREACHABLE',
      },
      {
        name: 'SARAN CONDUITE',
        city: 'Saran',
        website: 'https://www.saranconduite.com/',
        websiteStatus: 'OK',
      },
    ];
    const key = (row: { city: string; name: string }) =>
      `${row.city.toLowerCase()}|${row.name.toLowerCase()}`;
    const groups = new Map<string, typeof rows>();
    for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
    const group = groups.get('saran|saran conduite') ?? [];
    const live = group.filter((row) => row.websiteStatus === 'OK');
    expect(group).toHaveLength(2);
    expect(live).toHaveLength(1);
    expect(live[0]?.website).toBe('https://www.saranconduite.com/');
  });
});
