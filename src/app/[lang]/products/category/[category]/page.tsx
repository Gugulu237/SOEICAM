import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import ProductCard, { PackLineup } from "@/components/ProductCard";
import YolaLogo from "@/components/YolaLogo";
import JsonLd from "@/components/JsonLd";
import {
  categoryKeys,
  categoryContent,
  categoryPath,
  inCategory,
} from "@/lib/pages";
import { products, sizeOrder, sizeLabels } from "@/lib/products";
import { routeLanguage } from "@/lib/route-language";
import { localizedPath } from "@/lib/locales";
import { seo, breadcrumbSchema, productSchema } from "@/lib/seo";
type Props = { params: Promise<{ lang: string; category: string }> };
export function generateStaticParams() {
  return categoryKeys.map((category) => ({ category }));
}
export const dynamicParams = false;
async function content(params: Props["params"]) {
  const lang = await routeLanguage(params);
  const { category } = await params;
  const key = categoryKeys.find((k) => k === category);
  if (!key) notFound();
  return { lang, key, c: categoryContent[lang][key] };
}
export async function generateMetadata({ params }: Props) {
  const { lang, key, c } = await content(params);
  return seo(
    lang,
    categoryPath(key),
    `${c.title} | SOEICAM`,
    c.short +
      (lang === "fr"
        ? " Découvrez les parfums et les conditionnements, puis contactez SOEICAM pour votre demande."
        : " Explore flavours and packs, then contact SOEICAM for product information."),
  );
}
export default async function Page({ params }: Props) {
  const { lang, key, c } = await content(params);
  const fr = lang === "fr";
  const [beforeLogo, afterLogo] = c.title.split("YOLA");
  const selected = products.filter((p) => inCategory(p, key));
  const featuredSize = {
    stirred: "500g",
    drinkable: "330g",
    family: "2.5kg",
    professional: "10kg",
  }[key];
  const featured = selected.filter((p) => p.size === featuredSize).slice(0, 3);
  const groups = sizeOrder
    .map((size) => ({ size, items: selected.filter((p) => p.size === size) }))
    .filter((g) => g.items.length);
  return (
    <>
      <JsonLd
        data={breadcrumbSchema(lang, [
          { name: fr ? "Accueil" : "Home", path: "/" },
          { name: fr ? "Produits YOLA" : "YOLA products", path: "/products" },
          { name: c.title, path: categoryPath(key) },
        ])}
      />
      {groups
        .filter((g) => g.items.length > 1)
        .map((g) => (
          <JsonLd
            key={g.size}
            data={{
              "@context": "https://schema.org",
              "@type": "ProductGroup",
              name: `${key === "drinkable" ? (fr ? "Yaourt à boire" : "Drinking yogurt") : fr ? "Yaourt brassé" : "Stirred yogurt"} YOLA ${sizeLabels[g.size]}`,
              brand: { "@type": "Brand", name: "YOLA" },
              variesBy: "flavour",
              hasVariant: g.items.map((p) => productSchema(p, lang)),
            }}
          />
        ))}
      <section className="yola-range-banner" data-range={key}>
        <div className="page-container yola-range-inner">
          <div className="yola-range-copy">
            <Link
              className="range-label"
              href={localizedPath(lang, "/products")}
            >
              {fr ? "Tous les produits" : "All products"}
            </Link>
            <h1>
              {beforeLogo}
              <YolaLogo />
              {afterLogo}
            </h1>
            <p>{c.short}</p>
          </div>
          <PackLineup items={featured} />
        </div>
      </section>
      <section className="page-container yola-category">
        <nav
          className="yola-category-jump"
          aria-label={fr ? "Choisir un format" : "Choose a size"}
        >
          {groups.length > 1 &&
            groups.map((g) => (
              <a key={g.size} href={`#size-${g.size}`}>
                {fr ? sizeLabels[g.size] : sizeLabels[g.size].replace(",", ".")}
              </a>
            ))}
        </nav>
        {groups.map((g) => (
          <section
            className="yola-product-group"
            key={g.size}
            id={`size-${g.size}`}
          >
            <h2>
              {fr ? sizeLabels[g.size] : sizeLabels[g.size].replace(",", ".")}
            </h2>
            <div className="yola-pack-grid">
              {g.items.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          </section>
        ))}
        <details className="yola-fold">
          <summary>
            {fr ? "En savoir plus sur cette gamme" : "More about this range"}
            <ChevronDown size={20} aria-hidden />
          </summary>
          {c.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </details>
        <nav
          className="yola-range-links"
          aria-label={fr ? "Autres gammes" : "Other ranges"}
        >
          {categoryKeys
            .filter((k) => k !== key)
            .map((k) => (
              <Link key={k} href={localizedPath(lang, categoryPath(k))}>
                {categoryContent[lang][k].title}
              </Link>
            ))}
        </nav>
      </section>
      <section className="contact-band">
        <div className="page-container contact-band-inner">
          <div>
            <h2>{fr ? "Parlons de vos besoins" : "Tell us what you need"}</h2>
            <p>
              {fr
                ? "Disponibilité, choix des références et demandes commerciales auprès de SOEICAM."
                : "Discuss availability, product selection and commercial enquiries with SOEICAM."}
            </p>
          </div>
          <Link
            className="button button-light"
            href={localizedPath(
              lang,
              key === "professional"
                ? "/contact?product=stirred-nature-10kg&type=foodservice"
                : "/contact",
            )}
          >
            {fr ? "Nous contacter" : "Contact us"}
          </Link>
        </div>
      </section>
    </>
  );
}
