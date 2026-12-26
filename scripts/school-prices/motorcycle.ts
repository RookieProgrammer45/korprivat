// Motorcycle (category A) training as stated on a school's own website.
// A school is recorded only with the sentence that says so and its page.

export type Motorcycle = { evidence: string; sourceUrl: string };

type Page = { url: string; text: string };

export const MOTORCYCLE_LINK =
  /motorcykel|(^|[^a-zåäö0-9])mc([^a-zåäö0-9]|$)|mc-?(k[öo]rkort|utbildning|kurs|lektion)|\ba[12]?-(k[öo]rkort|beh[öo]righet)/i;

const VEHICLE = '(?:motorcykel|mc)';
const TRAINING =
  '(?:k[öo]rkort|kort|k[öo]rlektion(?:er)?|lektion(?:er)?|utbildning(?:ar)?|kurs(?:er)?|intensivkurs(?:er)?|paket)';

const STATEMENTS = [
  new RegExp(`(?<![a-zåäö0-9])${VEHICLE}[\\s-]*${TRAINING}(?![a-zåäö])`, 'i'),
  new RegExp(
    `(?<![a-zåäö])${TRAINING}\\s*(?:(?:för|på|med|till|i)\\s+|[-–:(]\\s*)?${VEHICLE}(?![a-zåäö0-9])`,
    'i',
  ),
  // "körkortsutbildning för personbil och MC", "Vi utbildar på A1, A2 & A"
  new RegExp(
    `(?<![a-zåäö])(?:utbildar|erbjuder|körkortsutbildning|körkortstyper|kurspriser)[^.]{0,90}?(?<![a-zåäö0-9])${VEHICLE}(?![a-zåäö0-9-])`,
    'i',
  ),
  /[Uu]tbildar (?:på|för|i|till) (?:[A-Z0-9, &/]+)?A[12]?(?=[\s,&/.-])/,
];

// Risk courses and theory are sold by schools that do not teach riding.
const NOT_TRAINING =
  /risk|halk|teori|kunskapsprov|frågor|bok|hyr|försäkring|verkstad|parkering|(?<![a-zåäö])(inte|ej|inga|ingen|slutat|upphört)(?![a-zåäö])/i;
const RISK_SITE = /risk|halk/i;
const LESSON = /körlektion|övningskör|körprov|manöverkör/i;

function decoded(url: string): string {
  try {
    return decodeURIComponent(url);
  } catch {
    return url;
  }
}

function statementOn(page: Page): string | null {
  for (const raw of page.text.split(/\n|(?<=[.!?])\s+/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    for (const pattern of STATEMENTS) {
      const match = pattern.exec(line);
      if (!match) continue;
      const start = Math.max(0, match.index - 60);
      const evidence = line.slice(start, match.index + match[0].length + 60).trim();
      if (!NOT_TRAINING.test(evidence)) return evidence;
    }
  }
  return null;
}

export function motorcycleFromPages(pages: Page[]): Motorcycle | null {
  const own = pages.filter((page) => !RISK_SITE.test(decoded(page.url)));
  for (const page of own) {
    const evidence = statementOn(page);
    if (evidence) return { evidence, sourceUrl: page.url };
  }
  // The school's own motorcycle page that describes riding lessons or the test.
  for (const page of own) {
    const { pathname } = new URL(page.url);
    if (!MOTORCYCLE_LINK.test(decoded(pathname)) || !/motorcykel|\bmc\b/i.test(page.text)) continue;
    const line = page.text.split('\n').find((text) => LESSON.test(text) && !/risk/i.test(text));
    if (line)
      return { evidence: line.replace(/\s+/g, ' ').trim().slice(0, 160), sourceUrl: page.url };
  }
  return null;
}
