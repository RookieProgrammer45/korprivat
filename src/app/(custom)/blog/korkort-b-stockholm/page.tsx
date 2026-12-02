import type { Metadata } from 'next';
import Link from 'next/link';
import { ExpatMoverGuide } from '@/components/custom/expat-mover-guide';
import { Button } from '@/components/ui/button';
import { absoluteUrl, swedishCanonicalAlternates } from '@/lib/seo/alternates';
import { siteName } from '@/lib/site';

const path = '/blog/korkort-b-stockholm';
const TITLE = 'Körkort B i Stockholm: trafikskola, körlektion, kunskapsprov och körprov';
const DESCRIPTION =
  'Körkort B i Stockholm: körkortstillstånd, körlektion hos en trafikskola, riskutbildning, kunskapsprov och körprov. Jämför publicerat pris utan elevavgift.';
const PUBLISHED = '2026-12-02';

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
const TRAFIKVERKET_CITY =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/stockholm-city-teoriprov/';
const TRAFIKVERKET_FARSTA =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/stockholm-farsta-korprov-bil-taxi/';
const TRAFIKVERKET_JARFALLA =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/stockholm-jarfalla-teoriprov-korprov-bil-taxi/';
const TRAFIKVERKET_SODERTALJE =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/stockholm-sodertalje-teoriprov-korprov-bil-taxi/';
const TRAFIKVERKET_VASBY =
  'https://www.trafikverket.se/om-oss/kontakta-oss/vara-forarprovskontor/upplands-vasby/';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'körkort B',
    'Stockholm',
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

