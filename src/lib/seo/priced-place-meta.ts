import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { absoluteUrl, publicAlternatesFor } from '@/lib/seo/alternates';
import { localePath } from '@/lib/seo/locale-path';
import { siteName } from '@/lib/site';

export function regionLabel(locale: string, country: string): string {
  return new Intl.DisplayNames([locale], { type: 'region' }).of(country) ?? country;
}

/** Title and canonical for a priced catalogue country or place page. */
export async function pricedPlaceMetadata(input: {
  catalogue: string;
  path: string;
  country: string;
  city?: string;
  count?: number;
}): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations('mappedPlace');
  const country = regionLabel(locale, input.country);
  const title = input.city
    ? t('titleCity', { catalogue: input.catalogue, city: input.city, country })
    : t('titleCountry', { catalogue: input.catalogue, country });
  const description = input.city
    ? t('descriptionCity', { count: input.count ?? 0, city: input.city, country })
    : t('descriptionCountry', { country });
  return {
    title,
    description,
    alternates: await publicAlternatesFor(input.path),
    openGraph: {
      type: 'website',
      siteName,
      title: `${title} · ${siteName}`,
      description,
      url: absoluteUrl(localePath(locale, input.path)),
    },
  };
}
