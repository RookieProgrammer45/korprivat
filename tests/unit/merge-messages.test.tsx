import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MergeMessages } from '@/i18n/merge-messages';

function Probe() {
  const shell = useTranslations('common');
  const page = useTranslations('faqPage');
  return <p>{`${shell('menu')} ${page('title')}`}</p>;
}

describe('MergeMessages', () => {
  it('adds page text without losing the menu text', () => {
    const html = renderToString(
      <NextIntlClientProvider locale="sv" messages={{ common: { menu: 'Meny' } }}>
        <MergeMessages locale="sv" messages={{ faqPage: { title: 'Frågor' } }}>
          <Probe />
        </MergeMessages>
      </NextIntlClientProvider>,
    );
    expect(html).toContain('Meny Frågor');
  });
});
