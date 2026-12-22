"use client";

import { BookOpen, Bubbles, Milk, Plus, Snowflake, Thermometer } from "lucide-react";
import { guides, guideSlugs } from "@/lib/guides";
import { PackPreview } from "./AboutPage";
import YolaLogo from "@/components/YolaLogo";
import Link from "./LocalizedLink";
import { useLanguage } from "./SiteShell";

const sources = [
  "https://www.fao.org/dairy-production-products/processing/",
  "https://www.fao.org/dairy-production-products/processing/collection-and-transport/",
  "https://www.fao.org/dairy-production-products/socio-economics/the-dairy-chain/en",
  "https://www.who.int/news-room/fact-sheets/detail/listeriosis",
];
const steps = [Milk, Thermometer, Bubbles, Snowflake];

export default function DairyPage() {
  const { copy, language } = useLanguage();
  const fr = language === "fr";
  const { dairy } = copy;
  const [beforeBrand, afterBrand] = dairy.ctaTitle.split(/\bYOLA\b/i);
  const sourceLabels = [dairy.source1, dairy.source2, dairy.source3, dairy.source4];
  return (
    <div className="yola-story">
      <section className="yola-cover">
        <div className="page-container yola-spread">
          <div className="yola-intro">
            <span className="yola-kicker"><Milk aria-hidden size={18} />{dairy.eyebrow}</span>
            <h1>{dairy.title}</h1>
            <p>{dairy.intro}</p>
            <div className="yola-actions">
              <a className="button button-primary" href="#process">
                {fr ? "Voir les étapes" : "Explore the steps"}
              </a>
              <a className="yola-link" href="#guides">
                {fr ? "Les guides YOLA" : "YOLA guides"}
              </a>
            </div>
          </div>
          <PackPreview
            label={fr ? "Choisir une texture" : "Pick a texture"}
            choices={[
              { slug: "stirred-nature-500g", label: copy.products.stirred },
              { slug: "drinkable-nature-330g", label: copy.products.drinkable },
            ]}
          />
        </div>
      </section>
      <div className="page-container yola-columns">
        <section id="process">
          <span className="yola-kicker">
            {fr ? "Les étapes générales" : "General processing steps"}
          </span>
          <h2>{dairy.stepsTitle}</h2>
          <p>{dairy.stepsIntro}</p>
          {dairy.steps.map((step, index) => {
            const Icon = steps[index] ?? Milk;
            return (
              <details className="yola-line" key={step.title} name="dairy-steps" open={index === 0}>
                <summary><Icon aria-hidden />{step.title}<Plus aria-hidden /></summary>
                <p>{step.body}</p>
              </details>
            );
          })}
          <details className="yola-line">
            <summary>{dairy.contextTitle}<Plus aria-hidden /></summary>
            <p>{dairy.contextText}</p>
            <a className="yola-link" href={sources[2]} target="_blank" rel="noopener noreferrer">
              {copy.common.source} · FAO
            </a>
          </details>
          <details className="yola-line">
            <summary>{dairy.sourcesTitle}<Plus aria-hidden /></summary>
            <ul>
              {sourceLabels.map((label, index) => (
                <li key={label}>
                  <a className="yola-link" href={sources[index]} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </section>
        <section id="guides" className="yola-reading">
          <h2>{fr ? <>Les guides <YolaLogo /></> : <><YolaLogo /> guides</>}</h2>
          {guideSlugs.map((slug) => {
            const guide = guides[language][slug];
            return (
              <article className="yola-guide" key={slug}>
                <h3><Link href={`/guides/${slug}`}>{guide.title}</Link></h3>
                <p>{guide.description}</p>
                <Link className="yola-link" href={`/guides/${slug}`}>
                  <BookOpen aria-hidden size={18} />
                  {fr ? "Lire le guide" : "Read the guide"}
                  <span className="sr-only"> · {guide.title}</span>
                </Link>
              </article>
            );
          })}
        </section>
      </div>
      <section className="yola-ribbon">
        <div className="page-container">
          <div>
            <h2>{beforeBrand}<YolaLogo />{afterBrand}</h2>
            <p>{dairy.ctaText}</p>
          </div>
          <Link className="button button-primary" href="/products">
            {copy.common.explore}
          </Link>
        </div>
      </section>
    </div>
  );
}