export default function KorkortBStockholmPage() {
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
      'körkort B, Stockholm, trafikskola, körlektion, körkortstillstånd, övningskörning, riskutbildning, kunskapsprov, körprov',
    author: { '@type': 'Organization', name: siteName, url: absoluteUrl('/') },
    publisher: { '@type': 'Organization', name: siteName, url: absoluteUrl('/') },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };

  return (
    <main className="container-page section">
      <article className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="grid gap-4">
          <p className="text-eyebrow">Guide · Stockholm</p>
          <h1 className="font-display text-h1 leading-tight tracking-tight text-balance">
            {TITLE}
          </h1>
          <p className="text-body-lg text-muted-foreground">{DESCRIPTION}</p>
          <p className="text-small text-muted-foreground">Av {siteName} · 2 december 2026</p>
        </header>
        <ExpatMoverGuide lang="sv" />
        <div className="surface-panel grid gap-8 rounded-xl border border-border p-6 text-body leading-relaxed sm:p-10">
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Körkort B i Stockholm följer samma regler i hela Sverige
            </h2>
            <p>
              Med behörighet B får du köra personbil och lätt lastbil med en totalvikt på högst 3
              500 kg. Reglerna är nationella. De är desamma i Stockholm, i Göteborg och i resten av
              landet. Transportstyrelsen skriver att du behöver ett giltigt körkortstillstånd, vara
              permanent bosatt i Sverige eller ha studerat här i minst sex månader, ha fyllt 18 år,
              ha en giltig riskutbildning för personbil, ha godkänt kunskapsprov och körprov, och
              inte ha ett körkort från ett annat EES-land.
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
              i Stockholmsområdet, och hur du jämför en trafikskola i Stockholm. Samma typ av guide
              finns för{' '}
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
              Körlektion hos en trafikskola i Stockholm
            </h2>
            <p>
              En körlektion är undervisning hos en trafikskola eller annan utbildare. Varken
              Transportstyrelsen eller Trafikverket sätter ett antal körlektioner som du måste köpa
              för körkort B. Hur många lektioner som behövs, vilken bil skolan använder och vilka
              tider som finns är frågor till skolan.
            </p>
            <p>
              Annonsens ort är skolans publicerade ort. En skola som skriver Stockholm är inte samma
              sak som ett förarprovskontor, och en annons är inte ett myndighetsgodkännande. Vill du
              se om en utbildare har tillstånd att bedriva förarutbildning använder du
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
              . En körlektion hos en trafikskola i Stockholm ersätter inte riskutbildningen.
              Motorcykelns riskutbildning gäller inte för personbil.
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Kunskapsprov och körprov för den som bor i Stockholm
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
              Kontorssidorna som publicerar en besöksadress i Stockholmsområdet är Stockholm City,
              Farsta, Järfälla, Södertälje och Upplands Väsby. Listan över kontor finns på sidan{' '}
              <a className="underline underline-offset-4" href={TRAFIKVERKET_KONTOR}>
                förarprovskontor
              </a>
              . Öppettiderna på de sidorna gäller fotografering vid körkortsförnyelse.
              Provverksamhet kan pågå utanför de tiderna. Kunskapsprovet bokas på ett kontor som tar
              emot teoriprov. Körprovet för bil bokas på ett kontor som tar emot körprov bil. Läs
              bekräftelsen från bokningen innan du åker, och använd inte en adress från en karta som
              Trafikverket inte har publicerat.
            </p>
            <p>
              <a className="underline underline-offset-4" href={TRAFIKVERKET_CITY}>
                Kontoret i Stockholm City
              </a>{' '}
              tar emot teoriprov. Sidan listar inte körprov bil. Besöksadressen är Västra
              Järnvägsgatan 7. Öppettiderna gäller fotografering vid körkortsförnyelse: måndag
              08.00–18.30, tisdag och onsdag 08.00–16.30, torsdag 08.45–16.30 och fredag
              08.00–16.30. När sidan lästes den 2 december 2026 stod det att den uppdaterades dagen
              innan. Samma sida säger att kontoret är öppet 08.00–15.00 onsdagen den 23 december och
              onsdagen den 30 december.
            </p>
            <p>
              <a className="underline underline-offset-4" href={TRAFIKVERKET_FARSTA}>
                Kontoret i Farsta
              </a>{' '}
              tar emot körprov bil och taxi. Sidan listar inte teoriprov. Besöksadressen är
              Fryksdalsbacken 20. Öppettiderna gäller fotografering vid körkortsförnyelse: måndag
              08.00–18.00, tisdag till torsdag 08.00–16.30 och fredag 08.00–15.00.
            </p>
            <p>
              <a className="underline underline-offset-4" href={TRAFIKVERKET_JARFALLA}>
                Kontoret i Järfälla
              </a>{' '}
              tar emot teoriprov, körprov bil och taxi. Besöksadressen är Datavägen 6. Öppettiderna
              gäller fotografering vid körkortsförnyelse: måndag 08.00–18.00, tisdag till torsdag
              08.00–16.30 och fredag 08.00–15.00. Sidan, senast uppdaterad 2 oktober 2026, säger att
              kontoret stänger klockan 16.00 tisdagen den 6 oktober. Det datumet är passerat den 2
              december 2026.
            </p>
            <p>
              <a className="underline underline-offset-4" href={TRAFIKVERKET_SODERTALJE}>
                Kontoret i Södertälje
              </a>{' '}
              tar emot teoriprov, körprov bil och taxi. Besöksadressen är Svalängsvägen 4.
              Öppettiderna gäller fotografering vid körkortsförnyelse: måndag 08.00–18.00, tisdag
              till torsdag 08.00–16.30 och fredag 08.00–15.00.
            </p>
            <p>
              <a className="underline underline-offset-4" href={TRAFIKVERKET_VASBY}>
                Kontoret i Upplands Väsby
              </a>{' '}
              tar emot teoriprov, körprov bil och taxi. Besöksadressen är Johanneslundsvägen 2.
              Öppettiderna gäller fotografering vid körkortsförnyelse: måndag 08.00–18.00, tisdag
              till torsdag 08.00–16.30 och fredag 08.00–15.00.
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-h2 leading-tight">
              Körkort från USA, Frankrike, Spanien, Norden, Australien eller Brasilien
            </h2>
            <p>
              Bor du i Stockholm och ska ta körkort B i Sverige är utbildningen och proven desamma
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
            <h2 className="font-display text-h2 leading-tight">Jämför trafikskolor i Stockholm</h2>
            <p>
              Välj en skola du faktiskt kan ta dig till. Jämför körkort B, publicerat pris, språk
              och hur skolan beskriver körlektionerna. Kontakta skolan och fråga vad de behöver se
              innan första körlektionen. Provtiden bokar du hos Trafikverket när körkortstillstånd,
              riskutbildning och övriga villkor är uppfyllda.
            </p>
            <ol className="ml-6 list-decimal space-y-2">
              <li>Skaffa körkortstillstånd grupp 1 innan första körlektionen på väg.</li>
              <li>Öppna trafikskolor i Stockholm och filtrera på körkort B.</li>
              <li>Jämför skolans publicerade pris. DriveLinkUp lägger inte på en elevavgift.</li>
              <li>
                Kontrollera tillståndet hos Transportstyrelsen om du vill veta att skolan får
                bedriva förarutbildning.
              </li>
              <li>Kontakta skolan. Boka kunskapsprov och körprov hos Trafikverket.</li>
            </ol>
            <p>
              Börja med{' '}
              <Link className="underline underline-offset-4" href="/locations/se/stockholm">
                trafikskolor i Stockholm
              </Link>
              . Samma katalog har{' '}
              <Link className="underline underline-offset-4" href="/locations/se/sodertalje">
                Södertälje
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/solna">
                Solna
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/nacka">
                Nacka
              </Link>
              ,{' '}
              <Link className="underline underline-offset-4" href="/locations/se/huddinge">
                Huddinge
              </Link>{' '}
              och{' '}
              <Link className="underline underline-offset-4" href="/locations/se/haninge">
                Haninge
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
              Checklista för körkort B i Stockholm
            </h2>
            <ul className="ml-6 list-disc space-y-2">
              <li>Giltigt körkortstillstånd grupp 1 innan övningskörning och innan provbokning.</li>
              <li>Rätt ålder för fordonet: personbil från 16 år, körkortet från 18 år.</li>
              <li>Körlektion hos en trafikskola kräver ingen egen handledare.</li>
              <li>
                Riskutbildningens båda delar ska vara giltiga på kunskapsprovet och körprovet.
              </li>
              <li>
                Kunskapsprov och körprov hos Trafikverket. City tar emot teoriprov. Farsta tar emot
                körprov bil och listar inte teoriprov.
              </li>
              <li>
                Publicerade adresser: City Västra Järnvägsgatan 7, Farsta Fryksdalsbacken 20,
                Järfälla Datavägen 6, Södertälje Svalängsvägen 4 och Upplands Väsby
                Johanneslundsvägen 2.
              </li>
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
              <Link href="/locations/se/stockholm">Jämför trafikskolor i Stockholm</Link>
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
