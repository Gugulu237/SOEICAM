require("./register-ts.cjs");
const { parseHTML, DOMParser } = require("linkedom");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { products, categories, sizeLabels } = require("../src/lib/products.ts");
const { translations } = require("../src/lib/i18n.ts");
const { getProductContent } = require("../src/lib/product-content.ts");
const {
  pageContent,
  pagePath,
  categoryKeys,
  categoryPath,
  categoryContent,
} = require("../src/lib/pages.ts");
const { guides, guideSlugs } = require("../src/lib/guides.ts");
const base = process.env.QA_BASE_URL || "http://localhost:3010";
const site = "https://soeicam.com";
const paths = [
  ...Object.keys(pageContent.en).map(pagePath),
  ...categoryKeys.map(categoryPath),
  ...products.map((p) => `/products/${p.slug}`),
  ...guideSlugs.map((s) => `/guides/${s}`),
];
const rows = [];
const internal = new Set();
const failures = [];
const timings = [];

// Only count copy that a visitor can reveal in the server response. Text in
// hydration scripts, structured data or a click-loaded dialog doesn't qualify.
function checkDisclosures(document, lang, route, product) {
  const main = document.querySelector("main").cloneNode(true);
  for (const node of main.querySelectorAll(
    'script, style, noscript, template, dialog, [hidden], [inert], [aria-hidden="true"], .sr-only',
  )) node.remove();
  const panels = [...main.querySelectorAll("details")];
  for (const panel of panels) {
    assert(!panel.hasAttribute("open"), "long copy starts collapsed");
    const label = panel.firstElementChild;
    assert(label?.matches("summary") && label.textContent.trim(), "labelled disclosure");
  }
  const text = panels.map((panel) =>
    [...panel.children].slice(1).map((node) => node.textContent).join("\n"),
  ).join("\n");
  const expectCopy = (...parts) => {
    for (const part of parts)
      assert(text.includes(part), `Missing collapsed text: ${part.slice(0, 64)}`);
  };
  const { home, about, dairy, products: catalogue } = translations[lang];
  if (route === "/") {
    assert.equal(document.querySelector("main h1").textContent, pageContent[lang].home.h1);
    expectCopy(home.intro, home.exploreIntro, home.companyText, home.dairyText);
    assert(main.querySelector(`details a[href="/${lang}/find-our-products"]`));
  }
  if (route === "/about")
    expectCopy(about.body, about.processText, about.brandText, about.distributionText, about.brandTextLong);
  if (route === "/dairy")
    expectCopy(dairy.contextText, ...dairy.steps.map((step) => step.body));
  const guide = guideSlugs.find((slug) => route === `/guides/${slug}`);
  if (guide) expectCopy(...guides[lang][guide].sections.map((section) => section.text));
  if (route === "/products") {
    expectCopy(catalogue.intro);
    for (const { category, size } of products) {
      const href = `/${lang}${categoryPath(category)}#size-${size}`;
      const label = lang === "fr" ? sizeLabels[size] : sizeLabels[size].replace(",", ".");
      assert.equal(main.querySelector(`details h2 a[href="${href}"]`)?.textContent,
        `${categories[lang][category]} ${label}`, href);
    }
  }
  const category = categoryKeys.find((key) => route === categoryPath(key));
  if (category) {
    expectCopy(...categoryContent[lang][category].paragraphs);
    for (const p of products.filter((p) => p.category === category))
      assert(main.querySelector(`[id="size-${p.size}"]`), "catalogue size link target");
  }
  if (product) {
    const copy = getProductContent(product, lang);
    expectCopy(...copy.paragraphs, copy.taste, ...copy.occasions, catalogue.availability);
  }
}

