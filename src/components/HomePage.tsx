"use client";

import { PackFaces, usePackTurn } from "./PackTurn";
import { followScroll } from "./scrollMotion";

import Image, { brandUrl } from "@/components/BrandImage";
import NearMedia from "./NearMedia";

import { useState, type CSSProperties } from "react";
import { Dices, Music2, Plus } from "lucide-react";
import {
  products,
  flavors,
  flavorOrder,
  categories,
  sizeLabels,
  type Product,
} from "@/lib/products";
import { getProductLabels } from "@/lib/product-labels";
import { company } from "@/lib/company";
import { useLanguage } from "./SiteShell";
import Link from "./LocalizedLink";
import HomeDiscovery from "./HomeDiscovery";
import Campaign, { Brush, BreakPhoto, heroPackSizes } from "./Campaign";
import FlavourSwatch from "./FlavourSwatch";
import YolaLogo from "./YolaLogo";

const ranges = [
  {
    key: "stirred",
    packs: [
      "stirred-chocolate-500g",
      "stirred-nature-500g",
      "stirred-strawberry-500g",
    ],
  },
  {
    key: "drinkable",
    packs: [
      "drinkable-strawberry-330g",
      "drinkable-nature-330g",
      "drinkable-vanilla-330g",
    ],
  },
] as const;

function RangeLinks() {
  const { language, copy } = useLanguage();
  const fr = language === "fr";
  return (
    <section className="y-range page-container">
      <h2 ref={followScroll} className="y-heading">
        {fr ? "Explorez nos " : "Explore our "}
        <em>
          {fr ? "gammes" : "range"}
          <Brush />
        </em>
      </h2>
      <div className="y-range-panels">
        {ranges.map(({ key, packs }) => (
          <Link
            ref={followScroll}
            className={"y-range-panel is-" + key}
            href={"/products/category/" + key}
            key={key}
          >
            <div>
              <h3>
                {
                  copy.home[
                    key === "stirred" ? "stirredTitle" : "drinkableTitle"
                  ]
                }
              </h3>
              <p>
                {copy.home[key === "stirred" ? "stirredText" : "drinkableText"]}
              </p>
              <span className="y-panel-go">
                <Plus aria-hidden="true" size={17} />
                {copy.common.discover}
              </span>
            </div>
            <NearMedia margin={key === "stirred" ? 128 : 300}>
              <div
                className="y-range-packs"
                aria-hidden="true"
                style={
                  {
                    "--arc": `url(${brandUrl("/brand/effects/milk-arc.png", 640)})`,
                  } as CSSProperties
                }
              >
                {packs.map((slug) => (
                  <Image
                    src={products.find((p) => p.slug === slug)!.image}
                    alt=""
                    key={slug}
                    fill
                    loading="eager"
                    fetchPriority="low"
                    sizes={
                      slug === "stirred-nature-500g"
                        ? heroPackSizes
                        : "(max-width: 740px) and (min-resolution: 2.5dppx) 24vw, (max-width: 740px) 36vw, (max-width: 1360px) 16vw, 206px"
                    }
                  />
                ))}
              </div>
            </NearMedia>
          </Link>
        ))}
      </div>
      <Link href="/products" className="text-link">
        {copy.common.viewAll}
      </Link>
    </section>
  );
}

const picks = [
  ["stirred", "À la cuillère", "Spoonfuls"],
  ["drinkable", "À boire", "To drink"],
  ["family", "À partager", "To share"],
] as const;
type Mode = (typeof picks)[number][0];
const pool = (mode: Mode) =>
  products.filter((p) =>
    mode === "family"
      ? p.size === "2.5kg"
      : mode === "drinkable"
        ? p.category === "drinkable" && p.size === "330g"
        : p.category === "stirred" && p.size === "500g",
  );
const starter = pool("stirred").find((p) => p.flavor === "chocolate")!;

