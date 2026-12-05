import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prerenderIndex, sitemap, addVerification } from '../scripts/build-site.mjs';

const { cardHtml } = globalThis.GazetteCard;

const article = {
  title: 'Copper <b>jumps</b> & "rallies"',
  link: 'https://example.com/a?x=1&y=2',
  source: 'MINING.COM',
  published: '2026-11-09T10:00:00.000Z',
  summary: 'Short <summary>',
  image: 'https://example.com/a.jpg',
};

test('cardHtml makes the whole card one escaped link', () => {
  const html = cardHtml(article, { index: 0 });
  assert.match(html, /<article class="card is-link">/);
  assert.equal((html.match(/<a /g) || []).length, 1, 'exactly one link per card');
  assert.match(html, /href="https:\/\/example.com\/a\?x=1&amp;y=2"/);
  assert.match(html, /Copper &lt;b&gt;jumps&lt;\/b&gt; &amp; &quot;rallies&quot;/);
  assert.match(html, /fetchpriority="high"/);
  assert.doesNotMatch(html, /<b>/);
});

test('cardHtml drops unsafe links and falls back to art', () => {
  const html = cardHtml({ ...article, link: 'javascript:alert(1)', image: null }, {});
  assert.doesNotMatch(html, /<a |javascript:/);
  assert.doesNotMatch(html, /is-link|card-cta/);
  assert.match(html, /card-art/);
});

test('prerenderIndex replaces skeletons and adds safe JSON-LD', () => {
  const tpl = '<head><!--JSONLD--></head><span id="news-meta"><!--NEWS_META--></span>'
    + '<div class="grid" id="news" aria-busy="true"><!--NEWS--><div class="skeleton"></div><!--/NEWS--></div>';
  const out = prerenderIndex(tpl, { generatedAt: '2026-11-09T12:00:00.000Z', articles: [{ ...article, title: '</script><script>x()' }] }, 'https://x.test/');
  assert.doesNotMatch(out, /skeleton|<!--/);
  assert.match(out, /aria-busy="false"/);
  assert.match(out, /"@type": "ItemList"/);
  assert.equal((out.match(/<\/script>/g) || []).length, 1, 'headline cannot close the JSON-LD script');
  assert.match(out, /1 stories from 1 sources/);
});

test('prerenderIndex keeps skeletons when there is no news', () => {
  const tpl = '<!--JSONLD--><!--NEWS--><div class="skeleton"></div><!--/NEWS-->';
  assert.match(prerenderIndex(tpl, { articles: [] }), /skeleton/);
});

test('sitemap lists every page', () => {
  const xml = sitemap('https://x.test/', '2026-11-09T12:00:00.000Z');
  assert.match(xml, /<loc>https:\/\/x.test\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/x.test\/charts.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/x.test\/game\/copper-please.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/x.test\/ea-nasir.html<\/loc>/);
});

test('addVerification adds the Search Console tag only when a token is given', () => {
  const html = '<html><head><title>x</title></head></html>';
  assert.equal(addVerification(html, ''), html);
  assert.equal(addVerification(html, undefined), html);
  const out = addVerification(html, 'abc"123');
  assert.match(out, /<head>\n  <meta name="google-site-verification" content="abc&quot;123">/);
  assert.equal(addVerification(out, 'other'), out, 'never adds a second tag');
});

const page = (p) => readFileSync(new URL(`../site/${p}`, import.meta.url), 'utf8');
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('index.html carries the Search Console verification tag', () => {
  assert.equal((page('index.html').match(/name="google-site-verification"/g) || []).length, 1);
});

test('the Ea-nasir page targets "Ea-nasir copper" and has valid structured data', () => {
  const html = page('ea-nasir.html');
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  assert.match(title, /Ea-nasir/);
  assert.match(title, /Copper/);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'exactly one h1');
  assert.match(html, /<link rel="canonical" href="https:\/\/brobat.github.io\/udrea\/ea-nasir.html">/);
  assert.match(html, /Ea nasir/, 'unhyphenated spelling appears in the text');
  const types = jsonLd(html).flatMap((d) => d['@graph'] || [d]).map((d) => d['@type']);
  assert.deepEqual(types.sort(), ['Article', 'BreadcrumbList', 'FAQPage']);
});

test('every page links to the Ea-nasir page and has valid JSON-LD', () => {
  for (const p of ['index.html', 'charts.html', 'game/copper-please.html']) {
    const html = page(p);
    assert.match(html, /href="(\.\.\/)?ea-nasir.html"/, `${p} links to ea-nasir.html`);
    assert.ok(jsonLd(html).length > 0, `${p} has JSON-LD`);
  }
});

test('every page has the tip button, hidden until common.js sets the Ko-fi link', () => {
  for (const page of ['index.html', 'charts.html', 'ea-nasir.html']) {
    const html = readFileSync(new URL(`../site/${page}`, import.meta.url), 'utf8');
    assert.match(html, /<p class="tip" hidden>\s*<a class="tip-btn" href="#" target="_blank" rel="noopener">/, page);
  }
  const common = readFileSync(new URL('../site/common.js', import.meta.url), 'utf8');
  const url = common.match(/const TIP_URL = '([^']*)';/);
  assert.ok(url, 'common.js defines TIP_URL');
  if (url[1]) assert.match(url[1], /^https:\/\//, 'TIP_URL must be an https link');
});
