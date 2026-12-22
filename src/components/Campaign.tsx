"use client";

import { followScroll } from "./scrollMotion";

import Image from "next/image";
import breakPhoto from "../../public/brand/campaign/recre-fraise.webp";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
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

function Pack({ product, hero = false }: { product: Product; hero?: boolean }) {
  const { language } = useLanguage();
  return (
    <Image
      className="y-pack"
      src={product.image}
      alt={`YOLA ${flavors[language][product.flavor]} · ${categories[language][product.category]} · ${sizeLabels[product.size]}`}
      width={1086}
      height={1448}
      sizes="(max-width: 740px) 68vw, (max-width: 1350px) 39vw, 560px"
      loading={hero ? undefined : "eager"}
      priority={hero}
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
          unoptimized
          alt=""
          priority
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
          <Pack product={scene.product} hero />
        </span>
      </button>
    </div>
  );
}

const breakPhotoAlt = {
  fr: "Deux enfants lèvent chacun une bouteille de yaourt à boire YOLA Fraise à la récréation.",
  en: "Two children raise their bottles of YOLA strawberry drinking yogurt at break time.",
};

// The school-break story keeps the same product order as the hero.
function storyFrames() {
  const packs = scenes.map((scene) => ({
    scene,
    photo: null,
  }));
  return [
    {
      scene: null,
      photo: {
        img: breakPhoto,
        alt: breakPhotoAlt,
        fr: "C’est la récré !",
        en: "Break time!",
        href: "/products/drinkable-strawberry-330g",
      },
    },
    packs[0],
    {
      scene: null,
      photo: {
        img: "/brand/campaign/cuillere.webp",
        alt: {
          fr: "Une fille déguste un yaourt brassé YOLA Fraise à la cuillère.",
          en: "A girl enjoys a spoonful of YOLA strawberry stirred yogurt.",
        },
        fr: "À la cuillère",
        en: "By the spoonful",
        href: "/products/stirred-strawberry-500g",
      },
    },
    packs[1],
    packs[2],
    {
      scene: null,
      photo: {
        img: "/brand/campaign/bouteille.webp",
        alt: {
          fr: "Un garçon boit un YOLA Fraise sur le terrain de football.",
          en: "A boy drinks YOLA strawberry yogurt at the football pitch.",
        },
        fr: "Une gorgée de fraîcheur",
        en: "A refreshing sip",
        href: "/products/drinkable-strawberry-330g",
      },
    },
    packs[3],
    packs[4],
  ];
}

// A self-contained, silent, vertical spot. The clock only runs while it is visible.
function Story({ close }: { close: () => void }) {
  const { language, copy } = useLanguage();
  const fr = language === "fr";
  const modal = useRef<HTMLDialogElement>(null);
  const frames = storyFrames();
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [done, setDone] = useState(false);
  const { scene, photo } = frames[current];
  const label = scene
    ? flavors[language][scene.product.flavor]
    : photo[language];
  const select = (index: number) => {
    setDone(false);
    setCurrent((index + frames.length) % frames.length);
  };
  const advance = (step: number) => select(current + step);
  const swipe = useSwipe(advance);
  useEffect(() => {
    const dialog = modal.current!;
    const trigger = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    const visibility = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      dialog.close();
      document.body.style.overflow = old;
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  function playPause() {
    if (done) {
      setCurrent(0);
      setDone(false);
      setPaused(false);
    } else setPaused((p) => !p);
  }
  const toggle = done
    ? fr
      ? "Revoir"
      : "Replay"
    : paused
      ? fr
        ? "Lire"
        : "Play"
      : "Pause";
  return (
    <dialog
      ref={modal}
      className="y-story"
      data-flavour={scene?.product.flavor}
      aria-label={fr ? "Les saveurs YOLA" : "The flavours of YOLA"}
      onCancel={close}
      onClick={(event) => {
        if (event.target === modal.current) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") advance(1);
        if (e.key === "ArrowLeft") advance(-1);
      }}
    >
      <div className="y-story-inner" data-paused={paused || done} {...swipe}>
        <div className="y-story-visual" key={current} aria-live="polite">
          {scene ? (
            <>
              <Image
                src={scene.background}
                alt=""
                fill
                unoptimized
                loading="eager"
              />
              <strong>
                <YolaLogo />
              </strong>
              <em data-long={label.length > 8}>{label}</em>
              <div className="y-story-pack">
                <Pack product={scene.product} />
              </div>
            </>
          ) : (
            <div className="y-moment">
              <YolaLogo />
              <div className="y-moment-photo">
                <Image
                  src={photo.img}
                  alt={photo.alt[language]}
                  width={900}
                  height={600}
                  sizes="460px"
                  loading="eager"
                />
              </div>
              <em>{label}</em>
            </div>
          )}
        </div>
        <div className="y-story-controls">
          <div className="y-story-track">
            {frames.map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => select(i)}
                aria-label={
                  item.scene
                    ? flavors[language][item.scene.product.flavor]
                    : item.photo[language]
                }
                aria-current={current === i ? "step" : undefined}
                data-viewed={i < current || done}
              >
                {i === current && !done && (
                  <i
                    key={current}
                    onAnimationEnd={() => {
                      if (i === frames.length - 1) setDone(true);
                      else advance(1);
                    }}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            className="y-story-round"
            type="button"
            aria-label={toggle}
            onClick={playPause}
          >
            {done ? <RotateCcw /> : paused ? <Play /> : <Pause />}
          </button>
          <button
            className="y-story-round"
            type="button"
            aria-label={copy.common.close}
            onClick={close}
          >
            <X />
          </button>
        </div>
        <div className="y-story-end">
          <button
            className="y-other-story"
            type="button"
            onClick={() => advance(-1)}
          >
            {copy.common.prev}
          </button>
          <Link
            href={scene ? "/products/" + scene.product.slug : photo.href}
            className="button button-primary"
            onClick={close}
          >
            {copy.common.viewProduct}
          </Link>
          <button
            className="y-other-story"
            type="button"
            onClick={() => advance(1)}
          >
            {copy.common.next}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function BreakPhoto() {
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  return (
    <div className="y-social-pic">
      <Image src={breakPhoto} alt={breakPhotoAlt[language]} fill unoptimized />
      <button
        type="button"
        className="y-social-play"
        aria-haspopup="dialog"
        aria-label={
          language === "fr" ? "Regarder La pause YOLA" : "Watch the YOLA break"
        }
        onClick={() => setOpen(true)}
      >
        <Play size={19} fill="currentColor" aria-hidden />
      </button>
      {open && <Story close={() => setOpen(false)} />}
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
