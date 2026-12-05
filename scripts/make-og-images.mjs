#!/usr/bin/env node
// Renders the 1200×630 link-preview images (Open Graph / Twitter cards):
//   site/assets/og-ea-nasir.jpg        for ea-nasir.html (JPEG: it is mostly photo)
//   site/assets/og-copper-please.png   for game/copper-please.html
// Run once after changing the art: node scripts/make-og-images.mjs
// Needs Playwright with Chromium (npx playwright install chromium) and network access for Google Fonts.
// The game image reuses drawScene() from the game itself, so the preview always matches the game.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

// CommonJS require so a globally installed Playwright (NODE_PATH) is found too; it is not a project dependency.
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'site', 'assets');
// Inlined as data URIs: a page set with setContent() may not load file:// images.
const asset = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,${readFileSync(join(assets, f)).toString('base64')}`;
const W = 1200, H = 630;

const gameSrc = readFileSync(join(root, 'site', 'game', 'copper-please.html'), 'utf8');
const drawScene = gameSrc.match(/function drawScene\(cv, seed\) \{[\s\S]*?\n\}\n/)?.[0];
if (!drawScene) throw new Error('drawScene() not found in copper-please.html');

const base = `*{box-sizing:border-box;margin:0}html,body{width:${W}px;height:${H}px;overflow:hidden}`;

const gamePage = `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=VT323&family=Noto+Sans+Cuneiform&display=block" rel="stylesheet">
<style>${base}
body{background:#0d1530;font-family:VT323,monospace;position:relative}
canvas{position:absolute;inset:0;width:${W}px;height:${H}px;image-rendering:pixelated}
.plaque{position:absolute;left:50px;top:70px;width:520px;padding:26px 34px 24px;background:#cfb58b;color:#2b2113;
  border:5px solid #a98f63;box-shadow:0 0 0 5px #2b2113, 10px 10px 0 5px rgba(0,0,0,.45)}
.plaque::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(43,33,19,.07) 0 5px,transparent 5px 10px)}
.cune{font-family:"Noto Sans Cuneiform",serif;font-size:26px;letter-spacing:.25em;opacity:.55;margin-bottom:6px}
h1{font-weight:400;font-size:100px;line-height:.9;letter-spacing:.01em}
p{font-size:36px;line-height:1.05;margin-top:16px}
.play{position:absolute;right:56px;bottom:52px;background:#b5582a;color:#fff1e4;font-size:64px;line-height:1;padding:12px 30px 14px;
  border:5px solid #e08a55;box-shadow:0 0 0 5px #2b1408, 8px 8px 0 5px rgba(0,0,0,.45)}
.url{position:absolute;left:56px;bottom:48px;color:#e8dcc0;font-size:34px;text-shadow:3px 3px 0 #0d1530}
</style>
<canvas id="c" width="${W / 5}" height="${H / 5}"></canvas>
<div class="plaque"><div class="cune">𒂍𒀀𒉌𒄑</div><h1>Copper,<br>Please</h1>
<p>Run Ea-nasir's copper stall in Ur, 1750&nbsp;BC. Don't get the tablet.</p></div>
<div class="play">Play ▶</div>
<div class="url">Free browser game · brobat.github.io/udrea</div>
<script>${drawScene}
/* Draw a wider scene and crop it so the ziggurat sits right of centre, clear of the title plaque. */
const big = document.createElement('canvas'); big.width = 340; big.height = ${H / 5};
drawScene(big, 7);
const c = document.getElementById('c').getContext('2d'); c.imageSmoothingEnabled = false;
c.drawImage(big, 6, 0, ${W / 5}, ${H / 5}, 0, 0, ${W / 5}, ${H / 5});
</script>`;

const eaPage = `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Inter:wght@500;600&display=block" rel="stylesheet">
<style>${base}
body{background:radial-gradient(900px 600px at 78% 40%,#5a3417 0%,#2a170a 60%,#170d05 100%);color:#fbf4ee;font-family:Inter,sans-serif;position:relative}
body::after{content:"";position:absolute;inset:18px;border:2px solid rgba(218,138,103,.45);pointer-events:none}
.text{position:absolute;left:72px;top:64px;width:640px}
.kicker{font:600 22px Inter;letter-spacing:.22em;text-transform:uppercase;color:#da8a67}
h1{font:800 82px/1 Cinzel,serif;margin-top:18px;background:linear-gradient(180deg,#ffe2c8,#f3c9a8 40%,#da8a67);-webkit-background-clip:text;color:transparent}
h1 span{display:block;font-weight:600;font-size:46px;margin-top:10px;color:#f3c9a8;-webkit-text-fill-color:#f3c9a8}
blockquote{margin-top:34px;padding-left:22px;border-left:5px solid #b87333;font:500 29px/1.3 Inter;color:#f4e6da}
cite{display:block;margin-top:10px;font:600 19px Inter;font-style:normal;color:#c79b7c;letter-spacing:.04em}
.brand{position:absolute;left:72px;bottom:52px;display:flex;align-items:center;gap:16px;font:600 26px Cinzel,serif;color:#f3c9a8}
.brand small{display:block;font:500 18px Inter;color:#c79b7c;letter-spacing:.02em}
.tablet{position:absolute;right:150px;top:-40px;width:330px;height:640px;object-fit:cover;object-position:50% 30%;transform:rotate(6deg);
  border-radius:14px;box-shadow:0 30px 60px rgba(0,0,0,.6),0 0 0 3px rgba(243,201,168,.25)}
.face{position:absolute;right:56px;bottom:40px;width:220px;height:220px;border-radius:50%;object-fit:cover;object-position:50% 20%;
  border:8px solid #b87333;box-shadow:0 0 0 4px #3d220c,0 18px 40px rgba(0,0,0,.6)}
.logo{width:56px;height:56px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:3px solid #b87333}
</style>
<img class="tablet" src="${asset('nanni-tablet.jpg')}" alt="">
<img class="face" src="${asset('ea-nasir.png')}" alt="">
<div class="text">
  <div class="kicker">Ur · c. 1750 BC · The first bad review</div>
  <h1>Ea-nasir<span>&amp; the bad copper</span></h1>
  <blockquote>“What do you take me for, that you treat somebody like me with such contempt?”<cite>Nanni's complaint tablet, British Museum</cite></blockquote>
</div>
<div class="brand"><img class="logo" src="${asset('ea-nasir.png')}" alt=""><div>Ea-nasir's Copper Gazette<small>brobat.github.io/udrea</small></div></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const [html, out] of [[gamePage, 'og-copper-please.png'], [eaPage, 'og-ea-nasir.jpg']]) {
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const jpeg = out.endsWith('.jpg');
  await page.screenshot({ path: join(assets, out), type: jpeg ? 'jpeg' : 'png', ...(jpeg && { quality: 86 }) });
  console.log(`wrote site/assets/${out}`);
}
await browser.close();
