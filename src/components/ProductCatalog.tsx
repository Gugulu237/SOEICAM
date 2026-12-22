"use client";

import Link from "./LocalizedLink";
import YolaLogo, { ProductHeading } from "@/components/YolaLogo";
import FlavourSwatch from "@/components/FlavourSwatch";
import { ChevronDown, Dices, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/SiteShell";
import { getProductContent } from "@/lib/product-content";
import {
  categories,
  flavorOrder,
  productTitle,
  products,
  sizeLabels,
  sizeOrder,
  type Category,
  type Flavor,
  type Product,
  type Size,
} from "@/lib/products";
import ProductCard, { PackLineup, PackStage } from "./ProductCard";
import { categoryKeys, categoryPath, categoryContent } from "@/lib/pages";

function QuickView({
  product,
  choices,
  onClose,
  onSelect,
}: {
  product: Product;
  choices: Product[];
  onClose: () => void;
  onSelect: (product: Product) => void;
}) {
  const { copy, language } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const index = choices.findIndex((p) => p.slug === product.slug);
  const content = getProductContent(product, language);
  function step(delta: number) {
    onSelect(choices[(index + delta + choices.length) % choices.length]);
  }

  useEffect(() => {
    const node = dialog.current!;
    const trigger = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = oldOverflow;
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      className="yola-peek-dialog"
      ref={dialog}
      aria-labelledby="preview-name"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
    >
      <div className="yola-peek-layout">
        <button
          type="button"
          className="yola-peek-close"
          aria-label={copy.common.close}
          onClick={onClose}
        >
          <X size={21} />
        </button>
        <PackStage product={product} choices={choices} onSelect={onSelect} />
        <div className="yola-peek-copy">
          <div aria-live="polite" aria-atomic="true">
            <span className="range-label">
              {categories[language][product.category]}
            </span>
            <h2 id="preview-name">
              <ProductHeading name={content.displayName} />
            </h2>
            <p>{content.taste}</p>
          </div>
          <Link
            className="button button-primary"
            href={`/products/${product.slug}`}
            onNavigate={onClose}
          >
            {copy.common.viewProduct}
          </Link>
          {choices.length > 1 && (
            <div className="yola-peek-nav">
              <button type="button" onClick={() => step(-1)}>
                {copy.common.prev}
              </button>
              <span>
                {index + 1} / {choices.length}
              </span>
              <button type="button" onClick={() => step(1)}>
                {copy.common.next}
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

const usages = ["individual", "family", "professional"] as const;
type Filters = {
  category: Category | "all";
  size: Size | "all";
  flavor: Flavor | "all";
  usage: (typeof usages)[number] | "all";
  q: string;
};
const empty: Filters = {
  category: "all",
  size: "all",
  flavor: "all",
  usage: "all",
  q: "",
};
function readFilters(): Filters {
  const params = new URLSearchParams(window.location.search);
  return {
    category:
      (["stirred", "drinkable"] as const).find(
        (k) => k === params.get("category"),
      ) ?? "all",
    size: sizeOrder.find((k) => k === params.get("size")) ?? "all",
    flavor: flavorOrder.find((k) => k === params.get("flavor")) ?? "all",
    usage: usages.find((k) => k === params.get("usage")) ?? "all",
    q: params.get("q") ?? "",
  };
}

function searchable(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll(",", ".")
    .replace(/[\s-]+/g, "");
}

// Lead with the two ranges with the widest choice of flavours.
const grouped = (["stirred", "drinkable"] as const).map((category) => {
  const lead = category === "stirred" ? "500g" : "330g";
  const sizes: Size[] = [lead, ...sizeOrder.filter((size) => size !== lead)];
  return {
    category,
    items: sizes.flatMap((size) =>
      products.filter((p) => p.category === category && p.size === size),
    ),
  };
});
const poster = [
  "drinkable-strawberry-330g",
  "stirred-nature-500g",
  "drinkable-vanilla-330g",
]
  .map((slug) => products.find((p) => p.slug === slug)!)
  .filter(Boolean);

export default function ProductCatalog() {
  const { copy, language } = useLanguage();
  const fr = language === "fr";
  const [filters, setFilters] = useState(empty);
  const [expanded, setExpanded] = useState(false);
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const { category, flavor, size, usage, q } = filters;

  useEffect(() => {
    const sync = () => {
      const next = readFilters();
      setFilters(next);
      setExpanded(next.usage !== "all" || next.size !== "all");
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  function update(changes: Partial<Filters>) {
    const next = { ...filters, ...changes };
    setFilters(next);
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(next)) {
      if (value === empty[key as keyof Filters]) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    window.history.replaceState(null, "", url);
  }

  const results = grouped
    .map((group) => ({
      category: group.category,
      items: group.items.filter((p) => {
        if (category !== "all" && p.category !== category) return false;
        if (size !== "all" && p.size !== size) return false;
        if (flavor !== "all" && p.flavor !== flavor) return false;
        if (
          usage === "individual" &&
          !["250g", "330g", "500g"].includes(p.size)
        )
          return false;
        if (usage === "family" && p.size !== "1kg" && p.size !== "2.5kg")
          return false;
        if (usage === "professional" && p.size !== "10kg") return false;
        if (!q.trim()) return true;
        const content = getProductContent(p, language);
        const terms = [
          content.name,
          content.displayName,
          productTitle(p, language),
          p.slug,
        ];
        const haystack = terms.map(searchable).join(" ");
        return q
          .trim()
          .split(/\s+/)
          .every((word) => haystack.includes(searchable(word)));
      }),
    }))
    .filter((group) => group.items.length);
  const choices = results.flatMap((group) => group.items);
  const extraCount = Number(size !== "all") + Number(usage !== "all");
  const filtered =
    category !== "all" || flavor !== "all" || q || extraCount > 0;
  const available = products.filter(
    (p) => category === "all" || p.category === category,
  );
  const title = copy.products.title.split("YOLA");

  return (
    <div className="yola-browser">
      <section className="yola-range-banner">
        <div className="page-container yola-range-inner">
          <div className="yola-range-copy">
            <span className="range-label">{copy.products.eyebrow}</span>
            <h1>
              {title[0]}
              <YolaLogo />
              {title[1]}
            </h1>
            <button
              type="button"
              className="button button-primary yola-surprise"
              aria-haspopup="dialog"
              onClick={() => {
                const pool = choices.length ? choices : products;
                setQuickProduct(pool[Math.floor(Math.random() * pool.length)]);
              }}
            >
              <Dices aria-hidden size={21} />
              {fr ? "Surprenez-moi" : "Surprise me"}
            </button>
          </div>
          <PackLineup items={poster} />
        </div>
      </section>

      <section
        className="page-container yola-browser-body"
        aria-label={copy.products.title}
      >
        <div className="yola-browser-controls">
          <div
            className="yola-range-tabs"
            role="group"
            aria-label={copy.products.type}
          >
            {(["all", "stirred", "drinkable"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => {
                  const compatible = products.filter(
                    (p) => item === "all" || p.category === item,
                  );
                  update({
                    category: item,
                    size: compatible.some((p) => p.size === size)
                      ? size
                      : "all",
                    flavor: compatible.some((p) => p.flavor === flavor)
                      ? flavor
                      : "all",
                    usage:
                      item === "drinkable" &&
                      (usage === "family" || usage === "professional")
                        ? "all"
                        : usage,
                  });
                }}
              >
                {copy.products[item]}
              </button>
            ))}
          </div>
          <label className="yola-search">
            <Search size={19} aria-hidden />
            <span className="sr-only">{copy.products.search}</span>
            <input
              type="search"
              value={q}
              onChange={(event) => update({ q: event.target.value })}
              placeholder={fr ? "Parfum ou format" : "Flavour or size"}
            />
          </label>
          <button
            className="yola-filter-toggle"
            type="button"
            aria-expanded={expanded}
            aria-controls="yola-more-filters"
            onClick={() => setExpanded(!expanded)}
          >
            <SlidersHorizontal size={17} aria-hidden />
            {fr ? "Filtres" : "Filters"}
            {extraCount > 0 && ` (${extraCount})`}
          </button>
        </div>
        <div
          id="yola-more-filters"
          className="yola-more-filters"
          hidden={!expanded}
        >
          <label>
            <span className="sr-only">{copy.products.size}</span>
            <select
              value={size}
              onChange={(e) =>
                update({ size: e.target.value as Filters["size"] })
              }
            >
              <option value="all">{copy.products.allSizes}</option>
              {sizeOrder
                .filter((s) => available.some((p) => p.size === s))
                .map((item) => (
                  <option key={item} value={item}>
                    {fr ? sizeLabels[item] : sizeLabels[item].replace(",", ".")}
                  </option>
                ))}
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
          <label>
            <span className="sr-only">{fr ? "Usage" : "Occasion"}</span>
            <select
              value={usage}
              onChange={(e) =>
                update({ usage: e.target.value as Filters["usage"] })
              }
            >
              <option value="all">
                {fr ? "Tous les usages" : "All occasions"}
              </option>
              <option value="individual">
                {fr ? "Petits formats" : "Smaller formats"}
              </option>
              {category !== "drinkable" && (
                <>
                  <option value="family">
                    {fr ? "À partager" : "Sharing"}
                  </option>
                  <option value="professional">
                    {fr ? "Professionnel" : "Professional"}
                  </option>
                </>
              )}
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
        </div>

        <div className="yola-browser-summary">
          <div
            className="yola-swatches"
            role="group"
            aria-label={copy.products.flavor}
          >
            {flavorOrder
              .filter((f) => available.some((p) => p.flavor === f))
              .map((item) => (
                <button
                  type="button"
                  key={item}
                  className="flavour-choice"
                  aria-pressed={flavor === item}
                  onClick={() =>
                    update({ flavor: item === flavor ? "all" : item })
                  }
                >
                  <FlavourSwatch flavor={item} selected={flavor === item} />
                </button>
              ))}
          </div>
          <div className="yola-result-count">
            <span role="status">
              {choices.length}{" "}
              {choices.length === 1
                ? copy.products.countSingular
                : copy.products.count}
            </span>
            {filtered && (
              <button type="button" onClick={() => update(empty)}>
                {copy.products.reset} <X size={15} aria-hidden />
              </button>
            )}
          </div>
        </div>
        {results.map((group) => (
          <section className="yola-product-group" key={group.category}>
            <h2>{categories[language][group.category]}</h2>
            <div className="yola-pack-grid">
              {group.items.map((product) => (
                <ProductCard
                  key={product.slug}
                  product={product}
                  onQuickView={setQuickProduct}
                />
              ))}
            </div>
          </section>
        ))}
        {!choices.length && (
          <div className="yola-empty">
            <p>{copy.products.empty}</p>
            <button
              className="button button-outline"
              type="button"
              onClick={() => update(empty)}
            >
              {copy.products.reset}
            </button>
          </div>
        )}

        <details className="yola-fold">
          <summary>
            {fr ? "Choisir son yaourt YOLA" : "Choosing your YOLA yogurt"}{" "}
            <ChevronDown size={20} aria-hidden />
          </summary>
          <p>{copy.products.intro}</p>
          <nav
            className="yola-format-index"
            aria-label={fr ? "Tous les formats YOLA" : "All YOLA pack sizes"}
          >
            {grouped.map(({ category, items }) => (
              <div key={category}>
                {sizeOrder
                  .filter((size) => items.some((item) => item.size === size))
                  .map((size) => (
                    <h2 key={size}>
                      <Link href={`${categoryPath(category)}#size-${size}`}>
                        {categories[language][category]}{" "}
                        {fr ? sizeLabels[size] : sizeLabels[size].replace(",", ".")}
                      </Link>
                    </h2>
                  ))}
              </div>
            ))}
          </nav>
        </details>
        <nav
          className="yola-range-links"
          aria-label={fr ? "Gammes YOLA" : "YOLA ranges"}
        >
          {categoryKeys.map((key) => (
            <Link key={key} href={categoryPath(key)}>
              {categoryContent[language][key].title}
            </Link>
          ))}
        </nav>
      </section>

      {quickProduct && (
        <QuickView
          product={quickProduct}
          choices={choices.length ? choices : products}
          onClose={() => setQuickProduct(null)}
          onSelect={setQuickProduct}
        />
      )}
    </div>
  );
}