function Match() {
  const { language, copy } = useLanguage();
  const fr = language === "fr";
  const [mode, setMode] = useState<Mode>("stirred");
  const [pick, setPick] = useState<Product>(starter);
  const options = pool(mode).sort(
    (a, b) => flavorOrder.indexOf(a.flavor) - flavorOrder.indexOf(b.flavor),
  );
  const turn = usePackTurn(pick, options, setPick);
  const result = getProductLabels(pick, language);
  function choose(next: Mode) {
    const list = pool(next);
    setMode(next);
    setPick(list.find((p) => p.flavor === pick.flavor) ?? list[0]);
  }
  function shuffle() {
    const other = options.filter((p) => p.slug !== pick.slug);
    setPick(other[Math.floor(Math.random() * other.length)]);
  }
  return (
    <section id="yola-match" className="y-match" data-flavour={pick.flavor}>
      <svg
        className="y-wave"
        viewBox="0 0 1440 70"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill="var(--wash)"
          stroke="white"
          strokeWidth="5"
          d="M0 29C300 122 632 -20 943 19S1276 75 1440 12H1450V90H-10V29Z"
        />
      </svg>
      <div className="page-container y-match-in">
        <div className="y-match-copy">
          <h2>
            {fr ? "Une envie de " : "In the mood for "}
            <YolaLogo />
            {fr ? " ?" : "?"}
          </h2>
          <div
            className="y-choice"
            role="group"
            aria-label={fr ? "Comment le déguster ?" : "How do you enjoy it?"}
          >
            {picks.map(([key, f, e]) => (
              <button
                key={key}
                aria-pressed={mode === key}
                onClick={() => choose(key)}
              >
                {fr ? f : e}
              </button>
            ))}
          </div>
          <div
            className="y-choice-taste"
            role="group"
            aria-label={copy.products.flavor}
          >
            {flavorOrder.map((flavor) => {
              const yola = options.find((p) => p.flavor === flavor);
              return (
                yola && (
                  <button
                    key={flavor}
                    onClick={() => setPick(yola)}
                    className="flavour-choice"
                    aria-pressed={pick.slug === yola.slug}
                  >
                    <FlavourSwatch
                      flavor={flavor}
                      selected={pick.slug === yola.slug}
                    />
                  </button>
                )
              );
            })}
          </div>
          <button className="y-shuffle" onClick={shuffle}>
            <Dices size={22} />
            {fr ? "Surprenez-moi" : "Surprise me"}
          </button>
        </div>
        <Link
          ref={followScroll}
          className="y-match-result"
          {...turn.events}
          href={"/products/" + pick.slug}
        >
          <NearMedia>
            <Image
              className="y-match-splash"
              loading="eager"
              sizes="(max-width: 740px) and (min-resolution: 2.5dppx) 54vw, (max-width: 740px) 80vw, 500px"
              src="/brand/effects/milk-arc.png"
              width={550}
              height={360}
              alt=""
            />
          </NearMedia>
          <span className="y-match-pack">
            <NearMedia>
              <PackFaces
                product={pick}
                turn={turn}
                sizes="(max-width: 650px) and (min-resolution: 2.5dppx) 27vw, (max-width: 650px) 40vw, 238px"
                alt={result.alt}
              />
            </NearMedia>
          </span>
          <span className="y-match-name" aria-live="polite">
            <strong>
              <YolaLogo /> {flavors[language][pick.flavor]}
            </strong>
            <span>
              {categories[language][pick.category]} · {sizeLabels[pick.size]}
            </span>
          </span>
          <span className="button button-primary">
            {copy.common.viewProduct}
          </span>
        </Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { copy, language } = useLanguage();
  const fr = language === "fr";
  return (
    <>
      <Campaign />
      <RangeLinks />
      <Match />
      <section ref={followScroll} className="page-container y-social">
        <BreakPhoto />
        <div className="y-social-copy">
          <h2>
            {fr ? (
              <>
                La pause <YolaLogo />
              </>
            ) : (
              <>
                Take a <YolaLogo /> break
              </>
            )}
          </h2>
          <a
            className="button"
            href={company.yolaTikTok}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Music2 size={19} />
            {fr ? "Suivre YOLA sur TikTok" : "Follow YOLA on TikTok"}
          </a>
        </div>
      </section>
      <HomeDiscovery />
      <section className="y-partner">
        <div className="page-container">
          <div>
            <h2>{copy.home.reachTitle}</h2>
            <p>{copy.home.reachText}</p>
          </div>
          <Link className="button button-primary" href="/contact">
            {copy.common.contact}
          </Link>
        </div>
      </section>
    </>
  );
}
