# udrea: Ea-nasir's Copper Gazette

An aggregator for copper news. It has a copper theme, a COMEX copper price ticker, and Ea-nasir himself as the logo.

*Quality copper, guaranteed. Complaints to Nanni.*

## How it works

The site is static and lives in `site/`, hosted on GitHub Pages. Browsers can't read RSS feeds or Yahoo Finance directly because of CORS, so a scheduled GitHub Action does the fetching and commits the results as JSON:

| File | Produced by | Source |
| --- | --- | --- |
| `site/data/news.json` | `scripts/fetch-news.mjs` | RSS feeds listed in `scripts/feeds.json`: Google News queries, MINING.COM, The Northern Miner, Mining Weekly, Investing News Network |
| `site/data/charts.json` | `scripts/fetch-charts.mjs` | Price history (1 year daily, 5 years weekly) for copper `HG=F` and the miners listed in `scripts/companies.json`, from Yahoo Finance |
| `site/data/prices.json` | `scripts/fetch-prices.mjs` | COMEX copper futures `HG=F` (Yahoo Finance chart API) and EUR/USD from Frankfurter (ECB) |

`.github/workflows/update-data.yml` runs every 4 hours (00:23, 04:23, 08:23 … UTC) and can also be started manually from the Actions tab. It fetches both files, commits any changes, and redeploys the site. `.github/workflows/pages.yml` deploys `site/` on every push to `main`.

- If a feed fails, the remaining feeds are still used.
- If the price fetch fails, the previous price is kept and shown with a **stale** badge.

The repository ships with **sample** JSON so the layout can be previewed. Real data replaces it on the first Action run.

## Pages

- **News** (`site/index.html`, `site/app.js`): the aggregated headlines.
- **Charts** (`site/charts.html`, `site/charts.js`): copper in USD/kg and the copper miners, KGHM first. There is a 1M–5Y range picker, a hover or keyboard crosshair, and a table view. To add or reorder companies, edit `scripts/companies.json`, using Yahoo Finance symbols.
- **Play** (`site/play.html`, `site/play.js`): *Copper, Please*, a small game where you run Ea-nasir's stall. The game itself is a self-contained page, `site/game/copper-please.html`, shown in an iframe. It posts its height (`copper-please:height`) so `play.js` can size the iframe without an inner scrollbar, and after each move it asks the page to scroll its status bar back into view (`copper-please:reveal`). Below 560px it switches to a phone layout.

`site/common.js` holds what both pages share: the top-bar price ticker, the logo and the helpers. `site/card.js` renders a news card. It is used both in the browser and at deploy time.

News cards are clickable as a whole: the headline link is stretched over the card (`.card-link::after`), so each card is still a single real link that works with middle-click, keyboard and screen readers. The search and source filter are kept in the URL (`?q=…&source=…`), so filtered views can be shared, and pressing `/` jumps to the search box. The top bar retracts while you scroll down and comes back as soon as you scroll up (`common.js`).

## SEO and the build step

`.github/workflows/pages.yml` runs `scripts/build-site.mjs` before deploying. It copies `site/` to `dist/` and:

- prerenders the latest 24 headlines into `index.html`, so crawlers and visitors without JavaScript see real stories instead of loading skeletons (the browser then re-renders the full list from `news.json`)
- adds an `ItemList` of `NewsArticle` JSON-LD for those headlines
- writes `sitemap.xml` (News, Charts and Play) (with `lastmod` from the news update) and `robots.txt`
- points canonical and Open Graph URLs at the real Pages address (`SITE_URL`, taken from `actions/configure-pages`)

The pages themselves carry the title and description, canonical URL, Open Graph and Twitter card tags, `WebSite` / `BreadcrumbList` structured data and a web app manifest.

## Setup

1. Merge to `main`.
2. Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Under **Actions → Update copper data**, click **Run workflow** to fetch real data right away.

## Images

- `site/assets/ea-nasir.png` is the logo: the meme face of Ea-nasir, as used on ea-nasir-shop.com. Until this file is added, the page falls back to `ea-nasir-placeholder.svg`. The logo is also used as the favicon.
- `site/assets/nanni-tablet.jpg` is a photo of Nanni's complaint tablet (British Museum BM 131236). It appears in the banner and the empty state. Until it is added, a CSS "clay tablet" is shown instead.

### Article pictures, ingots and cursor

- **Article pictures:** taken from the feed (media tags, enclosures or inline images). If the feed has none, `fetch-news.mjs` reads the article page's `og:image`. Earlier lookups are reused, so pages aren't fetched again every run. Google News links are first resolved to the publisher's own URL (`decodeGoogleNewsUrl()`), so readers land on the full article and its picture can be found. Any story still without a picture gets generated copper-plate art in the browser.
- **Ingots:** the side piles and the background pattern are pure CSS, in `site/styles.css`. The piles only appear on screens wide enough to have side margins.
- **Cursor:** the pixel-art cursors `site/assets/cursor.png` and `cursor-hover.png` are generated by `node scripts/make-cursor.mjs`. Edit the sprite there.

## Local development

```bash
npm ci
npm test          # unit tests (fixtures, no network)
npm run fetch     # fetch real news + prices into site/data/
npm run serve     # preview site/ locally
npm run build     # build dist/ (prerendered headlines, sitemap, robots.txt)
npm run serve:dist  # build, then preview dist/ as it will be deployed
```

To add a news source, add an entry to `scripts/feeds.json`. A story is kept only if its **headline** is about copper: it mentions copper or a copper-only producer or mine (Codelco, Escondida, KGHM…), names no other commodity before copper, and isn't a sports story. See `isCopperHeadline()` in `scripts/lib.mjs`. Publisher spellings are merged in `canonicalSource()` in `scripts/lib.mjs`.
