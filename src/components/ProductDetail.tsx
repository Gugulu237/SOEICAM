"use client";

import { followScroll } from "./scrollMotion";

import { ChevronDown, MapPin, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "./LocalizedLink";
import FlavourSwatch from "@/components/FlavourSwatch";
import { ProductHeading } from "./YolaLogo";
import ProductCard, { PackStage } from "./ProductCard";
import { useLanguage } from "./SiteShell";
import {
  categories,
  flavorOrder,
  flavors,
  products,
  sizeLabels,
  type Product,
} from "@/lib/products";
import { getProductContent } from "@/lib/product-content";
import { categoryPath } from "@/lib/pages";
import { whatsappUrl } from "@/lib/company";
import { localizedPath } from "@/lib/locales";
import { track } from "@/lib/analytics";

export default function ProductDetail({ product }: { product: Product }) {
  const { copy, language } = useLanguage();
  const router = useRouter();
  const c = getProductContent(product, language);
  const fr = language === "fr";
  const range = products.filter((p) => p.category === product.category);
  const sameFormat = range
    .filter((p) => p.size === product.size)
    .sort(
      (a, b) => flavorOrder.indexOf(a.flavor) - flavorOrder.indexOf(b.flavor),
    );
  const sameFlavor = range.filter((p) => p.flavor === product.flavor);
  const related = [
    ...sameFormat.filter((p) => p.slug !== product.slug),
    ...sameFlavor.filter((p) => p.slug !== product.slug),
  ];
  const browse = sameFormat.length > 1 ? sameFormat : sameFlavor;
  const sizeName = (p: Product) =>
    fr ? sizeLabels[p.size] : sizeLabels[p.size].replace(",", ".");
  const enquiry = fr
    ? `Bonjour SOEICAM, je souhaite obtenir des informations sur ${c.name}. Merci de me communiquer les disponibilités et les modalités de commande.`
    : `Hello SOEICAM, I would like information about ${c.name}. Please share availability and ordering details.`;
  const event = (channel: string) =>
    track(channel === "whatsapp" ? "whatsapp_click" : "product_enquiry_click", {
      product_id: product.slug,
      language,
      channel,
    });

  return (
    <div className="yola-detail page-container">
      <nav
        className="yola-crumbs"
        aria-label={fr ? "Fil d’Ariane" : "Breadcrumb"}
      >
        <Link href="/products">{copy.nav.products}</Link>
        <span>/</span>
        <Link href={categoryPath(product.category)}>
          {categories[language][product.category]}
        </Link>
        <span>/</span>
        <span aria-current="page">
          {flavors[language][product.flavor]} {sizeName(product)}
        </span>
      </nav>
      <section ref={followScroll} className="yola-detail-layout">
        <PackStage
          product={product}
          choices={browse}
          onSelect={(next) => {
            router.push(localizedPath(language, `/products/${next.slug}`), {
              scroll: false,
            });
          }}
        />
        <div className="yola-detail-copy">
          <span className="range-label">
            {categories[language][product.category]}
          </span>
          <h1>
            <ProductHeading name={c.displayName} />
          </h1>
          <div className="yola-variant-options" id="flavours">
            <h2>{copy.products.flavor}</h2>
            <div
              className="yola-swatches"
              role="group"
              aria-label={copy.products.flavor}
            >
              {sameFormat.map((item) => (
                <Link
                  key={item.slug}
                  className="flavour-choice"
                  href={`/products/${item.slug}`}
                  aria-current={item.slug === product.slug ? "page" : undefined}
                  scroll={false}
                >
                  <FlavourSwatch
                    flavor={item.flavor}
                    selected={item.slug === product.slug}
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="yola-variant-options" id="sizes">
            <h2>{copy.products.format}</h2>
            <div className="yola-sizes">
              {sameFlavor.map((item) => (
                <Link
                  key={item.slug}
                  href={`/products/${item.slug}`}
                  aria-current={item.slug === product.slug ? "page" : undefined}
                  scroll={false}
                >
                  {sizeName(item)}
                </Link>
              ))}
            </div>
          </div>

          <div className="yola-detail-actions">
            <Link
              onClick={() => event("form")}
              className="button button-primary"
              href={`/contact?product=${product.slug}${product.size === "10kg" ? "&type=foodservice" : ""}`}
            >
              {product.size === "10kg"
                ? fr
                  ? "Demander des informations sur YOLA 10 kg"
                  : "Enquire about YOLA 10 kg packs"
                : copy.products.ask}
            </Link>
            <a
              onClick={() => event("whatsapp")}
              className="button button-outline"
              href={whatsappUrl(enquiry)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden size={18} /> WhatsApp
            </a>
          </div>
          {product.size !== "10kg" && (
            <Link href="/find-our-products" className="yola-find">
              <MapPin size={18} aria-hidden />
              {fr ? "Trouver un point de vente" : "Find a shop"}
            </Link>
          )}

          <div key={product.slug} className="yola-detail-folds">
            <details className="yola-fold">
              <summary>
                {fr ? "Le plaisir de ce format" : "Discover this format"}
                <ChevronDown size={20} aria-hidden />
              </summary>
              <dl className="yola-pack-specs">
                <div>
                  <dt>{copy.products.type}</dt>
                  <dd>{categories[language][product.category]}</dd>
                </div>
                <div>
                  <dt>{copy.products.flavor}</dt>
                  <dd>{flavors[language][product.flavor]}</dd>
                </div>
                <div>
                  <dt>{copy.products.format}</dt>
                  <dd>{sizeName(product)}</dd>
                </div>
              </dl>
              {c.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p>{copy.products.availability}</p>
              {(sameFormat.length > 1 || sameFlavor.length > 1) && (
                <div className="yola-range-links">
                  {sameFormat.length > 1 && (
                    <a href="#flavours">
                      {fr ? "Les autres parfums de ce format" : "Other flavours in this format"}
                    </a>
                  )}
                  {sameFlavor.length > 1 && (
                    <a href="#sizes">
                      {fr ? "Ce parfum, dans d'autres formats" : "This flavour in other sizes"}
                    </a>
                  )}
                </div>
              )}
            </details>
            <details className="yola-fold">
              <summary>
                {fr ? "Dégustation et conservation" : "Serving and storage"}
                <ChevronDown size={20} aria-hidden />
              </summary>
              <h2>{fr ? "Goût et texture" : "Taste and texture"}</h2>
              <p>{c.taste}</p>
              <h2>{fr ? "À savourer" : "Enjoy it"}</h2>
              <ul>
                {c.occasions.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p>
                {fr
                  ? "Suivez les indications de conservation et les informations figurant sur l'emballage."
                  : "Follow the storage instructions and product information on the packaging."}
              </p>
            </details>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="yola-related">
          <div className="yola-related-heading">
            <h2>{fr ? "D’autres YOLA à goûter" : "More YOLA to try"}</h2>
            <Link className="text-link" href="/products">
              {copy.common.viewAll}
            </Link>
          </div>
          <div className="yola-pack-grid">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
