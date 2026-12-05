//
// Labels are translation keys (resolved by the SiteNav island via
// `useTranslations('common')`) so the same list renders SV or EN depending on
// the active locale. The stable English label is used by non-localized
// consumers such as the framework's /llms.txt renderer.

export type NavGroup = 'primary' | 'secondary' | 'footer';

export interface NavItem {
  /** Translation key under `common.nav.*`. */
  labelKey:
    | 'nav.findProvider'
    | 'nav.heavyVehicles'
    | 'nav.dealers'
    | 'nav.parts'
    | 'nav.inspection'
    | 'nav.tires'
    | 'nav.workshops'
    | 'nav.taxi'
    | 'nav.leasing'
    | 'nav.parking'
    | 'nav.sellCar'
    | 'nav.howItWorks'
    | 'nav.licenceCategories'
    | 'nav.drivingInstructor'
    | 'nav.drivingSchool'
    | 'nav.dealershipOwner'
    | 'nav.forSchoolsMenu'
    | 'nav.getStarted'
    | 'nav.faq'
    | 'nav.contactUs'
    | 'nav.contact'
    | 'nav.signIn'
    | 'nav.signOut'
    | 'nav.dashboard'
    | 'nav.resources'
    | 'nav.blog'
    | 'nav.profile'
    | 'nav.locations'
    | 'nav.schoolPlaces'
    | 'nav.cityStockholm'
    | 'nav.cityGoteborg'
    | 'nav.cityMalmo'
    | 'nav.cityUppsala'
    | 'nav.cityVasteras'
    | 'nav.privacy'
    | 'nav.pricing'
    | 'nav.paymentMethods'
    | 'nav.handledare'
    | 'nav.southernSweden'
    | 'nav.westernNorthernSweden'
    | 'nav.about'
    | 'nav.terms';
  /** Stable English label for non-localized consumers. */
  label: string;
  /** App route, e.g. '/' or '/dashboard'. */
  href: string;
  /** Where it renders: top-nav 'primary'/'secondary', or 'footer'. */
  group: NavGroup;
  /** Group `primary` items into a dropdown: items sharing a `menu` value collapse
   *  into one "<menu> ⌄" top-bar slot (e.g. `menu: 'Resources'` on Blog/Docs/
   *  Changelog). Keeps the bar short. Ignored for 'secondary'/'footer'. */
  menu?: string;
  /** When true, render only if a session exists (see site-nav.tsx). */
  requiresAuth?: boolean;
  /** When true, hide once a session exists (acquisition CTAs / marketing-only). */
  hideWhenAuthenticated?: boolean;
  /** Login-walled catalogue. Keep out of sitemap and robots. */
  catalogGated?: boolean;
  /** Sort key within a group (ascending); unordered items fall to the end. */
  order?: number;
}

