# SOEICAM agent readiness

## Scope

This document describes the local bilingual Next.js application. Deployment and checks on the production domain are separate steps.

The public catalogue contains 22 products. The product URLs, g/kg sales units, store-locator privacy controls and contact workflows remain available. The tools provide catalogue and company information only. They cannot access customer records, send enquiries, place orders, take payment or manage outlets.

## Requested checks

| # | Requirement | Implementation |
| --- | --- | --- |
| 1 | Parseable robots.txt | Static text route at /robots.txt, allows public content and disallows /api/. |
| 2 | Content Signals | `Content-Signal: search=yes, ai-train=no`. This declares a preference; it does not technically prevent copying or training. |
| 3 | Sitemap | /sitemap.xml lists 74 canonical URLs, 37 per language. |
| 4 | Sitemap pointer | Absolute https://soeicam.com/sitemap.xml directive in robots.txt. |
| 5 | Metadata and canonical | Public pages use the same canonical and language-alternate helpers. |
| 6 | Homepage JSON-LD | Server-rendered Organization, WebSite and WebPage blocks; Brand identifies Yola. |
| 7 | Complete company entity | Verified company name, legal name, website, logo, address, email, telephone and customer-service contact. No unverified opening hours or certifications. |
| 8 | External entity links | The site links to the YOLA TikTok profile. Organization.sameAs stays empty until SOEICAM confirms its corporate profiles. |
| 9 | Multiple schema types | Organization, Brand, WebSite, WebPage, Product, ProductGroup, BreadcrumbList and Article across relevant pages. |
| 10 | Company and legal links | Footer links About, Contact, Privacy and Terms; terms are bilingual website-use notes, not a complete sales contract or compliance guarantee. |
| 11 | Commercial enquiries | Visitors can ask SOEICAM about supply through the professional and contact pages. There is no public price table. |
| 12 | llms.txt | /llms.txt provides company context, bilingual key pages, all product links and agent resources. |
| 13 | Markdown negotiation | Known public pages return text/markdown for an explicit preferred Accept: text/markdown. Explicit /markdown/fr/... and /markdown/en/... alternatives are also available. |
| 14 | Link headers | Canonical, Markdown alternate, llms.txt describedby and MCP service-desc links on public HTML/negotiated responses. |
| 15 | WebMCP | Two read-only tools registered on page load when document.modelContext or legacy navigator.modelContext is supported. No compatibility shim pretends unsupported browsers have native WebMCP. |
| 16 | MCP discovery and service | Requested /.well-known/mcp/server-card.json compatibility card plus current /mcp/server-card discovery, backed by a working /mcp endpoint. |

## Public tool boundaries

MCP and WebMCP expose two read-only tools.

- `get_company_information` returns company details and links to the catalogue, professional enquiries and contact channels.
- `search_yola_products` searches by language, category, size and flavour. Results include product names, descriptions, images and URLs.

Reseller prices are absent from search results, discovery documents and Markdown. Each product’s Markdown links to an enquiry with that product selected. SOEICAM confirms commercial terms directly.

Unknown properties, unsupported enum values, excessive query lengths and invalid limits are rejected. The server limits request bodies to 32 KB and rejects unapproved Host/Origin values. Only the production domains and local development hosts are allowed; add an actual preview hostname deliberately if a hosted preview needs MCP access. There is no wildcard CORS access to the tool endpoint. Discovery cards are public with permissive CORS.

## Content negotiation and caching

Only an explicit acceptable text/markdown media range triggers Markdown; q=0 and higher-priority HTML are respected. Flight/prefetch requests are not rewritten. skipProxyUrlNormalize keeps their headers visible in Proxy. Negotiated responses use Vary: Accept and private, no-store to prevent an HTML/Markdown cache mix-up. Direct Markdown routes can be publicly cached for five minutes. Query parameters and cookies do not enter the Markdown body. Unknown pages stay 404. Root HTML retains its permanent French redirect; root Markdown returns the French representation directly.

Markdown is generated from the same public catalogue/content sources. The store-locator representation links to the interactive map rather than exposing backend data or claiming real-time stock.

## Standards and compatibility

WebMCP is an evolving browser API, not a guarantee of support in every browser. The current draft uses document.modelContext; navigator.modelContext remains feature-detected for older implementations. Cleanup is registered on unmount/locale changes.

MCP uses the official @modelcontextprotocol/server SDK 2.4.0 and a stateless Web-standard HTTP handler. Supported protocol versions are 2026-07-28, 2025-11-25, 2025-06-18 and 2025-03-26. The compatibility card mirrors SEP-1649 discovery at the exact requested path; the newer experimental Server Card format is also served at /mcp/server-card. These discovery formats should not be represented as a universally adopted final standard. Runtime initialize, tools/list and resources/list remain authoritative.

## Verification and deployment

Run these checks before release.

- `npm test` covers the removed pricing routes and data, shared tools, browser registration, SDK calls, payload limits and privacy controls.
- `npm run build` builds the Next.js application and checks TypeScript.
- `npm run qa:seo` checks initial HTML, metadata, schema, links, redirects, error responses and the sitemap against a running site.
- `npm run qa:agents` checks both Markdown forms for the 74 canonical URLs, headers, discovery documents and MCP calls. It expects HTTP 404 for the retired pricing paths in both languages, the unprefixed path and both direct Markdown paths.

Consult `docs/qa-results.json` and `docs/agent-qa-results.json` for the results of the last recorded runs. Local response timings do not measure field Core Web Vitals.

After deployment, check the production sitemap and the HTML and Markdown response headers. Confirm that Hostinger forwards requests to `POST /mcp`. Purge cached copies of retired pages, generated guides and discovery documents if needed. Inspect representative URLs in Search Console and check structured data with an external validator.

## Primary references

- [Next.js Proxy and Flight headers](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Content Signals](https://contentsignals.org/)
- [WebMCP draft](https://webmachinelearning.github.io/webmcp/)
- [Official MCP TypeScript SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/)
- [Web-standard serving](https://ts.sdk.modelcontextprotocol.io/v2/serving/web-standard.html)
- [Legacy client compatibility](https://ts.sdk.modelcontextprotocol.io/v2/serving/legacy-clients.html)
- [Original SEP-1649 proposal](https://github.com/modelcontextprotocol/modelcontextprotocol/issues/1649)
- [Current experimental Server Card extension](https://github.com/modelcontextprotocol/ext-server-card)
