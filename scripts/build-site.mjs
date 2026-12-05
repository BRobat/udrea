// Builds the deployable site into dist/: a copy of site/ with the latest headlines prerendered into
// index.html (so search engines and first paint see real stories, not loading skeletons), an ItemList
// JSON-LD block for those stories, and a fresh sitemap.xml + robots.txt.
// GOOGLE_SITE_VERIFICATION, if set, adds the Search Console verification tag to index.html.
//
//   SITE_URL=https://example.github.io/udrea/ node scripts/build-site.mjs
//
// SITE_URL defaults to the GitHub Pages address; the Pages workflow passes the real one.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'site');
const OUT = path.join(ROOT, process.env.OUT_DIR || 'dist');
const DEFAULT_URL = 'https://brobat.github.io/udrea/';
const SITE_URL = (process.env.SITE_URL || DEFAULT_URL).replace(/\/?$/, '/');
const PRERENDER = 24; // cards baked into the HTML; the browser re-renders the full list from news.json

await import(pathToFileURL(path.join(SRC, 'card.js')).href);
const { cardHtml, esc, safeUrl } = globalThis.GazetteCard;

// JSON inside <script> must not be able to close the tag.
const jsonForScript = (v) => JSON.stringify(v, null, 2).replace(/</g, '\\u003c');

export function prerenderIndex(html, news, siteUrl = SITE_URL) {
  const articles = (Array.isArray(news.articles) ? news.articles : []).filter((a) => a && a.title && safeUrl(a.link));
  const top = articles.slice(0, PRERENDER);

  if (top.length) {
    html = html.replace(/<!--NEWS-->[\s\S]*?<!--\/NEWS-->/,
      top.map((a, i) => cardHtml(a, { index: i })).join('\n      '));
    html = html.replace('id="news" aria-busy="true"', 'id="news" aria-busy="false"');
  }

  const nSources = new Set(articles.map((a) => a.source)).size;
  const updated = news.generatedAt
    ? new Date(news.generatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC'
    : null;
  html = html.replace('<!--NEWS_META-->', articles.length
    ? esc(`${articles.length} stories from ${nSources} sources${updated ? ` · updated ${updated}` : ''}`)
    : '');

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${siteUrl}#headlines`,
    name: 'Latest copper news',
    ...(news.generatedAt ? { dateModified: news.generatedAt } : {}),
    numberOfItems: top.length,
    itemListElement: top.map((a, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'NewsArticle',
        headline: String(a.title).slice(0, 110),
        url: safeUrl(a.link),
        ...(a.published ? { datePublished: a.published } : {}),
        ...(a.image && safeUrl(a.image) ? { image: safeUrl(a.image) } : {}),
        ...(a.summary ? { description: a.summary } : {}),
        publisher: { '@type': 'Organization', name: a.source || 'Unknown' },
      },
    })),
  };
  html = html.replace('<!--JSONLD-->', top.length
    ? `<script type="application/ld+json">\n${jsonForScript(itemList)}\n  </script>`
    : '');
  return html;
}

// Every indexable page: [path relative to the site root, changefreq, priority].
export const PAGES = [
  ['', 'hourly', '1.0'],
  ['ea-nasir.html', 'monthly', '0.9'],
  ['charts.html', 'daily', '0.8'],
  ['game/copper-please.html', 'monthly', '0.5'],
];

export function sitemap(siteUrl, lastmod) {
  const url = ([loc, freq, prio]) => `  <url>\n    <loc>${esc(siteUrl + loc)}</loc>\n`
    + (lastmod && freq !== 'monthly' ? `    <lastmod>${lastmod}</lastmod>\n` : '')
    + `    <changefreq>${freq}</changefreq>\n    <priority>${prio}</priority>\n  </url>`;
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + PAGES.map(url).join('\n') + '\n</urlset>\n';
}

// Google Search Console ownership check: <meta name="google-site-verification">, only when a token is given.
export function addVerification(html, token) {
  const t = String(token || '').trim();
  if (!t || html.includes('google-site-verification')) return html; // already in the page
  return html.replace(/<head>/i, `<head>\n  <meta name="google-site-verification" content="${esc(t)}">`);
}

const rewriteOrigin = (html) => (SITE_URL === DEFAULT_URL ? html : html.split(DEFAULT_URL).join(SITE_URL));

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await cp(SRC, OUT, { recursive: true });

  const news = JSON.parse(await readFile(path.join(SRC, 'data/news.json'), 'utf8'));
  const verify = (html) => addVerification(html, process.env.GOOGLE_SITE_VERIFICATION);
  const index = await readFile(path.join(SRC, 'index.html'), 'utf8');
  await writeFile(path.join(OUT, 'index.html'), prerenderIndex(verify(rewriteOrigin(index)), news));
  for (const page of PAGES.map(([p]) => p).filter((p) => p.endsWith('.html'))) {
    const html = await readFile(path.join(SRC, page), 'utf8');
    await writeFile(path.join(OUT, page), rewriteOrigin(html));
  }

  await writeFile(path.join(OUT, 'sitemap.xml'), sitemap(SITE_URL, news.generatedAt));
  await writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  console.log(`Built ${path.relative(ROOT, OUT)}/ for ${SITE_URL} (${Math.min(PRERENDER, news.articles?.length || 0)} cards prerendered)`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
