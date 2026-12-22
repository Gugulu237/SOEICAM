"use client";

import { PackFaces, usePackTurn } from "./PackTurn";
import { followScroll } from "./scrollMotion";

import Image from "@/components/BrandImage";
import NearMedia from "./NearMedia";
import { useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowUpRight, Play, X } from "lucide-react";
import { categories, flavors, products, sizeLabels } from "@/lib/products";
import { useLanguage } from "./SiteShell";
import Link from "./LocalizedLink";
import FlavourSwatch from "./FlavourSwatch";
import YolaLogo from "./YolaLogo";

const campaigns = [
  [
    "stirred-nature-500g",
    "nature",
    "Le grand classique de YOLA. Un goût de lait tout en douceur, légèrement sucré.",
    "The original YOLA flavour. Smooth and milky with a touch of sweetness.",
  ],
  [
    "stirred-unsweetened-500g",
    "nature",
    "La fraîcheur du lait, une pointe d’acidité et toute l’onctuosité du brassé YOLA.",
    "Milky, smooth and gently tangy. Enjoy the fresh taste of YOLA stirred yogurt.",
  ],
  [
    "stirred-strawberry-500g",
    "fraise",
    "Le goût de la fraise dans un yaourt brassé frais et onctueux, à savourer à la cuillère.",
    "A spoonful of creamy stirred yogurt, bursting with strawberry flavour.",
  ],
  [
    "drinkable-vanilla-330g",
    "vanille",
    "Une touche de vanille dans un yaourt à boire tout doux. Emportez-le bien frais.",
    "A smooth sip of vanilla drinking yogurt. Take it with you and enjoy it chilled.",
  ],
  [
    "stirred-chocolate-500g",
    "chocolat",
    "Des notes intenses de chocolat et la fraîcheur du yaourt dans la même cuillère.",
    "Rich chocolate notes meet the cool, creamy taste of yogurt in every spoonful.",
  ],
] as const;
const scenes = campaigns.map(([slug, background, fr, en]) => ({
  product: products.find((p) => p.slug === slug)!,
  background: "/brand/campaign/" + background + ".webp",
  fr,
  en,
}));
type Scene = (typeof scenes)[number];

const lineup = scenes.map((s) => s.product);

// The Nature pack in the first range card can reuse the hero download.
export const heroPackSizes =
  "(max-width: 740px) and (min-resolution: 2.5dppx) 38vw, (max-width: 740px) 56vw, (max-width: 1350px) 34vw, 490px";

export function Brush() {
  return (
    <svg
      className="y-brush"
      aria-hidden="true"
      viewBox="0 0 312 26"
      preserveAspectRatio="none"
    >
      <path
        fill="currentColor"
        d="M4 20Q142 -13 303 9C316 12 311 15 305 15Q163 2 9 26C1 26 -3 23 4 20Z"
      />
      <path fill="currentColor" d="M55 24Q182 1 278 17Q157 12 55 24Z" />
    </svg>
  );
}

function CampaignArt({
  scene,
  turn,
}: {
  scene: Scene;
  turn: ReturnType<typeof usePackTurn>;
}) {
  const { language } = useLanguage();
  const { product } = scene;
  const next = scenes.find((s) => s.product.slug === turn.incoming?.slug);
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (
      e.buttons ||
      e.pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty(
      "--tilt",
      ((e.clientX - rect.left) / rect.width - 0.5) * 22 + "deg",
    );
    e.currentTarget.style.setProperty(
      "--lift",
      ((e.clientY - rect.top) / rect.height - 0.5) * 18 + "px",
    );
  }
  return (
    <>
      {next && (
        <div
          className="y-next-wash"
          data-flavour={next.product.flavor}
          aria-hidden="true"
        />
      )}
      <div className="y-scene">
        {[scene, next].map(
          (art, i) =>
            art && (
              <div
                className={i ? "y-art y-next-art" : "y-art"}
                data-flavour={art.product.flavor}
                key={art.product.slug}
              >
                <Image
                  src={art.background}
                  fill
                  sizes="(max-width: 740px) and (min-resolution: 2.5dppx) 67vw, (max-width: 740px) 100vw, (max-width: 1650px) 65vw, 1200px"
                  alt=""
                  loading="eager"
                  draggable={false}
                />
              </div>
            ),
        )}
        <button
          type="button"
          className="y-lift"
          onClick={(e) =>
            turn.advance(e.currentTarget.closest<HTMLElement>(".y-hero")!)
          }
          onPointerMove={tilt}
          onPointerLeave={(e) => {
            e.currentTarget.style.removeProperty("--tilt");
            e.currentTarget.style.removeProperty("--lift");
          }}
          aria-label={
            language === "fr"
              ? "Passer au parfum suivant"
              : "Try the next flavour"
          }
        >
          <span className="y-float">
            <PackFaces
              product={product}
              turn={turn}
              className="y-pack"
              alt={`YOLA ${flavors[language][product.flavor]} · ${categories[language][product.category]} · ${sizeLabels[product.size]}`}
              sizes={heroPackSizes}
              preload
            />
          </span>
        </button>
      </div>
    </>
  );
}

const breakPhoto = "/brand/campaign/recre-fraise.webp";
const breakPhotoAlt = {
  fr: "Deux enfants lèvent chacun une bouteille de yaourt à boire YOLA Fraise à la récréation.",
  en: "Two children raise their bottles of YOLA strawberry drinking yogurt at break time.",
};

const film = "/films/la-pause-yola-v1.mp4";

