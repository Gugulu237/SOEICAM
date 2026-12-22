"use client";

import { followScroll } from "./scrollMotion";

import Image from "@/components/BrandImage";
import { useRef, useState, type PointerEvent, type TouchEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowUpRight, Play, X } from "lucide-react";
import {
  categories,
  flavors,
  products,
  sizeLabels,
  type Product,
} from "@/lib/products";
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

function useSwipe(change: (delta: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart(event: TouchEvent) {
      const t = event.touches[0];
      start.current =
        event.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd(event: TouchEvent) {
      const t = event.changedTouches[0],
        point = start.current;
      start.current = null;
      if (!point || !t) return;
      const dx = t.clientX - point.x,
        dy = t.clientY - point.y;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4)
        change(dx < 0 ? 1 : -1);
    },
    onTouchCancel() {
      start.current = null;
    },
  };
}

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

function Pack({ product }: { product: Product }) {
  const { language } = useLanguage();
  return (
    <Image
      className="y-pack"
      src={product.image}
      alt={`YOLA ${flavors[language][product.flavor]} · ${categories[language][product.category]} · ${sizeLabels[product.size]}`}
      width={1086}
      height={1448}
      sizes="(max-width: 740px) 56vw, (max-width: 1350px) 34vw, 490px"
      preload
      fetchPriority="high"
      draggable={false}
    />
  );
}

function CampaignArt({
  scene,
  onChange,
}: {
  scene: Scene;
  onChange: () => void;
}) {
  const { language } = useLanguage();
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (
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
    <div className="y-scene">
      <div className="y-art" key={scene.background}>
        <Image
          src={scene.background}
          fill
          sizes="(max-width: 740px) 100vw, (max-width: 1650px) 65vw, 1200px"
          alt=""
          loading="eager"
          draggable={false}
        />
      </div>
      <button
        type="button"
        className="y-lift"
        onClick={onChange}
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
        <span className="y-float" key={scene.product.slug}>
          <Pack product={scene.product} />
        </span>
      </button>
    </div>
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
      <Image
        src={breakPhoto}
        alt={breakPhotoAlt[language]}
        fill
        sizes="(max-width: 820px) 92vw, (max-width: 1300px) 51vw, 690px"
        fetchPriority="low"
      />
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
  const { language } = useLanguage();
  const fr = language === "fr";
  const [index, setIndex] = useState(0);

  const scene = scenes[index],
    product = scene.product;
  const step = (by: number) =>
    setIndex((prev) => (prev + by + scenes.length) % scenes.length);
  const swipe = useSwipe(step);
  const name = flavors[language][product.flavor];
  return (
    <section
      ref={followScroll}
      className="y-hero"
      data-flavour={product.flavor}
      data-long={name.length > 8}
      aria-labelledby="home-title"
      {...swipe}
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
      <CampaignArt scene={scene} onChange={() => step(1)} />
      <div className="y-hero-in">
        <div className="y-copy">
          <div aria-live="polite" aria-atomic="true">
            <div className="y-type">
              {categories[language][product.category]}
              <i /> {sizeLabels[product.size]}
            </div>
            <h1 id="home-title">
              <YolaLogo hero />{" "}
              <span className="y-taste" key={name}>
                {name}
                <Brush />
              </span>
            </h1>
            <p className="y-line">{scene[language]}</p>
          </div>
          <div className="y-actions">
            <Link
              className="button button-primary"
              href={"/products/" + product.slug}
            >
              {fr ? "Découvrir ce yaourt" : "Explore this yogurt"}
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
