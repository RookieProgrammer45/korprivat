// Named AI and bulk crawlers. Googlebot, Bingbot, and Applebot stay on the
// default robots group so Search can still index the public catalogues.
// Google-Extended and Applebot-Extended are robots.txt product tokens only;
// they do not send a separate HTTP user-agent.

export const blockedCrawlerTokens = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'CCBot',
  'Bytespider',
  'meta-externalagent',
  'meta-externalfetcher',
  'Amazonbot',
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
  'DotBot',
  'DataForSeoBot',
  'PetalBot',
  'BLEXBot',
] as const;

export const robotsOnlyCrawlerTokens = ['Google-Extended', 'Applebot-Extended'] as const;

export function robotsBlockedAgents(): string[] {
  return [...blockedCrawlerTokens, ...robotsOnlyCrawlerTokens];
}

export function isBlockedCrawler(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return blockedCrawlerTokens.some((token) => ua.includes(token.toLowerCase()));
}

export function blockedCrawlerMayRead(pathname: string): boolean {
  return pathname === '/robots.txt';
}
