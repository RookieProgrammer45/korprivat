// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import {
  blockedCrawlerTokens,
  isBlockedCrawler,
  robotsOnlyCrawlerTokens,
} from '@/lib/crawler-policy';
import { proxy } from '@/proxy';

const HOST = 'https://www.drivelinkup.com';

describe('crawler policy', () => {
  it('keeps Googlebot, Bingbot, and Applebot able to fetch catalogue pages', () => {
    expect(
      isBlockedCrawler('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'),
    ).toBe(false);
    expect(
      isBlockedCrawler('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'),
    ).toBe(false);
    expect(
      isBlockedCrawler(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
      ),
    ).toBe(false);
    expect(
      isBlockedCrawler('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'),
    ).toBe(false);
  });

  it('blocks named AI training, AI search, and bulk crawlers', () => {
    expect(
      isBlockedCrawler(
        'Mozilla/5.0 AppleWebKit/537.36; compatible; GPTBot/1.4; +https://openai.com/gptbot',
      ),
    ).toBe(true);
    expect(
      isBlockedCrawler('Mozilla/5.0 (compatible; ClaudeBot/1.0; +https://www.anthropic.com)'),
    ).toBe(true);
    expect(isBlockedCrawler('CCBot/2.0 (https://commoncrawl.org/faq/)')).toBe(true);
    expect(isBlockedCrawler('meta-externalagent/1.1')).toBe(true);
    expect(
      isBlockedCrawler(
        'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
      ),
    ).toBe(true);
    expect(
      isBlockedCrawler('Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)'),
    ).toBe(true);
    expect(blockedCrawlerTokens).toEqual(expect.arrayContaining(['GPTBot', 'ClaudeBot', 'CCBot']));
    expect(robotsOnlyCrawlerTokens).toEqual(
      expect.arrayContaining(['Google-Extended', 'Applebot-Extended']),
    );
  });

  it('lets a blocked crawler read robots.txt and refuses the catalogue', () => {
    const robots = proxy(
      new NextRequest(`${HOST}/robots.txt`, {
        headers: { 'user-agent': 'GPTBot/1.4' },
      }),
    );
    expect(robots.status).toBe(200);

    const catalogue = proxy(
      new NextRequest(`${HOST}/privatleasing`, {
        headers: { 'user-agent': 'GPTBot/1.4' },
      }),
    );
    expect(catalogue.status).toBe(403);

    const google = proxy(
      new NextRequest(`${HOST}/privatleasing`, {
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        },
      }),
    );
    expect(google.status).toBe(200);
  });
});
