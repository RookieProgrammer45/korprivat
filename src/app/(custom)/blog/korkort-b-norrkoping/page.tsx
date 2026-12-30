import type { Metadata } from 'next';
import Link from 'next/link';
import { ExpatMoverGuide } from '@/components/custom/expat-mover-guide';
import { Button } from '@/components/ui/button';
import { absoluteUrl, swedishCanonicalAlternates } from '@/lib/seo/alternates';
import { siteName } from '@/lib/site';

const path = '/blog/korkort-b-norrkoping';
const TITLE = 'Körkort B i Norrköping: trafikskola, körlektion, kunskapsprov och körprov';
const DESCRIPTION =
  'Körkort B i Norrköping: körkortstillstånd, körlektion hos en trafikskola, riskutbildning, kunskapsprov och körprov. Jämför publicerat pris utan elevavgift.';
const PUBLISHED = '2026-12-30';

const TRANSPORTSTYRELSEN_B =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/ta-korkort/valj-behorighet/personbil-och-latt-lastbil/b-personbil-och-latt-lastbil/';
const TRANSPORTSTYRELSEN_OVNING =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/ta-korkort/handledarskap-och-ovningskorning/ovningskora/';
const TRANSPORTSTYRELSEN_RISK =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/ta-korkort/riskutbildning/riskutbildning-bil/';
const TRANSPORTSTYRELSEN_SKOLA =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/foretag/forarutbildning-och-kunskapsprov/tillstand/driva-trafikskola/';
const TRANSPORTSTYRELSEN_SOK =
  'https://www.transportstyrelsen.se/e-tjanster-inom-vagtrafik/?eservice=utbildareochprovanordnare-sok&tab=korkort';
const TRANSPORTSTYRELSEN_UTLAND =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/har-korkort/utlandska-korkort/';
const TRANSPORTSTYRELSEN_EES =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/har-korkort/utlandska-korkort/korkort-fran-lander-inom-ees/';
const TRANSPORTSTYRELSEN_UTANFOR =
  'https://www.transportstyrelsen.se/sv/vagtrafik/korkort/har-korkort/utlandska-korkort/korkort-fran-lander-utanfor-ees/';
const TRAFIKVERKET_B = 'https://www.trafikverket.se/korkort/ta-korkort/personbil-och-latt-lastbil/';
const TRAFIKVERKET_BOKA = 'https://www.trafikverket.se/korkort/boka-betala-och-avboka-prov/';
const TRAFIKVERKET_KONTOR =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/';
const TRAFIKVERKET_NORRKOPING =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/norrkoping-teoriprov-korprov-bil-taxi/';
const TRAFIKVERKET_LINKOPING =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/linkoping-teoriprov-korprov-bil-taxi/';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'körkort B',
    'Norrköping',
    'trafikskola',
    'körlektion',
    'körkortstillstånd',
    'övningskörning',
    'riskutbildning',
    'kunskapsprov',
    'körprov',
  ],
  alternates: swedishCanonicalAlternates(path),
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'article',
    url: absoluteUrl(path),
    publishedTime: PUBLISHED,
  },
};