// Keep the bar short: ~3-5 primary slots, group the tail with `menu`, push the
// rest to 'footer' (SiteNav overflows extras into a "More" dropdown). Example:
//   { labelKey: 'nav.faq',        href: '/faq',              group: 'primary', order: 1 },
//   { labelKey: 'nav.contactUs', href: 'mailto:…',          group: 'secondary' },
export const navItems: NavItem[] = [
  {
    label: 'Light vehicles',
    labelKey: 'nav.findProvider',
    href: '/locations/se',
    group: 'primary',
    order: 1,
  },
  {
    label: 'Heavy vehicles',
    labelKey: 'nav.heavyVehicles',
    href: '/tung-trafik',
    group: 'primary',
    order: 2,
    catalogGated: true,
  },
  {
    label: 'Dealers',
    labelKey: 'nav.dealers',
    href: '/bilhandlare',
    group: 'primary',
    order: 3,
  },
  {
    label: 'Parts',
    labelKey: 'nav.parts',
    href: '/reservdelar',
    group: 'primary',
    order: 4,
  },
  {
    label: 'Inspection',
    labelKey: 'nav.inspection',
    href: '/besiktning',
    group: 'primary',
    order: 5,
  },
  {
    label: 'Tires',
    labelKey: 'nav.tires',
    href: '/dack',
    group: 'primary',
    order: 6,
  },
  {
    label: 'Workshops',
    labelKey: 'nav.workshops',
    href: '/verkstad',
    group: 'primary',
    order: 7,
  },
  {
    label: 'Taxi training',
    labelKey: 'nav.taxi',
    href: '/taxiutbildning',
    group: 'primary',
    order: 8,
  },
  {
    label: 'Leasing',
    labelKey: 'nav.leasing',
    href: '/privatleasing',
    group: 'primary',
    order: 9,
  },
  {
    label: 'Parking',
    labelKey: 'nav.parking',
    href: '/parkering',
    group: 'primary',
    order: 10,
  },
  // Profile + Dashboard live in the signed-in AuthNav menu (avatar), not the
  // primary bar — keeps marketing chrome short once a session exists.
  {
    label: 'I run a driving school',
    labelKey: 'nav.drivingSchool',
    href: '/for-skolor',
    group: 'secondary',
    order: 1,
    hideWhenAuthenticated: true,
  },
  {
    label: 'I run a dealership',
    labelKey: 'nav.dealershipOwner',
    href: '/contact?topic=list_dealer',
    group: 'secondary',
    order: 1,
    hideWhenAuthenticated: true,
  },
  {
    label: 'Get started',
    labelKey: 'nav.getStarted',
    href: '/signup',
    group: 'secondary',
    order: 2,
    hideWhenAuthenticated: true,
  },
  { label: 'FAQ', labelKey: 'nav.faq', href: '/faq', group: 'footer', order: 0 },
  { label: 'Pricing', labelKey: 'nav.pricing', href: '/pricing', group: 'footer', order: 1 },
  { label: 'Contact', labelKey: 'nav.contact', href: '/contact', group: 'footer', order: 1 },
  { label: 'Privacy', labelKey: 'nav.privacy', href: '/privacy', group: 'footer', order: 2 },
  { label: 'About', labelKey: 'nav.about', href: '/om-oss', group: 'footer', order: 2 },
  { label: 'Terms', labelKey: 'nav.terms', href: '/terms', group: 'footer', order: 2 },
  { label: 'Journal', labelKey: 'nav.blog', href: '/blog', group: 'footer', order: 3 },
  {
    label: 'Sell a car',
    labelKey: 'nav.sellCar',
    href: '/salj-bil',
    group: 'footer',
    order: 3,
  },
  {
    label: 'Handledare guidance',
    labelKey: 'nav.handledare',
    href: '/handledare',
    group: 'footer',
    order: 4,
  },
  {
    label: 'Locations',
    labelKey: 'nav.locations',
    href: '/locations',
    group: 'footer',
    order: 4,
  },
  {
    label: 'Driving schools',
    labelKey: 'nav.schoolPlaces',
    href: '/trafikskolor',
    group: 'footer',
    order: 4,
  },
  {
    label: 'Stockholm',
    labelKey: 'nav.cityStockholm',
    href: '/locations/se/stockholm',
    group: 'footer',
    order: 5,
  },
  {
    label: 'Gothenburg',
    labelKey: 'nav.cityGoteborg',
    href: '/locations/se/goteborg',
    group: 'footer',
    order: 6,
  },
  {
    label: 'Malmö',
    labelKey: 'nav.cityMalmo',
    href: '/locations/se/malmo',
    group: 'footer',
    order: 7,
  },
  {
    label: 'Uppsala',
    labelKey: 'nav.cityUppsala',
    href: '/locations/se/uppsala',
    group: 'footer',
    order: 8,
  },
  {
    label: 'Västerås',
    labelKey: 'nav.cityVasteras',
    href: '/locations/se/vasteras',
    group: 'footer',
    order: 9,
  },
  {
    label: 'Southern Sweden',
    labelKey: 'nav.southernSweden',
    href: '/southern-sweden',
    group: 'footer',
    order: 11,
  },
  {
    label: 'Western & Northern Sweden',
    labelKey: 'nav.westernNorthernSweden',
    href: '/western-northern-sweden',
    group: 'footer',
    order: 12,
  },
];
