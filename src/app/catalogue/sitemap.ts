import type { MetadataRoute } from 'next';
import { catalogueEntries, catalogueSitemapCount } from '@/lib/seo/sitemap-entries';

export async function generateSitemaps() {
  return Array.from({ length: catalogueSitemapCount() }, (_, id) => ({ id }));
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = Number(await props.id);
  if (!Number.isInteger(id) || id < 0) return [];
  return catalogueEntries(id);
}
