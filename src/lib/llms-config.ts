// framework-owned). Applied only when the deploy is indexable (SEO_INDEXABLE).
//
// The SHAPE (types) is framework-owned in src/lib/llms.ts; here you declare the
// VALUE. The `## Pages` list is generated for you from the public
// routes in src/lib/nav.ts + src/lib/seo-routes.ts — enrich it here with an
// intro, per-page descriptions, extra curated sections, and an `## Optional`
// section. Example:
//
//   export const llmsConfig: LlmsConfig = {
//     intro: 'Acme helps teams ship faster with a hosted CI pipeline.',
//     pageDescriptions: {
//       '/': 'Product overview and sign-up.',
//       '/pricing': 'Plans, limits, and pricing.',
//     },
//     sections: [
//       {
//         title: 'Docs',
//         links: [
//           { label: 'API reference', href: '/docs/api', description: 'REST endpoints.' },
//           { label: 'Status', href: 'https://status.acme.com' }, // external URL, kept as-is
//         ],
//       },
//     ],
//     optional: [{ label: 'Changelog', href: '/changelog' }],
//   };
import type { LlmsConfig } from '@/lib/llms';

export const llmsConfig: LlmsConfig = {
  intro:
    'DriveLinkUp is a Sweden-first catalogue of driving schools, heavy-vehicle schools, published car prices, spare parts a shop published for a car owner or a workshop, vehicle-inspection prices a station or an authority published, tire-service prices a workshop published, taxi-driver course prices a school or an authority published, private-lease prices a lessor published for a named model, and parking prices a city or an operator published for a named place. It is not a driving school, a parts shop, an inspection station, a tire workshop, a licensing authority, a lessor, a parking operator, or a government service. Anyone can compare the published price and specifications for free. DriveLinkUp does not sell the part, does not book the inspection or the tire change, does not enrol a taxi driver, does not lease the car, does not reserve a parking space, and does not take lesson payments. A listing is not a verified permit. A country appears in a price catalogue only when a price was published. Handledare / övningskörning is a separate legal path, not a school listing.',
  pageDescriptions: {
    '/': 'Compare driving schools, heavy-vehicle schools, published car prices, spare parts, inspection prices, tire prices, taxi-driver training, private-lease prices, and parking prices.',
    '/reservdelar':
      'Published spare-part and accessory prices from the shop’s own page. Filter by car owner or workshop, and by the seller’s country. Currencies stay in separate groups.',
    '/besiktning':
      'Published vehicle-inspection prices. A country appears when the station or the authority published the amount. A maximum is the legal cap, not the price every garage charges. DriveLinkUp does not book the inspection.',
    '/dack':
      'Published tire-change, tire-hotel and fitting prices from the workshop’s own page. A country appears when that page stated the amount. DriveLinkUp does not book the change.',
    '/verkstad':
      'Car-repair workshops mapped on OpenStreetMap with the name and address the map entry published. A workshop is listed when it has no price. DriveLinkUp does not book the repair.',
    '/taxiutbildning':
      'Published taxi-driver course prices and official test fees. A course price is not the authority’s test fee. DriveLinkUp does not enrol the driver.',
    '/privatleasing':
      'Published private-lease prices for named models. A country appears when the lessor’s page stated the model and the monthly amount. DriveLinkUp does not lease the car.',
    '/parkering':
      'Published parking hour prices for a named place. A city appears when that city or operator stated the hour. DriveLinkUp does not reserve the spot. The sign at the place decides.',
    '/tung-trafik':
      'Heavy-vehicle driving schools whose source listed a truck or bus licence class. A school name alone does not make it a truck school.',
    '/bilhandlare':
      'Published car prices and specifications from the dealer’s own page. DriveLinkUp does not sell the car.',
    '/salj-bil':
      'A signed-in owner can estimate a market price from published catalogue prices in one currency and publish the car so a buyer can find it. DriveLinkUp does not buy the car and does not take payment.',
    '/bilar-till-salu':
      'Cars private owners have published. A price estimate is the median of published catalogue prices in the same currency. Contact requires an account. DriveLinkUp does not complete the sale.',
    '/locations':
      'Nordic location directory: Sweden live for discovery; Norway, Denmark, Finland, and Iceland expansion hubs.',
    '/locations/se': 'Sweden country hub with län and city pages for driving-school discovery.',
    '/locations/se/stockholm':
      'City hub for driving-school listings in Stockholm with pricing context and FAQ.',
    '/locations/se/goteborg': 'City hub for driving-school listings in Gothenburg (Göteborg).',
    '/locations/se/malmo': 'City hub for driving-school listings in Malmö and Skåne.',
    '/pricing':
      'A catalog listing is free. DriveLinkUp does not add a fee. Payment for the lesson is arranged with the school.',
    '/faq':
      'Answers about directory listings, published prices, and the separate Swedish handledare path.',
    '/for-instructors':
      'Information for driving schools about listings and school-controlled prices. Listing is not an endorsement.',
    '/for-skolor':
      'School onboarding: publish the school and its prices so learners can compare and contact you.',
    '/southern-sweden':
      'A bilingual guide to driving-school listings across Skåne, Halland, Blekinge, and Småland, with links to city listings.',
    '/western-northern-sweden':
      'A bilingual guide to driving-school listings across Västra Götaland, Värmland, Gävleborg, Västernorrland, Västerbotten, and Norrbotten.',
    '/handledare':
      'A Swedish explainer for private handledare and övningskörning. Handledare are distinct from driving schools and are not marketplace school listings.',
    '/blog':
      'Guides for people moving to Europe, the United Kingdom, the United States, South America or Australia who are getting a driving licence, owning a car, or working with a car. A price appears only when the publisher wrote it.',
    '/blog/jobba-med-bil':
      'A car licence is not a taxi licence. A taxi course or official test fee is listed only when the school or the authority published the amount. Workshop parts use the shop’s published price.',
    '/blog/jamfor-bilpriser':
      'Swedish guide to a published car price: the dealer or manufacturer amount, a from-price as a floor, MSRP as the advertised starting price, and why currencies stay in separate groups.',
    '/blog/vad-kostar-besiktning':
      'Swedish guide to a published inspection price: from, fixed and statutory maximum, with the Opus car inspection and the UK MOT maximum read on 27 November 2026. DriveLinkUp does not book the inspection.',
    '/blog/jamfor-parkeringspris':
      'Swedish guide to comparing a published parking hour for a named place. Stockholm figures read on 27 November 2026. The sign at the place decides. DriveLinkUp does not reserve the spot.',
    '/blog/korkort-b-norrkoping':
      'Swedish guide to category B in Norrköping: learner permit, traffic-school lessons, risk education, and the Trafikverket office that publishes a visit address at Sprängstensgatan 1. Foreign-licence readers and published school prices.',
    '/blog/korkort-b-linkoping':
      'Swedish guide to category B in Linköping: learner permit, traffic-school lessons, risk education, and the Trafikverket office that publishes a visit address at Gelbgjutaregatan 2D. Foreign-licence readers and published school prices.',
    '/blog/korkort-b-vasteras':
      'Swedish guide to category B in Västerås: learner permit, traffic-school lessons, risk education, and the Trafikverket office that publishes a visit address at Gasverksgatan 7A. Foreign-licence readers and published school prices.',
    '/blog/korkort-b-uppsala':
      'Swedish guide to category B in Uppsala: learner permit, traffic-school lessons, risk education, and the Trafikverket office that publishes a visit address at Hållnäsgatan 8A. Foreign-licence readers and published school prices.',
    '/blog/korkort-b-stockholm':
      'Swedish guide to category B in Stockholm: learner permit, traffic-school lessons, risk education, and the Trafikverket offices that publish a visit address. City is theory only. Foreign-licence readers and published school prices.',
    '/blog/korkort-b-lund':
      'Swedish guide to category B in Lund: learner permit, traffic-school lessons, risk education, and the Trafikverket offices in Skåne that publish an address. No visit address is published for Lund. Foreign-licence readers and published school prices.',
    '/blog/korkort-b-steg-for-steg':
      'Swedish guide to category B for someone moving: learner permit, risk education, theory test, driving test, and how to compare published school prices.',
    '/om-oss':
      'About DriveLinkUp: a catalog of driving schools. Published prices are visible on the listing. Founded in Stockholm in 2026.',
    '/terms': 'Terms of service: directory listings, school-arranged payment, and account rules.',
  },
};
