# SOEICAM SEO and commercial-enquiry upgrade

## Scope

The bilingual site uses product photography, swipeable campaigns, flavour and format controls, and expandable descriptions. The catalogue and full product descriptions remain in server-rendered HTML. Outfit, Plus Jakarta Sans and Lobster are self-hosted through `next/font/local` with their licences in `public/fonts`.

See [agent readiness](agent-readiness.md) for the public catalogue tools and Markdown routes. The local implementation does not establish production indexing, search demand, traffic or sales.

## Before and after

| Area                | Confirmed before                                                        | Implemented                                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue rendering | Entire catalogue sat behind a useSearchParams/Suspense loading fallback | All 22 cards and product links are in the initial server HTML; interactive filters remain                                                          |
| Localisation        | Browser-only language state, default English HTML, no language URLs     | Complete /fr and /en pages, server-set fr-CM/en-CM, equivalent-page switching and query preservation                                               |
| Product copy        | Flavour-only H1, generic availability sentence                          | Compact product names, full description, taste, occasions, size/flavour alternatives and prefilled enquiry                                         |
| Metadata            | Generic English metadata, no canonicals or alternates                   | Page-specific bilingual titles/descriptions, self-canonicals, reciprocal hreflang, x-default French, social metadata                               |
| Discovery           | Catalogue filters were the main category journey                        | Four substantive range pages, professional/reseller page, two practical guides and contextual links                                                |
| Company             | Temporary website-development wording                                   | Finished corporate copy using verified Cameroonian ownership, YOLA relationship and contact presence                                               |
| Indexing            | No sitemap or robots handler                                            | 74 canonical URLs, API exclusions in robots.txt, Content-Signal policy and legacy redirects                                              |
| Structured data     | None                                                                    | Organization, WebSite, WebPage, Brand, Product, genuine flavour ProductGroups, BreadcrumbList and Article                                            |
| Enquiries           | Basic required-email mailto draft                                       | Qualified bilingual form, optional email, product preselection, customer types, consent, Hostinger SMTP integration and explicit external handoffs |
| Measurement         | No configured measurement                                               | Optional consent-gated GA4 hooks and Search Console verification setting; inactive without actual IDs                                              |

## Route inventory

The site has 37 routes per language under `/fr` and `/en`.

- Home, products, about, dairy, contact, professionals, privacy, store locator and website terms.
- `/products/category/stirred`, `/drinkable`, `/family`, `/professional` (the latter three also under `/products/category/`).
- The original 19 product slugs remain unchanged; three 250 g stirred-yogurt references bring the range to 22 products, listed in `src/lib/products.ts` and the metadata inventory.
- `/guides/stirred-or-drinking-yogurt` and `/guides/choosing-family-yogurt-formats`.

The root, catalogue, store locator, About, dairy, contact, terms and product URLs without a locale redirect to their French equivalents. Query parameters survive. Retired pricing routes and invalid products, categories, guides and languages return 404. Filter views use the full localised catalogue as their canonical URL.

The SEO audit generates `metadata-inventory.csv` and `qa-results.json` from a running site. A complete inventory contains 74 URLs with language, keyword target, title, description, H1 and canonical URL.

## Content and claims

Cards use compact product names. Detail pages keep the full text in expandable sections with visible controls. Metadata and image alternatives retain descriptive product information.

The user confirmed preserving existing product units: 250 g, 330 g and 500 g bottles; 250 g, 500 g, 1 kg, 2.5 kg and 10 kg stirred packs. The three new cups use the supplied 250 g product names, while their photographed lids show 250 ml. The packaging artwork is not relabelled. Existing URLs are unchanged apart from the language prefix. Some older source cups show 500 ml, while the existing product master uses 500 g; no conversion is claimed.

The photographed 10 kg pack is Nature Sucré. Professional copy makes suitability conditional, especially for sauces, marinades and shawarma. It is not promoted as an unsweetened cooking yogurt or a validated starter for kossam. No nutritional, medical, certification, ingredient-origin, fruit-piece, serving-yield, shelf-life or delivery guarantees have been invented.