export function BreakPhoto() {
  const { language, copy } = useLanguage();
  const fr = language === "fr";
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const title = fr ? "La pause YOLA" : "The YOLA break";
  const download = fr ? "Télécharger le film" : "Download video";

  function play() {
    // Mount the media only on demand, still inside the tap for iOS playback.
    flushSync(() => setOpen(true));
    dialog.current?.showModal();
    // If the browser requires a second tap, leave the native controls available.
    video.current?.play().catch(() => {});
  }
  function close() {
    dialog.current?.close();
  }

  return (
    <div className="y-social-pic">
      <NearMedia>
        <Image
          src={breakPhoto}
          loading="eager"
          alt={breakPhotoAlt[language]}
          fill
          sizes="(max-width: 820px) and (min-resolution: 2.5dppx) 61vw, (max-width: 820px) 92vw, (max-width: 1300px) 51vw, 690px"
          fetchPriority="low"
        />
      </NearMedia>
      <button
        ref={trigger}
        type="button"
        className="y-social-play"
        aria-haspopup="dialog"
        aria-label={fr ? "Regarder La pause YOLA" : "Watch the YOLA break"}
        aria-description={fr ? "20 secondes" : "20 seconds"}
        onClick={play}
      >
        <span>
          <Play size={17} fill="currentColor" aria-hidden />
          {fr ? "Regarder" : "Watch"}
          <time dateTime="PT20S">0:20</time>
        </span>
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="y-film"
          aria-label={title}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          onClose={() => {
            video.current?.pause();
            setOpen(false);
            setFailed(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          <div className="y-film-bar">
            <strong>{title}</strong>
            <button
              type="button"
              aria-label={copy.common.close}
              onClick={close}
            >
              <X size={22} aria-hidden />
            </button>
          </div>
          {failed ? (
            <div role="alert" className="y-film-error">
              {fr
                ? "La vidéo n’a pas pu être lue."
                : "The video couldn’t play."}
              <a href={film} download>
                {download}
              </a>
            </div>
          ) : (
            <video
              ref={video}
              src={film}
              aria-label={title}
              width="1280"
              height="720"
              controls
              playsInline
              preload="none"
              onError={() => setFailed(true)}
            >
              <track
                kind="captions"
                srcLang="fr"
                label="Français"
                src="/films/la-pause-yola-fr.vtt"
              />
              <track
                kind="subtitles"
                srcLang="en"
                label="English"
                src="/films/la-pause-yola-en.vtt"
                default={!fr}
              />
              <a href={film} download>
                {download}
              </a>
            </video>
          )}
          <Link
            className="y-film-product"
            href="/products/drinkable-strawberry-330g"
            prefetch={false}
            onClick={close}
          >
            {fr
              ? "Découvrir YOLA Fraise à boire"
              : "Explore YOLA Strawberry drinking yogurt"}
            <ArrowUpRight size={17} aria-hidden />
          </Link>
        </dialog>
      )}
    </div>
  );
}

export default function Campaign() {
  const { language, copy } = useLanguage();
  const fr = language === "fr";
  const [index, setIndex] = useState(0);

  const scene = scenes[index],
    product = scene.product;
  const step = (by: number) =>
    setIndex((prev) => (prev + by + scenes.length) % scenes.length);
  const turn = usePackTurn(product, lineup, (item) =>
    setIndex(lineup.indexOf(item)),
  );
  const name = flavors[language][product.flavor];
  const type = categories[language][product.category].toLowerCase();
  const size = sizeLabels[product.size];
  return (
    <section
      ref={followScroll}
      className="y-hero"
      data-flavour={product.flavor}
      data-long={name.length > 8}
      aria-labelledby="home-title"
      {...turn.events}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const by = e.key === "ArrowRight" ? 1 : -1;
        step(by);
        const target = e.target;
        if (target instanceof HTMLElement && target.closest(".y-samples")) {
          const buttons =
            e.currentTarget.querySelectorAll<HTMLButtonElement>(
              ".y-samples button",
            );
          buttons[(index + by + scenes.length) % scenes.length]?.focus({
            preventScroll: true,
          });
        }
      }}
    >
      <CampaignArt scene={scene} turn={turn} />
      <div className="y-hero-in">
        <div className="y-copy">
          <h1 id="home-title">{copy.home.hero}</h1>
          <div aria-live="polite" aria-atomic="true">
            <div className="y-flavour-title">
              <YolaLogo hero />{" "}
              <span className="y-taste" key={name}>
                {name}
                <Brush />
              </span>
            </div>
            <p className="y-line">{scene[language]}</p>
          </div>
          <div className="y-actions">
            <Link
              className="button button-primary"
              href={"/products/" + product.slug}
            >
              {fr ? `Découvrir le ${type} ${size}` : `Explore ${size} ${type}`}
            </Link>
          </div>
          <div
            role="group"
            className="y-samples"
            aria-label={fr ? "Changer de saveur" : "Choose a flavour"}
          >
            {scenes.map(({ product: p }, i) => (
              <button
                key={p.slug}
                type="button"
                className="flavour-choice"
                aria-pressed={index === i}
                aria-label={flavors[language][p.flavor]}
                title={flavors[language][p.flavor]}
                onClick={() => setIndex(i)}
              >
                <FlavourSwatch flavor={p.flavor} selected={i === index} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <svg
        className="y-wave y-hero-wave"
        viewBox="0 0 1440 70"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill="white"
          d="M0 29C300 122 632 -20 943 19S1276 75 1440 12V70H0Z"
        />
      </svg>
    </section>
  );
}
