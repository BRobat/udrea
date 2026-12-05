import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prerenderIndex, sitemap } from '../scripts/build-site.mjs';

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
});
