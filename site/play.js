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
