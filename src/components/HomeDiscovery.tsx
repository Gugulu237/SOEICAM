"use client";
import { products } from "@/lib/products";
import { productDisplayName } from "@/lib/product-labels";
import Link from "./LocalizedLink";
import { useLanguage } from "./SiteShell";
export default function HomeDiscovery() {
  const { language, copy } = useLanguage();
  const fr = language === "fr";
  const formats = fr
    ? [
        [
          "Votre pause",
          "Bouteilles de 250 g, 330 g et 500 g, ou petits pots brassés de 250 g et 500 g : choisissez votre façon de savourer YOLA.",
          "/products",
        ],
        [
          "À partager",
          "Nature, Non Sucré ou Vanille en 1 kg ; Nature, Vanille ou Fraise en 2,5 kg.",
          "/products/category/family",
        ],
        [
          "Votre activité",
          "Revendeurs et professionnels : présentez vos besoins, du choix des références au format de 10 kg.",
          "/professionals",
        ],
      ]
    : [
        [
          "Your everyday break",
          "250 g, 330 g and 500 g bottles, or 250 g and 500 g stirred cups: find your way to enjoy YOLA.",
          "/products",
        ],
        [
          "Something to share",
          "Natural, Unsweetened or Vanilla in 1 kg; Natural, Vanilla or Strawberry in 2.5 kg.",
          "/products/category/family",
        ],
        [
          "For your business",
          "Retailers and professional buyers: discuss your needs, from a selection of flavours to the 10 kg pack.",
          "/professionals",
        ],
      ];
  return (
    <section className="page-container y-questions">
      <h2>{fr ? "Vos questions sur YOLA" : "Your questions about YOLA"}</h2>
      <div>
        <details>
          <summary>{copy.home.exploreTitle}</summary>
          <p>{copy.home.intro}</p>
          <p>{copy.home.exploreIntro}</p>
          <div className="y-featured">
            <Link href="/products">{copy.common.explore}</Link>
            <Link href="/find-our-products">{copy.nav.findProducts}</Link>
          </div>
        </details>
        <details>
          <summary>
            {fr
              ? "Un format pour chaque moment"
              : "A format for every occasion"}
          </summary>
          {formats.map(([title, text, href]) => (
            <p key={href}>
              <Link href={href}>{title}</Link> · {text}
            </p>
          ))}
        </details>
        <details>
          <summary>{copy.home.featuredTitle}</summary>
          <h3>{copy.home.featuredEyebrow}</h3>
          <div className="y-featured">
            {[
              "stirred-strawberry-500g",
              "stirred-chocolate-500g",
              "drinkable-vanilla-330g",
              "stirred-nature-2.5kg",
            ].map((slug) => {
              const product = products.find((p) => p.slug === slug)!;
              return (
                <Link key={slug} href={"/products/" + slug}>
                  {productDisplayName(product, language)}
                </Link>
              );
            })}
          </div>
        </details>
        <details>
          <summary>{copy.home.dairyTitle}</summary>
          <p>{copy.home.dairyText}</p>
          <Link href="/dairy">{copy.home.dairyEyebrow}</Link>
        </details>
        <details>
          <summary>
            {fr
              ? "Qui produit les yaourts YOLA ?"
              : "Who produces YOLA yogurt?"}
          </summary>
          <p>
            {fr
              ? "YOLA est la marque de yaourts produits et commercialisés par SOEICAM SARL, une entreprise camerounaise de transformation alimentaire."
              : "YOLA is the yogurt brand produced and commercialised by SOEICAM SARL, a Cameroonian food-processing company."}
          </p>
          <span className="eyebrow">{copy.home.eyebrow}</span>
          <h3>{copy.home.companyTitle}</h3>
          <p>{copy.home.companyText}</p>
          <Link href="/about">{copy.home.companyEyebrow}</Link>
        </details>
        <details>
          <summary>
            {fr
              ? "Quelles saveurs sont disponibles ?"
              : "Which flavours can I explore?"}
          </summary>
          <p>
            {fr
              ? "Nature, Non Sucré, Vanille, Fraise et Chocolat, selon la catégorie et le format. Le catalogue affiche chaque référence avec sa photo."
              : "Natural, Unsweetened, Vanilla, Strawberry and Chocolate, depending on category and pack size. Every variant has a photograph in the catalogue."}{" "}
            <Link href="/products">
              {fr ? "Voir la gamme" : "See the range"}
            </Link>
          </p>
        </details>
        <details>
          <summary>
            {fr
              ? "Comment demander un approvisionnement ?"
              : "How can I enquire about supply?"}
          </summary>
          <p>
            {fr
              ? "Indiquez votre ville, votre activité et les produits recherchés. SOEICAM confirmera les disponibilités et les modalités commerciales directement avec vous."
              : "Share your city, business type and the products you are interested in. SOEICAM will discuss availability and commercial terms directly with you."}{" "}
            <Link href="/contact">
              {fr ? "Faire une demande" : "Make an enquiry"}
            </Link>
          </p>
        </details>
      </div>
    </section>
  );
}