async function main() {
  for (const lang of ["fr", "en"])
    for (const route of paths) {
      const urlPath = `/${lang}${route === "/" ? "" : route}`;
      try {
        const start = performance.now();
        const response = await fetch(base + urlPath, {
          headers: { "user-agent": "Googlebot" },
        });
        timings.push(performance.now() - start);
        assert.equal(response.status, 200, urlPath);
        const html = await response.text();
        const { document } = parseHTML(html);
        const directives = [
          response.headers.get("x-robots-tag"),
          ...[...document.querySelectorAll('meta[name="robots"], meta[name="googlebot"]')]
            .map((tag) => tag.getAttribute("content")),
        ];
        assert.doesNotMatch(directives.join(" "), /\b(noindex|none)\b/i, "indexable page");
        assert.equal(document.documentElement.lang, `${lang}-CM`);
        assert.equal(
          document.querySelectorAll("main h1").length,
          1,
          "exactly one H1",
        );
        const title = document.querySelector("title")?.textContent;
        const description = document
          .querySelector('meta[name="description"]')
          ?.getAttribute("content");
        const canonical = document
          .querySelector('link[rel="canonical"]')
          ?.getAttribute("href");
        assert(title && description);
        assert.equal(canonical, site + urlPath);
        for (const other of ["fr", "en"]) {
          const alternate = [
            ...document.querySelectorAll('link[rel="alternate"]'),
          ].find(
            (link) =>
              (link.getAttribute("hreflang") ||
                link.getAttribute("hrefLang")) === `${other}-CM`,
          );
          assert.equal(
            alternate?.getAttribute("href"),
            `${site}/${other}${route === "/" ? "" : route}`,
          );
        }
        for (const image of document.querySelectorAll("img")) {
          assert(image.hasAttribute("alt"), "image alt attribute");
          const src = new URL(image.getAttribute("src"), site);
          const file = src.pathname === "/_next/image"
            ? src.searchParams.get("url")
            : src.pathname;
          if (file?.startsWith("/brand/") || file?.startsWith("/yola-media/")) {
            assert(fs.existsSync(path.join(__dirname, "../public", decodeURIComponent(file))), `Missing image: ${file}`);
          }
          const candidates = image.getAttribute("srcSet") || image.getAttribute("srcset") || "";
          for (const entry of candidates.split(",")) {
            const variant = entry.trim().split(/\s+/)[0];
            if (!variant.startsWith("/yola-media/")) continue;
            assert(fs.statSync(path.join(__dirname, "../public", variant)).size > 0,
              `Empty image variant: ${variant}`);
          }
        }
        if (route === "/") {
          assert(document.querySelector(".y-hero + .y-range + .y-match + .y-social"));
          assert(document.querySelector('.y-social-play[aria-haspopup="dialog"]'));
          assert(!document.querySelector('video, link[as="video"]'), "film loads only on demand");
        }
        for (const script of document.querySelectorAll(
          'script[type="application/ld+json"]',
        )) {
          const data = JSON.parse(script.textContent);
          assert(data["@type"]);
          const serial = JSON.stringify(data);
          assert(
            !/"(?:Offer|AggregateRating|Review)"/.test(serial),
            "no fabricated commerce data",
          );
        }
        for (const a of document.querySelectorAll("a[href]")) {
          const href = a.getAttribute("href");
          if (
            href.startsWith("/") &&
            !href.startsWith("//") &&
            !href.startsWith("/_next")
          )
            internal.add(href.split(/[?#]/)[0]);
        }
        if (route === "/products" || route.startsWith("/products/category/")) {
          const packs = document.querySelectorAll("main .yola-lineup-pack img");
          assert.equal(packs.length, route.endsWith("/professional") ? 1 : 3,
            "the range banner links to the featured product photos");
        }
        if (route === "/products") {
          const cardLinks = [
            ...document.querySelectorAll("main .product-card-main"),
          ].map((a) => a.getAttribute("href"));
          assert.equal(
            cardLinks.length,
            products.length,
            "catalogue is complete without JavaScript",
          );
          assert(!document.querySelector(".catalog-loading"));
          assert.equal(
            document.querySelectorAll(".product-card-description").length,
            0,
            "catalogue cards show names without descriptions",
          );
          const names = [
            ...document.querySelectorAll("main .product-card h3"),
          ].map((heading) => heading.textContent);
          assert.deepEqual(
            new Set(names),
            new Set(
              products.map((p) => getProductContent(p, lang).displayName),
            ),
          );
        }
        const product = products.find((p) => route === `/products/${p.slug}`);
        checkDisclosures(document, lang, route, product);
        if (product) {
          const copy = getProductContent(product, lang);
          assert.equal(
            document.querySelector("h1").textContent,
            copy.displayName,
          );
          assert.equal(
            document.querySelectorAll(".detail-intro").length,
            0,
            "no short description below the product title",
          );
        }
        rows.push({
          url: site + urlPath,
          language: `${lang}-CM`,
          primary_keyword: product
            ? getProductContent(product, lang).name
            : document.querySelector("h1").textContent,
          title,
          meta_description: description,
          h1: document.querySelector("h1").textContent,
          canonical,
        });
      } catch (error) {
        failures.push(`${urlPath}: ${error.message}`);
      }
    }
  for (const route of internal) {
    const result = await fetch(base + route, { redirect: "manual" });
    if (result.status !== 200)
      failures.push(`Internal link ${route}: ${result.status}`);
  }
  for (const route of [
    "/",
    "/products",
    "/about",
    "/contact",
    "/dairy",
    ...products.map((p) => `/products/${p.slug}`),
  ]) {
    const response = await fetch(base + route + "?test=preserved", {
      redirect: "manual",
    });
    if (
      response.status !== 308 ||
      response.headers.get("location") !==
        `/fr${route === "/" ? "" : route}?test=preserved`
    )
      failures.push(`Legacy redirect: ${route}`);
  }
  for (const route of [
    "/fr/products/not-a-product",
    "/en/products/category/missing",
    "/de",
    "/en/guides/missing",
  ]) {
    const response = await fetch(base + route);
    if (response.status !== 404) failures.push(`Expected 404: ${route}`);
  }
  const xml = await (await fetch(base + "/sitemap.xml")).text();
  const sitemap = new DOMParser().parseFromString(xml, "text/xml");
  assert.equal(sitemap.querySelectorAll("url > loc").length, paths.length * 2);
  const robots = await (await fetch(base + "/robots.txt")).text();
  assert(robots.includes("Sitemap: https://soeicam.com/sitemap.xml"));
  assert(!robots.includes("Disallow: /\n"));
  for (const p of products)
    assert(
      fs.existsSync(path.join(__dirname, "../public", p.image)),
      `Missing image: ${p.image}`,
    );
  const prefilled = parseHTML(
    await (
      await fetch(
        base + "/fr/contact?product=stirred-nature-10kg&type=foodservice",
      )
    ).text(),
  ).document;
  assert(
    prefilled.querySelector(
      'select[name="product"] option[value="stirred-nature-10kg"][selected]',
    ),
  );
  assert(
    prefilled.querySelector(
      'select[name="customerType"] option[value="foodservice"][selected]',
    ),
  );
  assert.equal(
    (await fetch(base + "/api/enquiries")).status,
    503,
    "unconfigured SMTP is not presented as working",
  );
  for (const language of ["fr-CM", "en-CM"]) {
    const localRows = rows.filter((row) => row.language === language);
    assert.equal(
      new Set(localRows.map((row) => row.title)).size,
      paths.length,
      "unique titles per language",
    );
    assert.equal(
      new Set(localRows.map((row) => row.meta_description)).size,
      paths.length,
      "unique descriptions per language",
    );
  }
  const headers = [
    "url",
    "language",
    "primary_keyword",
    "title",
    "meta_description",
    "h1",
    "canonical",
  ];
  const csv = [headers, ...rows.map((r) => headers.map((k) => r[k]))]
    .map((row) =>
      row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","),
    )
    .join("\n");
  fs.writeFileSync(
    path.join(__dirname, "../docs/metadata-inventory.csv"),
    "\ufeff" + csv + "\n",
  );
  const summary = {
    pages_checked: rows.length,
    expected_pages: paths.length * 2,
    internal_links_checked: internal.size,
    products_per_language: products.length,
    sitemap_urls: sitemap.querySelectorAll("url > loc").length,
    legacy_redirects: products.length + 5,
    failures,
    local_response_ms_median: Math.round(
      timings.sort((a, b) => a - b)[Math.floor(timings.length / 2)],
    ),
    note: "HTTP/server-HTML checks, not visual browser QA, Google Search Console inspection or field Core Web Vitals.",
  };
  fs.writeFileSync(
    path.join(__dirname, "../docs/qa-results.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
