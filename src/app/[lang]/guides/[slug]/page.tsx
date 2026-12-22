import { notFound } from "next/navigation";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { PackPreview } from "@/components/AboutPage";
import JsonLd from "@/components/JsonLd";
import YolaLogo from "@/components/YolaLogo";
import { guides, guideSlugs } from "@/lib/guides";
import { routeLanguage } from "@/lib/route-language";
import { seo, absolute, breadcrumbSchema } from "@/lib/seo";
import { localizedPath } from "@/lib/locales";
import { company } from "@/lib/company";

type Props = { params: Promise<{ lang: string; slug: string }> };

export function generateStaticParams() {
  return guideSlugs.map((slug) => ({ slug }));
}
export const dynamicParams = false;

async function content(params: Props["params"]) {
  const lang = await routeLanguage(params);
  const { slug } = await params;
  const key = guideSlugs.find((s) => s === slug);
  if (!key) notFound();
  return { lang, key, c: guides[lang][key] };
}

export async function generateMetadata({ params }: Props) {
  const { lang, key, c } = await content(params);
  return seo(lang, `/guides/${key}`, `${c.title} | YOLA`, c.description);
}

function guideHeading(title: string) {
  const [before, after] = title.split(/\bYOLA\b/i);
  return after === undefined ? title : <>{before}<YolaLogo />{after}</>;
}

export default async function Page({ params }: Props) {
  const { lang, key, c } = await content(params);
  const fr = lang === "fr";
  const path = `/guides/${key}`;
  const family = key === "choosing-family-yogurt-formats";
  const formats = family
    ? [
        { slug: "stirred-nature-500g", label: "500 g" },
        { slug: "stirred-nature-1kg", label: "1 kg" },
        { slug: "stirred-nature-2.5kg", label: fr ? "2,5 kg" : "2.5 kg" },
      ]
    : [
        { slug: "stirred-strawberry-500g", label: fr ? "Brassé" : "Stirred" },
        { slug: "drinkable-strawberry-330g", label: fr ? "À boire" : "Drinking" },
      ];
  const compare = fr ? "Comparez les formats YOLA" : "Compare YOLA formats";
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: c.title,
          description: c.description,
          inLanguage: `${lang}-CM`,
          mainEntityOfPage: absolute(localizedPath(lang, path)),
          image: absolute("/brand/range-hero.png"),
          author: { "@type": "Organization", name: "SOEICAM", url: company.site },
          publisher: { "@id": `${company.site}/#organization` },
        }}
      />
      <JsonLd
        data={breadcrumbSchema(lang, [
          { name: fr ? "Accueil" : "Home", path: "/" },
          { name: fr ? "Filière laitière" : "Dairy knowledge", path: "/dairy" },
          { name: c.title, path },
        ])}
      />
      <article className="yola-story">
        <header className="yola-cover">
          <div className="page-container yola-spread">
            <div className="yola-intro">
              <Link className="yola-kicker" href={localizedPath(lang, "/dairy#guides")}>
                <BookOpen aria-hidden size={18} />
                {fr ? "Les guides YOLA" : "YOLA guides"}
              </Link>
              <h1>{c.title}</h1>
              <p>{c.description}</p>
            </div>
            <PackPreview choices={formats} label={compare} />
          </div>
        </header>
        <div className="page-container yola-columns">
          <div>
            {c.sections.map((section, index) => (
              <details key={section.title} className="yola-line" open={index === 0}>
                <summary>
                  <h2><span>{guideHeading(section.title)}</span><Plus aria-hidden /></h2>
                </summary>
                <p>{section.text}</p>
              </details>
            ))}
            <p className="yola-source">
              {fr
                ? "Repères généraux sur la transformation et la manipulation du lait · "
                : "General background on milk processing and handling · "}
              <a
                className="yola-link"
                href="https://www.fao.org/dairy-production-products/processing/en/"
                target="_blank"
                rel="noopener noreferrer"
              >
                FAO
              </a>
              .{" "}
              {fr
                ? "Les indications de l'étiquette de votre produit priment pour sa conservation."
                : "Follow your product's label for its storage requirements."}
            </p>
          </div>
          <aside className="yola-feature">
            <h2>{guideHeading(compare)}</h2>
            <nav className="yola-categories" aria-label={compare}>
              <Link href={localizedPath(lang, "/products/category/stirred")}>
                {fr ? "Yaourts brassés" : "Stirred yogurt"}
              </Link>
              <Link href={localizedPath(lang, "/products/category/drinkable")}>
                {fr ? "Yaourts à boire" : "Drinking yogurt"}
              </Link>
              <Link href={localizedPath(lang, "/products/category/family")}>
                {fr ? "Formats à partager" : "Sharing packs"}
              </Link>
            </nav>
            <Link className="yola-link" href={localizedPath(lang, "/contact")}>
              {fr ? "Poser une question à SOEICAM" : "Ask SOEICAM a question"}
            </Link>
          </aside>
        </div>
      </article>
    </>
  );
}
