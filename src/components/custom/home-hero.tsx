// Search-first entry. The heading cycles the catalogue lines. The search
// stays on the catalogue the visitor just chose.
// Desktop shows what the catalogue holds beside the search, not a photograph:
// the learner can see the training and the comparisons that exist before
// typing, and no price sits on an image without its collection date.

'use client';

import { ChevronDown, Search, Truck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { RotatingTitle } from '@/components/custom/animated-title';
import { LocaleLink as Link } from '@/components/locale-link';
import { dealerSearchPath } from '@/lib/seo/dealer-search-path';
import { localePath } from '@/lib/seo/locale-path';
import { PART_PLACES, partsSearchPath } from '@/lib/seo/parts-search-path';
import { SEARCH_CITIES, schoolSearchPath } from '@/lib/seo/school-search-path';

const SEARCH_CATEGORIES = ['B', 'A', 'BE'] as const;

// Category A is first among the chips because Swedish schools teach it beside
// the car licence; the search itself keeps B first as the common case.
const LIGHT_LICENCES = ['AM', 'A1', 'A2', 'A', 'B', 'BE'] as const;

export type HeroCatalogueCounts = {
  schools: number;
  heavy: number;
  inspections: number;
  tires: number;
  taxi: number;
  leasing: number;
  parking: number;
};

const POPULAR_LINKS = [
  { key: 'categoryA', href: schoolSearchPath('', 'A') },
  { key: 'inspection', href: '/besiktning' },
  { key: 'tires', href: '/dack' },
  { key: 'workshops', href: '/verkstad' },
  { key: 'taxi', href: '/taxiutbildning' },
  { key: 'leasing', href: '/privatleasing' },
  { key: 'parking', href: '/parkering' },
  { key: 'ownerParts', href: '/reservdelar?buyer=owner' },
  { key: 'workshopParts', href: '/reservdelar?buyer=workshop' },
  { key: 'heavy', href: '/tung-trafik' },
  { key: 'dealers', href: '/bilhandlare' },
  { key: 'stockholm', href: '/locations/se/stockholm' },
  { key: 'goteborg', href: '/locations/se/goteborg' },
] as const;

export type HomeCatalogueMode = 'school' | 'dealer' | 'parts';

export function HomeHero({
  mode,
  onModeChange,
  dealerCities,
  lessonFrom,
  vehicleFrom,
  counts,
}: {
  mode: HomeCatalogueMode;
  onModeChange: (mode: HomeCatalogueMode) => void;
  dealerCities: readonly string[];
  lessonFrom: number | null;
  vehicleFrom: { amount: number; currency: string } | null;
  counts: HeroCatalogueCounts | null;
}) {
  const t = useTranslations('publicHome.hero');
  const tHeavy = useTranslations('heavyVehiclesPage');
  const locale = useLocale();
  const router = useRouter();
  const categoryId = useId();
  const cityId = useId();
  const [category, setCategory] = useState<string>('B');
  const [city, setCity] = useState<string>('');
  const [model, setModel] = useState('');
  const [query, setQuery] = useState('');
  const dealerMode = mode === 'dealer';
  const partsMode = mode === 'parts';
  const headlines = [
    t('titleSchool'),
    t('titleDealer'),
    t('titleParts'),
    t('titleInspection'),
    t('titleTires'),
    t('titleTaxi'),
    t('titleLeasing'),
    t('titleParking'),
  ];

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const path = partsMode
      ? partsSearchPath(query, null, city)
      : dealerMode
        ? dealerSearchPath(city, null, model)
        : schoolSearchPath(city, category);
    router.push(localePath(locale, path));
  }

  function selectMode(next: HomeCatalogueMode) {
    onModeChange(next);
    setCategory(next === 'school' ? 'B' : '');
    setCity('');
    setModel('');
    setQuery('');
  }

  const money = (amount: number, currency: string) =>
    `${new Intl.NumberFormat(locale).format(amount)} ${currency}`;

  return (
    <section className="marketplace-hero dlu-hero border-b border-border">
      <div className="container-page grid items-start gap-8 pt-4 pb-8 sm:pt-5 lg:grid-cols-[1.05fr_0.95fr] lg:pt-6 lg:pb-10">
        <div className="dlu-hero-copy flex min-w-0 flex-col">
          <RotatingTitle
            lines={headlines}
            className="marketplace-hero-title max-w-[16ch] font-display text-[2.6rem] leading-[1.02] tracking-[-0.035em] text-balance text-foreground sm:text-6xl xl:text-[4.25rem]"
          />
          <p className="marketplace-reveal dlu-hero-in-2 mt-4 max-w-xl text-body text-muted-foreground">
            {t('body')}
          </p>

          <form
            onSubmit={onSubmit}
            aria-label={
              partsMode
                ? t('search.labelParts')
                : dealerMode
                  ? t('search.labelDealer')
                  : t('search.label')
            }
            className="marketplace-reveal dlu-hero-in-2 dlu-hero-search mt-8 grid w-full max-w-2xl gap-1 rounded-[1.25rem] border border-border bg-card p-2 sm:grid-cols-[auto_1fr_1.15fr_auto] sm:items-center sm:rounded-full sm:p-1.5 sm:pl-2"
          >
            <fieldset className="flex min-w-0 flex-wrap gap-1 border-0 px-1 py-1 sm:px-1">
              <legend className="sr-only">{t('search.modeLabel')}</legend>
              <ModeButton active={mode === 'school'} onClick={() => selectMode('school')}>
                {t('search.modeSchool')}
              </ModeButton>
              <ModeButton active={dealerMode} onClick={() => selectMode('dealer')}>
                {t('search.modeDealer')}
              </ModeButton>
              <ModeButton active={partsMode} onClick={() => selectMode('parts')}>
                {t('search.modeParts')}
              </ModeButton>
            </fieldset>

            {partsMode ? (
              <SearchText
                id={categoryId}
                label={t('search.productLabel')}
                value={query}
                onChange={setQuery}
                placeholder={t('search.productPlaceholder')}
                divider
              />
            ) : dealerMode ? (
              <SearchText
                id={categoryId}
                label={t('search.modelLabel')}
                value={model}
                onChange={setModel}
                placeholder={t('search.modelPlaceholder')}
                divider
              />
            ) : (
              <SearchField
                id={categoryId}
                label={t('search.categoryLabel')}
                value={category}
                onChange={setCategory}
                divider
              >
                {SEARCH_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {t(`search.categories.${item}`)}
                  </option>
                ))}
              </SearchField>
            )}

            {partsMode ? (
              <SearchField
                id={cityId}
                label={t('search.cityLabel')}
                value={city}
                onChange={setCity}
                divider
              >
                <option value="">{t('search.cityAny')}</option>
                {PART_PLACES.map((item) => (
                  <option key={item.id} value={item.value}>
                    {t(`search.cities.${item.id}`)}
                  </option>
                ))}
              </SearchField>
            ) : dealerMode ? (
              <SearchText
                id={cityId}
                label={t('search.cityLabel')}
                value={city}
                onChange={setCity}
                placeholder={t('search.placePlaceholder')}
                list="hero-dealer-cities"
                divider
              />
            ) : (
              <SearchField
                id={cityId}
                label={t('search.cityLabel')}
                value={city}
                onChange={setCity}
                divider
              >
                <option value="">{t('search.cityAny')}</option>
                {SEARCH_CITIES.map((item) => (
                  <option key={item.id} value={item.value}>
                    {t(`search.cities.${item.id}`)}
                  </option>
                ))}
              </SearchField>
            )}

            <button
              type="submit"
              className="dlu-ink-pill mt-1 w-full cursor-pointer justify-center border-0 sm:mt-0 sm:w-auto"
            >
              <Search className="size-4" strokeWidth={2} aria-hidden />
              {t('search.submit')}
            </button>
          </form>
          {dealerMode ? (
            <datalist id="hero-dealer-cities">
              {dealerCities.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          ) : null}

          <div className="marketplace-reveal dlu-hero-in-3 mt-5 grid min-w-0 gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
              <span className="mr-1 text-muted-foreground">{t('popular.label')}</span>
              {POPULAR_LINKS.map((link) => (
                <Link
                  key={link.key}
                  href={link.href}
                  aria-describedby={
                    link.key === 'heavy' && mode === 'school' ? 'hero-heavy-note' : undefined
                  }
                  className="dlu-hero-popular-link inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                >
                  {link.key === 'heavy' ? (
                    <Truck className="size-4" strokeWidth={1.75} aria-hidden />
                  ) : null}
                  {t(`popular.links.${link.key}`)}
                </Link>
              ))}
            </div>
            {mode === 'school' ? (
              <p id="hero-heavy-note" className="max-w-xl text-small text-muted-foreground">
                {tHeavy('subtitle')}
              </p>
            ) : null}
            <div className="grid gap-3 lg:hidden">
              <FactLink
                href="/reservdelar?buyer=owner"
                label={t('facts.parts')}
                value={t('facts.partsFallback')}
              />
              <FactLink
                href="/locations/se"
                label={t('facts.lesson')}
                value={
                  lessonFrom
                    ? t('facts.from', { price: money(lessonFrom, 'SEK') })
                    : t('facts.lessonFallback')
                }
              />
              <FactLink
                href="/bilhandlare"
                label={t('facts.vehicle')}
                value={
                  vehicleFrom
                    ? t('facts.from', { price: money(vehicleFrom.amount, vehicleFrom.currency) })
                    : t('facts.vehicleFallback')
                }
              />
            </div>
          </div>
        </div>
        <HeroCataloguePanel counts={counts} />
      </div>
    </section>
  );
}

