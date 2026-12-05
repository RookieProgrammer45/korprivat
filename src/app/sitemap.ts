// /sitemap.xml — navigation, guides, school profiles, and priced catalogue pages.
// Mapped workshop, dealer, parts, tire, inspection, and driving-school places
// are listed from /catalogue/sitemap/[id].xml so each file stays under 50,000 URLs.
import type { MetadataRoute } from 'next';
import { coreEntries } from '@/lib/seo/sitemap-entries';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return coreEntries();
}
