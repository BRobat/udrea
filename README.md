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
- **Ea-nasir** (`site/ea-nasir.html`): the story of Ea-nasir, Nanni and the copper complaint tablet (UET V 81). It is the landing page for searches like *ea-nasir copper* / *ea nasir copper*, with `Article`, `BreadcrumbList` and `FAQPage` structured data. Every page links to it from the top bar and footer.
- **Play** (`site/game/copper-please.html`): *Copper, Please*, a small self-contained game where you run Ea-nasir's stall. It opens in a new tab from the **Play** button in the top bar, and from a dismissible pixel-art banner on the News page (`assets/copper-please-banner.png`, plus `-mobile.png` for narrow screens, rendered from the game's own scene). Below 560px the game switches to a phone layout.

`site/common.js` holds what both pages share: the top-bar price ticker, the logo and the helpers. `site/card.js` renders a news card. It is used both in the browser and at deploy time.

News cards are clickable as a whole: the headline link is stretched over the card (`.card-link::after`), so each card is still a single real link that works with middle-click, keyboard and screen readers. The search and source filter are kept in the URL (`?q=…&source=…`), so filtered views can be shared, and pressing `/` jumps to the search box. The top bar retracts while you scroll down and comes back as soon as you scroll up (`common.js`).

## SEO and the build step

`.github/workflows/pages.yml` runs `scripts/build-site.mjs` before deploying. It copies `site/` to `dist/` and:

- prerenders the latest 24 headlines into `index.html`, so crawlers and visitors without JavaScript see real stories instead of loading skeletons (the browser then re-renders the full list from `news.json`)
- adds an `ItemList` of `NewsArticle` JSON-LD for those headlines
- writes `sitemap.xml` (every page in `PAGES`) (with `lastmod` from the news update) and `robots.txt`
- points canonical and Open Graph URLs at the real Pages address (`SITE_URL`, taken from `actions/configure-pages`)

- adds the Google Search Console `google-site-verification` tag to `index.html` when the repository variable `GOOGLE_SITE_VERIFICATION` is set

The pages themselves carry the title and description, canonical URL, Open Graph and Twitter card tags, `WebSite` / `BreadcrumbList` structured data and a web app manifest.

### Getting found for "Ea-nasir copper"

1. The site's verification code is already in `site/index.html` (`google-site-verification`), so after a deploy you can just click **Verify** in Search Console and skip to step 3. The steps below are only for replacing it with a different code without editing the page (delete the tag from `index.html` first).
1. In [Google Search Console](https://search.google.com/search-console), add the site as a URL-prefix property, choose the **HTML tag** method and copy only the `content` value.
2. Save it as a repository variable: **Settings → Secrets and variables → Actions → Variables → `GOOGLE_SITE_VERIFICATION`**, then re-run **Deploy to GitHub Pages** and click **Verify**.
3. Submit `sitemap.xml`, and use **URL inspection → Request indexing** on `ea-nasir.html` and the home page. Do the same in Bing Webmaster Tools (it can import from Search Console).
4. Links from elsewhere matter most for a query that Wikipedia and history sites already rank for: share the Ea-nasir page and the game where the meme lives.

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
- **Link previews:** `site/assets/og-ea-nasir.jpg` and `og-copper-please.png` are the 1200×630 Open Graph / Twitter card images for the Ea-nasir page and the game. They are rendered by `node scripts/make-og-images.mjs` (needs Playwright with Chromium, and network access for Google Fonts). The game card reuses the game's own `drawScene()`. Re-run the script after changing the scene or the wording. Social sites cache previews, so after a change use their debuggers (e.g. the Facebook Sharing Debugger, LinkedIn Post Inspector) to refresh them.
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