Product schema describes the catalogue without publishing prices or suggesting live stock. Visitors can ask SOEICAM about supply through the professional page or product enquiry links. No public price table is available. Product rich-result eligibility remains unconfirmed because the site does not provide verified offers, reviews or aggregate ratings.

## Keyword strategy

These are intent-based editorial targets, not measured-volume claims:

| Intent          | French themes                                       | English themes                                       | Destination                     |
| --------------- | --------------------------------------------------- | ---------------------------------------------------- | ------------------------------- |
| Brand/company   | SOEICAM, yaourts YOLA Cameroun                      | SOEICAM Cameroon, YOLA yogurt                        | Home/About                      |
| Spoonable range | yaourt brassé YOLA, parfums et formats              | YOLA stirred yogurt, flavours and sizes              | Stirred category                |
| Bottle range    | yaourt à boire YOLA, 330 g                          | YOLA drinking yogurt, 330 g bottle                   | Drinkable category and variants |
| Household       | yaourt familial 1 kg, yaourt 2,5 kg                 | family yogurt packs, 1 kg yogurt                     | Family category and guide       |
| Trade           | fournisseur de yaourt, revendeur YOLA, distribution | yogurt supplier Cameroon, retailers and distributors | Professionals                   |
| Large packs     | yaourt YOLA 10 kg, approvisionnement restaurant     | 10 kg yogurt, professional pack enquiry              | Professional category/product   |
| Education       | brassé ou à boire, choisir son format               | stirred versus drinking yogurt, sharing formats      | Dairy and guides                |

Do not target unverified `sans sucre ajouté`, low-fat, probiotic or medical claims. Do not change gram units to match proposed ml keywords. Do not publish city doorway pages or imply distribution coverage outside the verified Yaoundé contact location. Validate demand and refine wording later with actual Search Console queries; no rankings are guaranteed.

## Measurement and operations

Optional events: `page_view`, `view_item`, `view_item_list`, `product_enquiry_click`, `whatsapp_click`, `phone_click`, `enquiry_started`, `professional_enquiry_started`, `email_draft_opened`, `generate_lead`, `distributor_enquiry_submitted`. Successful lead events fire only after SMTP accepts the message, never for a WhatsApp/email-draft launch. No form values are sent to analytics. URL query strings and referrers are excluded from explicit events.

Before enabling GA4, disable Enhanced Measurement's automatic page/form/outbound interactions and any automatic user-provided-data collection in the GA property; this application deliberately controls those events. Use no duplicate tag-manager installation. Set actual GA4/Search Console values only when approved. Confirm refusal, acceptance, withdrawal and DebugView events on the real property before treating measurement as operational.

Track impressions, clicks, indexed product URLs, FR/EN organic discovery, product engagement and accepted enquiries separately from external-app clicks. No baseline was available. Compare 28-day periods after deployment with attention to URL migration and seasonal changes.

## Verification checklist

- Run the production build, TypeScript checks and unit tests.
- Check the 74 localised pages for language, visible H1, metadata, canonical URLs, reciprocal language links and valid JSON-LD. Verify that all 22 product links and each product’s full copy are present in the initial HTML.
- Check legacy redirects, retired route 404s, sitemap entries, robots.txt and product enquiry preselection.
- Review the mobile menu, campaign controls, filters, quick view, expandable descriptions and language switching on desktop and mobile.
- After deployment, check actual mail delivery, production routing, Search Console inspection, external schema validation and performance on representative devices.

## Sources

- [Next.js internationalisation](https://nextjs.org/docs/app/guides/internationalization)
- [Google localised versions](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google product snippets](https://developers.google.com/search/docs/appearance/structured-data/product-snippet)
- [FAO milk processing](https://www.fao.org/dairy-production-products/processing/en/)
- [FAO dairy chain](https://www.fao.org/dairy-production-products/socio-economics/the-dairy-chain/en)
- [FAO collection and transport](https://www.fao.org/dairy-production-products/processing/collection-and-transport/en)
- [WHO listeriosis and food safety](https://www.who.int/news-room/fact-sheets/detail/listeriosis)

These are general industry references, not evidence of SOEICAM's particular manufacturing process.
