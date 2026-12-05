(() => {
  'use strict';

  const { $, el, relTime, getJson } = window.Gazette;
  const state = { articles: [], source: 'all', query: '', chipsExpanded: false };

  // ---------- Complaint tablet banner ----------
  const tabletImg = $('tablet-img');
  const tabletFallback = () => tabletImg.closest('.tablet-figure').classList.add('no-img');
  tabletImg.addEventListener('error', tabletFallback);
  if (tabletImg.complete && tabletImg.naturalWidth === 0) tabletFallback();

  const banner = $('tablet-banner');
  const BANNER_KEY = 'gazette.bannerDismissed';
  try {
    if (localStorage.getItem(BANNER_KEY) === '1') banner.hidden = true;
  } catch { /* storage unavailable */ }
  $('dismiss-banner').addEventListener('click', () => {
    banner.hidden = true;
    try { localStorage.setItem(BANNER_KEY, '1'); } catch { /* ignore */ }
  });

  // ---------- News ----------
  const CHIP_LIMIT = 8;

  function renderChips() {
    const counts = new Map();
    for (const a of state.articles) counts.set(a.source, (counts.get(a.source) || 0) + 1);
    const sources = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const chips = $('chips');
    chips.replaceChildren();
    const mk = (value, label, n) => {
      const b = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.source === value) },
        label, n != null ? el('span', { class: 'n' }, n) : null);
      b.addEventListener('click', () => {
        state.source = value;
        renderChips();
        renderNews();
      });
      return b;
    };
    chips.append(mk('all', 'All sources', state.articles.length));

    // Collapsed by default: the biggest sources, plus the selected one so the active filter stays visible.
    const shown = state.chipsExpanded
      ? sources
      : sources.filter(([s], i) => i < CHIP_LIMIT || s === state.source);
    for (const [s, n] of shown) chips.append(mk(s, s, n));

    const hidden = sources.length - shown.length;
    if (hidden > 0 || state.chipsExpanded) {
      const toggle = el('button', { class: 'chip chip-more', type: 'button', 'aria-expanded': String(!!state.chipsExpanded) },
        state.chipsExpanded ? 'Show fewer' : `+${hidden} more`);
      toggle.addEventListener('click', () => {
        state.chipsExpanded = !state.chipsExpanded;
        renderChips();
      });
      chips.append(toggle);
    }
  }

  const { cardHtml, artHtml } = window.GazetteCard;

  // A broken article picture is swapped for generated copper-plate art. Error events don't bubble, so capture.
  function swapBrokenImage(img) {
    const art = document.createElement('div');
    art.innerHTML = artHtml({ link: img.closest('.card')?.querySelector('a')?.href, source: img.closest('.card')?.querySelector('.card-source')?.textContent });
    img.replaceWith(art.firstChild);
  }
  $('news').addEventListener('error', (e) => {
    if (e.target instanceof HTMLImageElement && e.target.dataset.art) swapBrokenImage(e.target);
  }, true);

  function renderNews() {
    const q = state.query.trim().toLowerCase();
    const list = state.articles.filter((a) =>
      (state.source === 'all' || a.source === state.source) &&
      (!q || `${a.title} ${a.summary || ''} ${a.source}`.toLowerCase().includes(q)));
    const grid = $('news');
    grid.innerHTML = list.map((a, i) => cardHtml(a, { index: i, relTime })).join('');
    grid.setAttribute('aria-busy', 'false');
    $('empty').hidden = list.length > 0;
    $('result-count').textContent = state.articles.length && (q || state.source !== 'all')
      ? `${list.length} of ${state.articles.length} stories shown` : '';
    syncUrl();
    if (!list.length && state.articles.length) {
      $('empty-title').textContent = 'Nothing matches.';
      $('empty-text').textContent = 'Ea-nasir swears he shipped it. Try another search.';
    }
  }

  async function loadNews() {
    try {
      const data = await getJson('data/news.json');
      state.articles = Array.isArray(data.articles) ? data.articles : [];
      if (!state.articles.some((a) => a.source === state.source)) state.source = 'all';
      const nSources = new Set(state.articles.map((a) => a.source)).size;
      let meta = `${state.articles.length} stories from ${nSources} sources · updated ${relTime(data.generatedAt)}`;
      if (data.sample) meta += ' · SAMPLE DATA: real headlines appear after the first scheduled update';
      $('news-meta').textContent = meta;
      renderChips();
      renderNews();
    } catch {
      $('news').replaceChildren();
      $('news').setAttribute('aria-busy', 'false');
      $('empty').hidden = false;
      $('empty-text').textContent = 'Nanni is writing a complaint. (The news feed could not be loaded.)';
    }
  }

  // ---------- Shareable filters: ?q=…&source=… ----------
  function syncUrl() {
    const params = new URLSearchParams(location.search);
    const set = (k, v) => (v ? params.set(k, v) : params.delete(k));
    set('q', state.query.trim());
    set('source', state.source === 'all' ? '' : state.source);
    const qs = params.toString();
    const next = `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`;
    if (next !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(null, '', next);
  }
  {
    const params = new URLSearchParams(location.search);
    state.query = params.get('q') || '';
    state.source = params.get('source') || 'all';
    $('search').value = state.query;
  }

  let debounce;
  $('search').addEventListener('input', (e) => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { state.query = e.target.value; renderNews(); }, 120);
  });

  // Press "/" anywhere to jump to the search box, Escape inside it to clear.
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    $('search').focus();
  });
  $('search').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && e.target.value) {
      e.target.value = '';
      state.query = '';
      renderNews();
    }
  });

  loadNews();
})();

// The embedded game (game/copper-please.html) posts its content height so the iframe fits without its own scrollbar.
window.addEventListener('message', (e) => {
  const frame = document.getElementById('game-iframe');
  if (!frame || e.source !== frame.contentWindow) return;
  const d = e.data;
  if (d && d.type === 'copper-please:height' && Number.isFinite(d.height)) {
    frame.style.height = Math.max(320, Math.min(4000, Math.round(d.height))) + 'px';
  }
  // After a move the game asks to show its status bar again; only scroll if it is above the visible area.
  if (d && d.type === 'copper-please:reveal' && Number.isFinite(d.top)) {
    const bar = document.querySelector('.topbar');
    const cover = bar && !bar.classList.contains('is-retracted') ? bar.getBoundingClientRect().bottom : 0;
    const y = frame.getBoundingClientRect().top + d.top;
    if (y < Math.max(0, cover)) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // scrolling up brings the site's top bar back, so leave room for it
      const room = bar ? bar.offsetHeight : 0;
      window.scrollTo({ top: Math.max(0, window.scrollY + y - room - 8), behavior: smooth ? 'smooth' : 'auto' });
    }
  }
});
