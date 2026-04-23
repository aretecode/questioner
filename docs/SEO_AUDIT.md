# SEO Audit

## Baseline Issues

- Public static pages had page-level `noindex, nofollow` robots meta tags.
- Vercel headers added `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` to the homepage, privacy policy, and terms pages.
- `robots.txt` disallowed all crawling.
- No sitemap was published or linked from `robots.txt`.
- Static public routes did not serve `sitemap.xml`.
- Public metadata existed, but indexability directives prevented discovery of the public pages.

## Changes Made

- Updated `robots.txt` to allow crawling and point crawlers to `https://questioner.dev/sitemap.xml`.
- Added `public/sitemap.xml` covering `/`, `/privacy-policy`, `/terms-of-use`, and `/open-source`.
- Served `sitemap.xml` through the same `src/static-site.ts` public route map as the rest of the static site.
- Removed public-page robots meta noindex directives from the homepage, privacy policy, terms page, and open-source credits page.
- Removed public-page `X-Robots-Tag` noindex headers from `vercel.json`.
- Kept dynamic/non-public app surfaces, including MCP/preflight/health/default app responses and widget-only HTML, out of search with noindex directives.
- Preserved existing canonical URLs, Open Graph images, Twitter cards, and structured data while making the pages discoverable.
- Added GitHub Issues as a support surface where support is listed, without replacing the existing support email.

## Intentionally Not Changed

- Homepage visible marketing body copy was not rewritten.
- Claim-related copy, citations, fact-check pages, data-catalog pages, and archive pages were not added or edited.
- The visible body content of the open-source credits page was not changed.
- SEO title and description copy was left as-is where changing it would amount to marketing copy work.

## Deferred Recommendations

- Consider revisiting public title and meta-description strategy after marketing copy is allowed to change.
- Consider adding richer structured data for support/contact points after the repo visibility and public support process are finalized.
- Consider adding stable changelog or release pages only if the product roadmap calls for public release-note content.

