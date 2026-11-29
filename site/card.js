// News card markup, shared by the browser (app.js) and the deploy-time prerender (scripts/build-site.mjs),
// so crawlers and first paint get exactly the cards the live page renders.
(() => {
  'use strict';

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

  const safeUrl = (u) => {
    try {
      const url = new URL(u);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
    } catch { return null; }
  };

  // Simple string hash so each story keeps the same generated artwork between visits.
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  // Copper-plate artwork for stories whose feed has no picture.
  function artHtml(a) {
    const h = hash(a.link || a.title || '');
    const cls = `card-art v${h % 6} p${(h >>> 4) % 3}${(h >>> 24) % 3 === 0 ? ' two' : ''}`;
    const style = [
      `--rot:${(h >>> 3) % 16 - 8}deg`,
      `--rot2:${(h >>> 9) % 20 - 10}deg`,
      `--size:${18 + ((h >>> 12) % 14)}%`,
      `--x:${4 + ((h >>> 16) % 14)}%`,
      `--y:${35 + ((h >>> 20) % 30)}%`,
    ].join(';');
    return `<div class="${cls}" style="${style}" aria-hidden="true">`
      + '<span class="art-ingot"></span><span class="art-ingot art-ingot-2"></span>'
      + `<span class="art-source">${esc(a.source || 'Copper')}</span></div>`;
  }

  const absDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

  /**
   * One news card. The headline link is stretched over the whole card (see .card-link in styles.css),
   * so the entire card is clickable while staying a single, real, keyboard-focusable link.
   * @param {object} a article from news.json
   * @param {{ index?: number, relTime?: (iso: string) => string }} opts
   */
  function cardHtml(a, { index = 99, relTime } = {}) {
    const href = safeUrl(a.link);
    const imgUrl = a.image ? safeUrl(a.image) : null;
    const eager = index < 3;
    const media = imgUrl
      ? `<div class="card-media"><img class="card-img" src="${esc(imgUrl)}" alt="" width="640" height="320"`
        + ` loading="${eager ? 'eager' : 'lazy'}"${eager ? ' fetchpriority="high"' : ''} decoding="async"`
        + ` referrerpolicy="no-referrer" data-art="1"></div>`
      : `<div class="card-media">${artHtml(a)}</div>`;
    const time = a.published
      ? `<time datetime="${esc(a.published)}" title="${esc(new Date(a.published).toUTCString())}">`
        + `${esc(relTime ? relTime(a.published) : absDate(a.published))}</time>`
      : '';
    const title = href
      ? `<a class="card-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(a.title)}`
        + '<span class="visually-hidden"> (opens on ' + esc(a.source || 'the publisher') + "'s site)</span></a>"
      : esc(a.title);
    return `<article class="card${href ? ' is-link' : ''}">`
      + media
      + '<div class="card-body">'
      + `<div class="card-meta"><span class="card-source">${esc(a.source || 'Unknown')}</span>${time}</div>`
      + `<h2 class="card-title">${title}</h2>`
      + (a.summary ? `<p class="card-summary">${esc(a.summary)}</p>` : '')
      + (href ? '<span class="card-cta" aria-hidden="true">Read on ' + esc(a.source || 'source')
      + ' <svg viewBox="0 0 16 16" width="14" height="14"><path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : '')
      + '</div></article>';
  }

  const api = { esc, safeUrl, hash, artHtml, cardHtml };
  globalThis.GazetteCard = api;
})();
