import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const siteUrl = 'https://turbo-strike.hellolonez63.workers.dev/';
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('SEO sitemap lists the canonical production homepage and robots.txt points Google to it', () => {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]), [siteUrl]);
  assert.ok(robots.includes(`Sitemap: ${siteUrl}sitemap.xml`));
  assert.ok(html.includes(`<link rel="canonical" href="${siteUrl}"`));
  assert.ok(html.includes(`<meta property="og:url" content="${siteUrl}"`));
});