export default function KorkortBNorrkopingPage() {
  const url = absoluteUrl(path);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: TITLE,
    description: DESCRIPTION,
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
    inLanguage: 'sv-SE',
    keywords:
      'körkort B, Norrköping, trafikskola, körlektion, körkortstillstånd, övningskörning, riskutbildning, kunskapsprov, körprov',
    author: { '@type': 'Organization', name: siteName, url: absoluteUrl('/') },
    publisher: { '@type': 'Organization', name: siteName, url: absoluteUrl('/') },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };

  return (
    <main className="container-page section">
      <article className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="grid gap-4">
          <p className="text-eyebrow">Guide · Norrköping</p>
          <h1 className="font-display text-h1 leading-tight tracking-tight text-balance">
            {TITLE}
          </h1>
          <p className="text-body-lg text-muted-foreground">{DESCRIPTION}</p>
          <p className="text-small text-muted-foreground">Av {siteName} · 30 december 2026</p>
        </header>
        <ExpatMoverGuide lang="sv" />
        <div className="surface-panel grid gap-8 rounded-xl border border-border p-6 text-body leading-relaxed sm:p-10">
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Körkort B i Norrköping följer samma regler i hela Sverige
            </h2>
            <p>
              Med behörighet B får du köra personbil och lätt lastbil med en totalvikt på högst 3
              500 kg. Reglerna är nationella. De är desamma i Norrköping, i Linköping och i resten
              av landet. Transportstyrelsen skriver att du behöver ett giltigt körkortstillstånd,
              vara permanent bosatt i Sverige eller ha studerat här i minst sex månader, ha fyllt 18
              år, ha en giltig riskutbildning för personbil, ha godkänt kunskapsprov och körprov,
              och inte ha ett körkort från ett annat EES-land.
            </p>
            <p>
              Kraven står på sidan om{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_B}>
                behörighet B
              </a>
              . Hela kedjan, utan en särskild stad, finns i{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-steg-for-steg">
                guiden om körkort B
              </Link>
              . Den här texten säger vilka förarprovskontor Trafikverket publicerar med besöksadress
              i Östergötland, och hur du jämför en trafikskola i Norrköping. Samma typ av guide
              finns för{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-linkoping">
                körkort B i Linköping
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-vasteras">
                körkort B i Västerås
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-uppsala">
                körkort B i Uppsala
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-stockholm">
                körkort B i Stockholm
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-goteborg">
                körkort B i Göteborg
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-malmo">
                körkort B i Malmö
              </Link>{' '}
              och{' '}
              <Link className="underline underline-offset-4" href="/blog/korkort-b-lund">
                körkort B i Lund
              </Link>
              .
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Körkortstillstånd innan övningskörning och körlektion
            </h2>
            <p>
              För att övningsköra för behörighet B ska du ha körkortstillstånd för grupp 1. Ska du
              bara övningsköra hos en trafikskola eller annan utbildare räcker tillståndet. Privat
              övningskörning kräver dessutom en godkänd handledare. Åldern beror på fordonet:
              personbil från 16 år, lätt lastbil och lätt släp från 17 år och 6 månader.
            </p>
            <p>
              Ansökan, hälsodeklaration, synintyg och de fem årens giltighet står i{' '}
              <Link
                className="underline underline-offset-4"
                href="/blog/korkortstillstand-korkort-b"
              >
                guiden om körkortstillstånd
              </Link>
              . Trafikverket skriver att det inte går att boka prov utan ett körkortstillstånd.
              Avgifter för proven publicerar Trafikverket. Priset på en körlektion är ett annat
              belopp: det skolan själv har publicerat.
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Körlektion hos en trafikskola i Norrköping
            </h2>
            <p>
              En körlektion är undervisning hos en trafikskola eller annan utbildare. Varken
              Transportstyrelsen eller Trafikverket sätter ett antal körlektioner som du måste köpa
              för körkort B. Hur många lektioner som behövs, vilken bil skolan använder och vilka
              tider som finns är frågor till skolan.
            </p>
            <p>
              Annonsens ort är skolans publicerade ort. En skola som skriver Norrköping är inte
              samma sak som ett förarprovskontor, och en annons är inte ett myndighetsgodkännande.
              Vill du se om en utbildare har tillstånd att bedriva förarutbildning använder du
              Transportstyrelsens uppgifter om att{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_SKOLA}>
                driva trafikskola
              </a>{' '}
              och e-tjänsten{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_SOK}>
                sök utbildare och provanordnare
              </a>
              . Vad som skiljer en körlektion från proven står i{' '}
              <Link className="underline underline-offset-4" href="/blog/korlektion-korkort-b">
                guiden om körlektion
              </Link>
              .
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Handledare är privat övningskörning, inte en trafikskola
            </h2>
            <p>
              Handledare är en separat väg för privat övningskörning. Det är inte en skolannons och
              inte något du bokar som en körlektion. När ni övningskör privat ska handledaren ha med
              sig handledarbeviset, den grönvita skylten ÖVNINGSKÖR ska vara väl synlig bakifrån,
              och handledaren är ansvarig och räknas som förare. Det står på sidan om{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_B}>
                behörighet B
              </a>{' '}
              och på sidan om{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_OVNING}>
                övningskörning
              </a>
              .
            </p>
            <p>
              Skillnaden mellan vägarna finns i{' '}
              <Link
                className="underline underline-offset-4"
                href="/blog/trafikskola-eller-handledare"
              >
                guiden om trafikskola eller handledare
              </Link>{' '}
              och på{' '}
              <Link
                className="underline underline-offset-4"
                href="/blog/handledare-ovningskorning-sverige"
              >
                sidan om handledare
              </Link>
              .
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Riskutbildning innan kunskapsprov och körprov
            </h2>
            <p>
              Transportstyrelsen skriver att du måste göra en riskutbildning innan förarprovet,
              alltså både kunskapsprov och körprov, för behörighet B. Del 1 handlar om alkohol och
              droger, trötthet i trafiken och andra riskfyllda beteenden. Del 2 handlar bland annat
              om hastighet, säkerhet och körning vid olika väg- och väderförhållanden, och halkbana
              ingår. Utbildningen gäller till den dag du tar körkortet eller i högst fem år.
              Trafikverket kräver dessutom att båda delarna är gjorda och giltiga när du kommer till
              kunskapsprovet. Vem som anmäler dig står i{' '}
              <Link className="underline underline-offset-4" href="/blog/riskutbildning-korkort-b">
                guiden om riskutbildning
              </Link>{' '}
              och på Transportstyrelsens sida om{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_RISK}>
                riskutbildning för bil
              </a>
              . En körlektion hos en trafikskola i Norrköping ersätter inte riskutbildningen.
              Motorcykelns riskutbildning gäller inte för personbil.
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Kunskapsprov och körprov för den som bor i Norrköping
            </h2>
            <p>
              Kunskapsprovet och körprovet bokar och betalar du hos Trafikverket, inte hos
              DriveLinkUp. Provet är detsamma oavsett kontor. På kunskapsprovet för behörighet B
              ingår 70 frågor, 52 poäng räcker för godkänt, provtiden är 50 minuter och högst 65
              poäng kan räknas eftersom 5 frågor är testfrågor. Du fotograferas före provet och ska
              komma minst 30 minuter innan, med en giltig id-handling. Är du under 18 år när du
              bokar ska provet vara betalt senast 25 timmar före start. Du kan bara göra ett prov
              per dag för samma behörighet. Körprovet börjar med en säkerhetskontroll och fortsätter
              i stadstrafik och på landsväg. Gör du körprovet i en automatväxlad bil får körkortet
              villkor 78, som begränsar behörigheten till automatväxlade bilar.
            </p>
            <p>
              Detaljerna står på Trafikverkets sida om{' '}
              <a className="underline underline-offset-4" href={TRAFIKVERKET_B}>
                personbil och lätt lastbil
              </a>
              , i{' '}
              <Link className="underline underline-offset-4" href="/blog/kunskapsprov-korkort-b">
                guiden om kunskapsprovet
              </Link>{' '}
              och i{' '}
              <Link className="underline underline-offset-4" href="/blog/korprov-korkort-b">
                guiden om körprovet
              </Link>
              . Bokning, betalning och avbokning senast 24 timmar före provtiden står på sidan om
              att{' '}
              <a className="underline underline-offset-4" href={TRAFIKVERKET_BOKA}>
                boka, betala och avboka prov
              </a>
              . Vilken tid som går att boka ser du i den tjänsten. Avgiften publicerar Trafikverket.
            </p>
            <p>
              Kontorssidan som publicerar en besöksadress i Norrköping är{' '}
              <a className="underline underline-offset-4" href={TRAFIKVERKET_NORRKOPING}>
                kontoret i Norrköping
              </a>
              . Listan över kontor finns på sidan{' '}
              <a className="underline underline-offset-4" href={TRAFIKVERKET_KONTOR}>
                förarprovskontor
              </a>
              . Öppettiderna på kontorssidan gäller fotografering vid körkortsförnyelse.
              Provverksamhet kan pågå utanför de tiderna. Kunskapsprovet bokas på ett kontor som tar
              emot teoriprov. Körprovet för bil bokas på ett kontor som tar emot körprov bil. Läs
              bekräftelsen från bokningen innan du åker, och använd inte en adress från en karta som
              Trafikverket inte har publicerat.
            </p>
            <p>
              Kontoret i Norrköping tar emot teoriprov, körprov bil och taxi. Besöksadressen är
              Sprängstensgatan 1. Öppettiderna gäller fotografering vid körkortsförnyelse: måndag
              08.00–18.00, tisdag till torsdag 08.00–16.30 och fredag 08.00–15.00. När sidan lästes
              den 30 december 2026 stod det att den uppdaterades den 7 oktober 2026. Samma sida
              säger att receptionen stänger klockan 13.30 onsdagen den 30 december, och att
              provverksamhet pågår utanför de tiderna.
            </p>
            <p>
              I Östergötland publicerar Trafikverket också{' '}
              <a className="underline underline-offset-4" href={TRAFIKVERKET_LINKOPING}>
                kontoret i Linköping
              </a>
              , med besöksadress Gelbgjutaregatan 2D. Den sidan tar upp teoriprov, körprov bil och
              taxi. Öppettiderna för fotografering är desamma som i Norrköping: måndag 08.00–18.00,
              tisdag till torsdag 08.00–16.30 och fredag 08.00–15.00. Sidan uppdaterades den 2
              januari 2026. Den sidan säger att kontoret stänger klockan 15.00 onsdagen den 23
              december och onsdagen den 30 december.
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Körkort från USA, Frankrike, Spanien, Norden, Australien eller Brasilien
            </h2>
            <p>
              Bor du i Norrköping och ska ta körkort B i Sverige är utbildningen och proven desamma
              oavsett om du har lärt dig köra i USA, Frankrike, Spanien, övriga Europa, Norden,
              Australien eller Brasilien. Saknar du körkort är körkortstillstånd grupp 1 första
              steget. Katalogen kan också visa annonser i de länderna. En annons där är skolans
              publicerade uppgifter för den orten. Den ersätter inte Transportstyrelsens regler för
              ett svenskt körkort B, och den är inte ett godkännande från det landets myndighet.
            </p>
            <p>
              Har du redan körkort från Frankrike, Spanien eller ett annat EES-land, däribland
              Danmark, Norge, Finland och Island, tar du inte ett nytt svenskt körkort B.
              Transportstyrelsen skriver att vägen då är ett utbyte, om körkortet är giltigt och du
              är permanent bosatt i Sverige. Ett EES-körkort som från början kommer från ett land
              utanför EES har extra villkor: minst fem års giltigt EES-körkort innan du blev
              permanent bosatt i Sverige, ett ursprungligt körkort från Färöarna, Förenade
              kungariket, Japan eller Schweiz, eller ett körkort utfärdat efter ett godkänt
              förarprov i en EES-stat. De står på sidan om{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_EES}>
                körkort inom EES
              </a>
              .
            </p>
            <p>
              Körkort från länder utanför EES byts i regel inte ut. Undantagen som
              Transportstyrelsen anger är Förenade kungariket, Färöarna, Schweiz och Japan. Ett
              körkort utanför EES slutar i regel gälla i Sverige ett år från den dag du blev
              folkbokförd här. Kort från Förenade kungariket och Färöarna kan fortfarande användas
              efter det året. Det träffar bland annat körkort från USA, Australien och Brasilien.
              Europa är inte ett enda regelverk: Frankrike och Spanien ligger inom EES, medan
              Förenade kungariket ligger utanför och hör till undantagen som kan bytas ut. När
              kortet inte längre gäller i Sverige är vägen till körkort B densamma som för den som
              tar kortet första gången. Villkoren står på sidorna om{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_UTLAND}>
                utländska körkort
              </a>{' '}
              och{' '}
              <a className="underline underline-offset-4" href={TRANSPORTSTYRELSEN_UTANFOR}>
                länder utanför EES
              </a>
              . På engelska finns{' '}
              <Link
                className="underline underline-offset-4"
                href="/blog/swedish-drivers-license-expat-stockholm"
              >
                en guide för expats i Stockholm
              </Link>
              . Avgifter för utbyte och prov publicerar myndigheterna, inte den här guiden.
              Körkortsreglerna i USA, Frankrike, Spanien, övriga Europa, Norden, Australien och
              Brasilien står hos det landets myndighet.
            </p>
            <p>
              DriveLinkUp är en katalog. Det är gratis att jämföra, och det finns ingen elevavgift.
              Priset på en annons är skolans publicerade pris. En annons är inte ett godkännande
              från Transportstyrelsen, Trafikverket eller från myndigheten i ett annat land. I
              katalogen kan du öppna ortssidorna för{' '}
              <Link className="underline underline-offset-4" href="/locations/us">
                USA
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/fr">
                Frankrike
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/es">
                Spanien
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/au">
                Australien
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/br">
                Brasilien
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/no">
                Norge
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/dk">
                Danmark
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/fi">
                Finland
              </Link>{' '}
              och{' '}
              <Link className="underline underline-offset-4" href="/locations/is">
                Island
              </Link>
              , eller{' '}
              <Link className="underline underline-offset-4" href="/locations">
                alla orter
              </Link>
              . Hur ett publicerat pris ska läsas står i{' '}
              <Link className="underline underline-offset-4" href="/blog/kostnad-korkort-sverige">
                guiden om kostnad
              </Link>
              .
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">Jämför trafikskolor i Norrköping</h2>
            <p>
              Välj en skola du faktiskt kan ta dig till. Jämför körkort B, publicerat pris, språk
              och hur skolan beskriver körlektionerna. Kontakta skolan och fråga vad de behöver se
              innan första körlektionen. Provtiden bokar du hos Trafikverket när körkortstillstånd,
              riskutbildning och övriga villkor är uppfyllda.
            </p>
            <ol className="ml-6 list-decimal space-y-2">
              <li>Skaffa körkortstillstånd grupp 1 innan första körlektionen på väg.</li>
              <li>Öppna trafikskolor i Norrköping och filtrera på körkort B.</li>
              <li>Jämför skolans publicerade pris. DriveLinkUp lägger inte på en elevavgift.</li>
              <li>
                Kontrollera tillståndet hos Transportstyrelsen om du vill veta att skolan får
                bedriva förarutbildning.
              </li>
              <li>Kontakta skolan. Boka kunskapsprov och körprov hos Trafikverket.</li>
            </ol>
            <p>
              Börja med{' '}
              <Link className="underline underline-offset-4" href="/locations/se/norrkoping">
                trafikskolor i Norrköping
              </Link>
              . Samma katalog har{' '}
              <Link className="underline underline-offset-4" href="/locations/se/ostergotland">
                Östergötland
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/linkoping">
                Linköping
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/jonkoping">
                Jönköping
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/orebro">
                Örebro
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/vasteras">
                Västerås
              </Link>{' '}
              och{' '}
              <Link className="underline underline-offset-4" href="/locations/se/stockholm">
                Stockholm
              </Link>
              , plus{' '}
              <Link className="underline underline-offset-4" href="/locations/se/goteborg">
                Göteborg
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/malmo">
                Malmö
              </Link>{' '}
              och{' '}
              <Link className="underline underline-offset-4" href="/locations/se/lund">
                Lund
              </Link>
              , och{' '}
              <Link className="underline underline-offset-4" href="/locations/se">
                hela Sverige
              </Link>
              . Hur priset visas förklaras på{' '}
              <Link className="underline underline-offset-4" href="/pricing">
                prissidan
              </Link>
              .
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Checklista för körkort B i Norrköping
            </h2>
            <ul className="ml-6 list-disc space-y-2">
              <li>Giltigt körkortstillstånd grupp 1 innan övningskörning och innan provbokning.</li>
              <li>Rätt ålder för fordonet: personbil från 16 år, körkortet från 18 år.</li>
              <li>Körlektion hos en trafikskola kräver ingen egen handledare.</li>
              <li>
                Riskutbildningens båda delar ska vara giltiga på kunskapsprovet och körprovet.
              </li>
              <li>
                Kunskapsprov och körprov hos Trafikverket. Kontoret i Norrköping tar emot teoriprov,
                körprov bil och taxi.
              </li>
              <li>Publicerad adress: Sprängstensgatan 1.</li>
              <li>Läs kontorets sida och bokningsbekräftelsen före provdagen.</li>
              <li>Giltig id-handling och minst 30 minuter före kunskapsprovet.</li>
              <li>
                Priset du jämför är skolans publicerade pris. Det är gratis att jämföra, och
                DriveLinkUp lägger inte på en elevavgift.
              </li>
            </ul>
            <p>
              Juridiska detaljer och avgifter finns hos Transportstyrelsen och Trafikverket. Fler
              svar om katalogen finns i{' '}
              <Link className="underline underline-offset-4" href="/faq">
                vanliga frågor
              </Link>
              .
            </p>
          </section>
          <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row">
            <Button asChild>
              <Link href="/locations/se/norrkoping">Jämför trafikskolor i Norrköping</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/blog">Fler guider</Link>
            </Button>
          </div>
        </div>
      </article>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </main>
  );
}
