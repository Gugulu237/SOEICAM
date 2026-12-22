"use client";

import { PackFaces, usePackTurn } from "./PackTurn";
import { followScroll } from "./scrollMotion";

import Image from "@/components/BrandImage";
import NearMedia from "./NearMedia";
import { Eye, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import Link from "./LocalizedLink";
import { useLanguage } from "./SiteShell";
import { getProductLabels } from "@/lib/product-labels";
import { categories, type Product } from "@/lib/products";

export default function ProductCard({
  product,
  onQuickView,
}: {
  product: Product;
  onQuickView?: (product: Product) => void;
}) {
  const { language, copy } = useLanguage();
  const content = getProductLabels(product, language);
  // Bottle names already include the category. Keep that suffix in the
  // heading and style it as the category label instead of repeating it.
  const [title, bottleType] = content.displayName.split(
    /( (?:Yaourt à Boire|Drinking Yogurt))$/,
  );
  return (
    <article className="product-card yola-tile">
      <Link
        href={`/products/${product.slug}`}
        prefetch={false}
        className="product-card-main"
        aria-label={content.name}
      >
        <div ref={followScroll} className="yola-tile-art">
          <NearMedia>
            <Image
              src={product.image}
              alt={content.alt}
              loading="eager"
              fill
              sizes="(max-width: 640px) and (min-resolution: 2.5dppx) 23vw, (max-width: 640px) 34vw, (max-width: 980px) 24vw, 205px"
            />
          </NearMedia>
        </div>
        <div className="yola-tile-caption">
          {!bottleType && <span>{categories[language][product.category]}</span>}
          <h3>
            {title}
            {bottleType && <span>{bottleType}</span>}
          </h3>
        </div>
      </Link>
      {onQuickView && (
        <button
          className="yola-peek"
          type="button"
          aria-haspopup="dialog"
          aria-label={`${copy.common.viewImage} · ${content.displayName}`}
          title={copy.common.viewImage}
          onClick={() => onQuickView(product)}
        >
          <Eye size={20} aria-hidden />
        </button>
      )}
    </article>
  );
}

// Each pack is a real link, so the display also works before hydration.
export function PackLineup({ items }: { items: Product[] }) {
  const { language } = useLanguage();
  return (
    <div ref={followScroll} className="yola-lineup" data-count={items.length}>
      <Image
        className="yola-lineup-arc"
        src="/brand/effects/milk-arc.png"
        alt=""
        fill
        sizes="(max-width: 640px) and (min-resolution: 2.5dppx) 67vw, (max-width: 640px) 100vw, 640px"
      />
      {items.map((item) => (
        <Link
          key={item.slug}
          href={`/products/${item.slug}`}
          prefetch={false}
          className="yola-lineup-pack"
        >
          <Image
            src={item.image}
            alt={getProductLabels(item, language).alt}
            loading="eager"
            sizes="(max-width: 640px) and (min-resolution: 2.5dppx) 21vw, (max-width: 640px) 31vw, 222px"
            fill
          />
        </Link>
      ))}
    </div>
  );
}

export function PackStage({
  product,
  choices,
  onSelect,
}: {
  product: Product;
  choices: Product[];
  onSelect: (product: Product) => void;
}) {
  const { language } = useLanguage();
  const fr = language === "fr";
  const [zoom, setZoom] = useState<string | null>(null);
  if (zoom && zoom !== product.slug) setZoom(null);
  const zoomed = zoom === product.slug;
  const turn = usePackTurn(product, choices, onSelect);
  const zoomLabel = fr ? "Agrandir la photo" : "Zoom product image";
  const normalLabel = fr ? "Réduire la photo" : "Zoom out";
  return (
    <div className="yola-stage">
      <Image
        src="/brand/effects/milk-arc.png"
        className="yola-stage-arc"
        alt=""
        fill
        sizes="(max-width: 720px) and (min-resolution: 2.5dppx) 67vw, (max-width: 720px) 100vw, 600px"
      />
      <button
        type="button"
        className="yola-stage-control"
        aria-label={zoomed ? normalLabel : zoomLabel}
        title={zoomed ? normalLabel : zoomLabel}
        data-zoom={zoomed}
        {...turn.events}
        onClick={() => setZoom(zoomed ? null : product.slug)}
        onPointerMove={(e) => {
          turn.events.onPointerMove(e);
          if (!zoomed || e.buttons || e.pointerType !== "mouse") return;
          const el = e.currentTarget;
          const rect = el.getBoundingClientRect();
          el.style.setProperty(
            "--zoom-x",
            `${(100 * (e.clientX - rect.left)) / rect.width}%`,
          );
          el.style.setProperty(
            "--zoom-y",
            `${(100 * (e.clientY - rect.top)) / rect.height}%`,
          );
        }}
        onPointerLeave={(e) => {
          turn.events.onPointerLeave(e);
          e.currentTarget.style.removeProperty("--zoom-x");
          e.currentTarget.style.removeProperty("--zoom-y");
        }}
      >
        <PackFaces
          product={product}
          turn={turn}
          alt={getProductLabels(product, language).alt}
          fill
          sizes="(max-width: 720px) and (min-resolution: 2.5dppx) 60vw, (max-width: 720px) 90vw, 570px"
        />
        <span className="yola-zoom-icon">
          {zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
        </span>
      </button>
    </div>
  );
}
