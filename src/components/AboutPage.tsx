"use client";

import { followScroll } from "./scrollMotion";

import { useState } from "react";
import FlavourSwatch from "@/components/FlavourSwatch";
import YolaLogo from "@/components/YolaLogo";
import { Boxes, Factory, MapPin, Plus, Truck } from "lucide-react";
import { products } from "@/lib/products";
import { productName } from "@/lib/product-content";
import Link from "./LocalizedLink";
import { useLanguage } from "./SiteShell";
import { PackStage } from "./ProductCard";

// Editorial pages compare real catalogue items. The image and link always
// change together, including when a reader opens a specific size on mobile.
export function PackPreview({
  choices,
  label,
  showFlavours = false,
}: {
  choices: { slug: string; label: string }[];
  label: string;
  showFlavours?: boolean;
}) {
  const { copy, language } = useLanguage();
  const [selected, select] = useState(0);
  const items = choices.map((choice) => products.find((item) => item.slug === choice.slug));
  const product = items[selected];
  if (!product) return null;
  const name = productName(product, language);
  return (
    <div ref={followScroll} className="yola-preview">
      <PackStage
        choices={items.filter((item) => item !== undefined)}
        product={product}
        onSelect={(item) => select(items.indexOf(item))}
      />
      <div
        className={showFlavours ? "yola-preview-flavours" : "yola-switch"}
        role="group"
        aria-label={label}
      >
        {choices.map((choice, index) => {
          const option = items[index];
          if (!option) return null;
          return (
            <button
              key={choice.slug}
              type="button"
              className={showFlavours ? "flavour-choice" : undefined}
              aria-pressed={selected === index}
              onClick={() => select(index)}
            >
              {showFlavours ? (
                <FlavourSwatch flavor={option.flavor} selected={selected === index} />
              ) : (
                choice.label
              )}
            </button>
          );
        })}
      </div>
      <span className="yola-pack-caption" aria-live="polite" aria-atomic="true">
        <Link className="yola-link" href={`/products/${product.slug}`}>
          <span className="sr-only">{copy.common.viewProduct} · </span>{name}
        </Link>
      </span>
    </div>
  );
}

export default function AboutPage() {
  const { copy, language } = useLanguage();
  const fr = language === "fr";
  const activities = [
    { icon: Factory, title: copy.about.process, text: copy.about.processText },
    { icon: Boxes, title: copy.about.brand, text: copy.about.brandText },
    { icon: Truck, title: copy.about.distribution, text: copy.about.distributionText },
  ];
  return (
    <div className="yola-story">
      <section className="yola-cover">
        <div className="page-container yola-spread">
          <div className="yola-intro">
            <span className="yola-kicker">
              <MapPin size={18} aria-hidden /> {copy.about.eyebrow}
            </span>
            <h1>{copy.about.title}</h1>
            <p>{copy.about.lead}</p>
            <div className="yola-actions">
              <Link className="button button-primary" href="/products">
                {copy.common.explore}
              </Link>
              <Link className="yola-link" href="/find-our-products">
                {copy.nav.findProducts}
              </Link>
            </div>
          </div>
          <PackPreview
            showFlavours
            choices={[
              { slug: "stirred-strawberry-500g", label: fr ? "Fraise" : "Strawberry" },
              { slug: "stirred-nature-500g", label: fr ? "Nature" : "Natural" },
              { slug: "stirred-chocolate-500g", label: fr ? "Chocolat" : "Chocolate" },
            ]}
            label={fr ? "Choisir un parfum" : "Pick a flavour"}
          />
        </div>
      </section>
      <section className="page-container yola-columns">
        <div>
          <h2>{copy.about.whatTitle}</h2>
          <details className="yola-line">
            <summary>{copy.home.companyEyebrow}<Plus aria-hidden /></summary>
            <p>{copy.about.body}</p>
          </details>
          {activities.map(({ icon: Icon, title, text }) => (
            <details className="yola-line" key={title}>
              <summary><Icon aria-hidden />{title}<Plus aria-hidden /></summary>
              <p>{text}</p>
            </details>
          ))}
          <Link className="yola-link" href="/dairy">
            {copy.about.learn}
          </Link>
        </div>
        <div className="yola-feature">
          <span className="yola-kicker">{copy.common.brand}</span>
          <h2><YolaLogo />{copy.about.brandTitle.replace(/^YOLA/i, "")}</h2>
          <details className="yola-line">
            <summary>{fr ? "Les formats YOLA" : "YOLA pack sizes"}<Plus aria-hidden /></summary>
            <p>{copy.about.brandTextLong}</p>
          </details>
          <div className="yola-actions">
            <Link className="yola-link" href="/products/category/stirred">
              {copy.home.stirredTitle}
            </Link>
            <Link className="yola-link" href="/products/category/drinkable">
              {copy.home.drinkableTitle}
            </Link>
          </div>
        </div>
      </section>
      <section className="yola-ribbon">
        <div className="page-container">
          <div>
            <h2>{copy.about.contactTitle}</h2>
            <p>{copy.about.contactText}</p>
          </div>
          <Link className="button button-primary" href="/contact">
            {copy.common.contact}
          </Link>
        </div>
      </section>
    </div>
  );
}