function FactLink({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link
      href={href}
      className="rounded-[1.25rem] border border-border bg-card px-4 py-3 text-foreground"
    >
      <span className="block text-xs text-muted-foreground">{label}</span>
      <span className="mt-1 block font-display text-xl tracking-tight">{value}</span>
    </Link>
  );
}

// Desktop-only: what the catalogue holds. Each line links to the catalogue it
// counts, so the panel is navigation, not decoration.
function HeroCataloguePanel({ counts }: { counts: HeroCatalogueCounts | null }) {
  const t = useTranslations('publicHome.hero');
  const locale = useLocale();
  const number = (value: number) => new Intl.NumberFormat(locale).format(value);
  const catalogues = [
    { key: 'inspection', href: '/besiktning', count: counts?.inspections ?? 0 },
    { key: 'tires', href: '/dack', count: counts?.tires ?? 0 },
    { key: 'taxi', href: '/taxiutbildning', count: counts?.taxi ?? 0 },
    { key: 'leasing', href: '/privatleasing', count: counts?.leasing ?? 0 },
    { key: 'parking', href: '/parkering', count: counts?.parking ?? 0 },
  ] as const;

  return (
    <aside
      aria-labelledby="hero-panel-title"
      className="marketplace-reveal dlu-hero-in-visual dlu-hero-panel hidden lg:block"
    >
      <p className="dlu-hero-panel-eyebrow">{t('panelEyebrow')}</p>
      <h2 id="hero-panel-title" className="dlu-hero-panel-title">
        {t('panelTitle')}
      </h2>
      <p className="dlu-hero-panel-body">{t('panelBody')}</p>

      <div className="dlu-hero-panel-card">
        <p className="dlu-hero-panel-label">{t('search.modeSchool')}</p>
        <ul className="dlu-hero-panel-licences">
          {LIGHT_LICENCES.map((code) => (
            <li key={code}>
              <Link href={schoolSearchPath('', code)} className="dlu-hero-licence">
                {code}
              </Link>
            </li>
          ))}
        </ul>
        {counts ? (
          <p className="dlu-hero-panel-count">
            <strong>{number(counts.schools)}</strong> {t('schoolLink')}
          </p>
        ) : null}
        <Link href="/tung-trafik" className="dlu-hero-panel-link">
          {t('popular.links.heavy')}
          <span aria-hidden>→</span>
        </Link>
      </div>

      <ul className="dlu-hero-panel-list">
        {catalogues.map((item) => (
          <li key={item.key}>
            <Link href={item.href} className="dlu-hero-panel-row">
              <span>{t(`popular.links.${item.key}`)}</span>
              {counts ? (
                <span className="dlu-hero-panel-row-count">{number(item.count)}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>

      <p className="dlu-hero-panel-note">{t('note')}</p>
    </aside>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-full px-4 text-sm ${
        active ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted'
      }`}
    >
      {children}
    </button>
  );
}

function SearchText({
  id,
  label,
  value,
  onChange,
  placeholder,
  list,
  divider = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  list?: string;
  divider?: boolean;
}) {
  return (
    <div
      className={`relative min-w-0 rounded-2xl px-4 py-2 transition-colors focus-within:bg-muted hover:bg-muted sm:rounded-full sm:px-5 ${
        divider
          ? 'sm:before:absolute sm:before:left-0 sm:before:top-1/2 sm:before:h-7 sm:before:w-px sm:before:-translate-y-1/2 sm:before:bg-border'
          : ''
      }`}
    >
      <label htmlFor={id} className="block text-xs font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        list={list}
        onChange={(event) => onChange(event.target.value)}
        className="w-full border-0 bg-transparent py-0.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      />
    </div>
  );
}

function SearchField({
  id,
  label,
  value,
  onChange,
  divider = false,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  divider?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative min-w-0 rounded-2xl px-4 py-2 transition-colors focus-within:bg-muted hover:bg-muted sm:rounded-full sm:px-5 ${
        divider
          ? 'sm:before:absolute sm:before:left-0 sm:before:top-1/2 sm:before:h-7 sm:before:w-px sm:before:-translate-y-1/2 sm:before:bg-border'
          : ''
      }`}
    >
      <label htmlFor={id} className="block text-xs font-medium text-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="dlu-hero-select w-full cursor-pointer appearance-none truncate border-0 bg-transparent py-0.5 pr-6 text-base text-muted-foreground outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-4 bottom-3 size-4 text-muted-foreground"
        aria-hidden
      />
    </div>
  );
}
