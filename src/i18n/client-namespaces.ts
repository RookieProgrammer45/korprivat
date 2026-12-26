// Which message sections each part of the site sends to the browser.
//
// Server components read the full catalogue on the server and need nothing
// here. Only sections used by client components (`useTranslations` below a
// 'use client' file) have to be listed. tests/unit/client-namespaces.test.ts
// walks the imports of every page and fails when a section is missing.

/** Menu, footer, language control, chat and cookie banner. On every page. */
export const SHELL_NAMESPACES = ['common', 'chatbot', 'consentBanner'] as const;

/**
 * Extra sections by folder under src/app. `'all'` keeps the full catalogue for
 * signed-in and booking pages. A folder that is not listed sends only the shell.
 */
export const ROUTE_NAMESPACES = {
  '(auth)': ['auth', 'consentForm', 'onboarding', 'profile', 'verifyEmail'],
  '(dashboard)': 'all',
  '(setup)': [
    'heavyVehiclesPage',
    'instructorPreview',
    'publicHome',
    'publishedPrice',
    'schoolContact',
  ],
  invite: 'all',
  '(custom)/bilar-till-salu': ['carsForSalePage'],
  '(custom)/bookings': 'all',
  '(custom)/checkout': 'all',
  '(custom)/contact': ['landing'],
  '(custom)/dack': ['tirePage'],
  '(custom)/faq': ['faqPage'],
  '(custom)/for-instructors': ['providerEntry'],
  '(custom)/for-skolor': ['forSkolor'],
  '(custom)/handledare': ['handledareInfo'],
  '(custom)/instructors': [
    'instructorDirectory',
    'instructorPreview',
    'instructorsPage',
    'publishedPrice',
    'schoolContact',
  ],
  '(custom)/locations': ['instructorPreview', 'publishedPrice'],
  '(custom)/om-oss': ['aboutPage'],
  '(custom)/pricing': ['pricingPage'],
  '(custom)/privacy': ['privacyPage'],
  '(custom)/reservdelar': ['partsPage'],
  '(custom)/risk-1': ['riskCourses'],
  '(custom)/risk-2': ['riskCourses'],
  '(custom)/riskettan': ['riskCourses'],
  '(custom)/risktvåan': ['riskCourses'],
  '(custom)/salj-bil': ['sellCarPage'],
  '(custom)/schools': ['schoolContact'],
  '(custom)/southern-sweden': ['southernSwedenPage'],
  '(custom)/terms': ['termsPage'],
  '(custom)/trafikskola': [
    'googleReviews',
    'instructorAffiliation',
    'instructorDetail',
    'offerings',
    'publishedPrice',
    'reviewForm',
    'schoolContact',
  ],
  '(custom)/tung-trafik': [
    'heavyVehiclesPage',
    'instructorDirectory',
    'instructorPreview',
    'publishedPrice',
    'schoolContact',
  ],
  '(custom)/western-northern-sweden': ['westernNorthernSwedenPage'],
} as const satisfies Record<string, readonly string[] | 'all'>;

export type MessageRoute = keyof typeof ROUTE_NAMESPACES;
