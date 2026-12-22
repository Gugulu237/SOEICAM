"use client";

import Image from "@/components/BrandImage";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Globe2,
  Mail,
  MapPin,
  Menu,
  Music2,
  Phone,
  X,
} from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { translations } from "@/lib/i18n";
import type { SiteCopy, SiteLanguage } from "@/lib/i18n";
import { localizedPath } from "@/lib/locales";
import { company } from "@/lib/company";
import AnalyticsConsent from "./AnalyticsConsent";
import AgentTools from "./AgentTools";

type LanguageContextValue = {
  language: SiteLanguage;
  setLanguage: (language: SiteLanguage) => void;
  copy: SiteCopy;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside SiteShell");
  return context;
}

const links = [
  { href: "/", key: "home" },
  { href: "/products", key: "products" },
  { href: "/about", key: "about" },
  { href: "/professionals", key: "professionals" },
  { href: "/contact", key: "contact" },
  { href: "/dairy", key: "dairy" },
  { href: "/find-our-products", key: "findProducts" },
] as const;
const ranges = [
  ["stirred", "Yaourts brassés", "Stirred yogurts", "stirred-500g-strawberry"],
  [
    "drinkable",
    "Yaourts à boire",
    "Drinking yogurts",
    "drinkable-330g-vanilla",
  ],
  ["family", "Formats familiaux", "Family packs", "stirred-2.5kg-nature"],
  ["professional", "Format pro", "Professional pack", "stirred-10kg-nature"],
] as const;

function Header() {
  const { language, setLanguage, copy } = useLanguage();
  const pathname = usePathname();
  const fr = language === "fr";
  const [open, setOpen] = useState<"products" | "mobile" | "language" | null>(
    null,
  );
  const header = useRef<HTMLElement>(null);
  const go = (path: string) => localizedPath(language, path);
  const labels = {
    ...copy.nav,
    products: fr ? "Nos yaourts" : "Our yogurts",
    about: fr ? "À propos" : "About us",
  };
  const active = (href: string) =>
    pathname === go(href) ||
    (href === "/products" && pathname.startsWith(go("/products/")));
  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!header.current?.contains(event.target as Node)) setOpen(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        header.current
          ?.querySelector<HTMLElement>('[aria-expanded="true"]')
          ?.focus();
        setOpen(null);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <header
      className="site-header"
      ref={header}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) setOpen(null);
      }}
    >
      <div className="header-inner page-container">
        <Link
          href={go("/")}
          prefetch={false}
          className="brand-lockup"
          aria-label={fr ? "SOEICAM accueil" : "SOEICAM home"}
        >
          <Image
            src="/brand/logos/soeicam.png"
            alt="SOEICAM"
            width={150}
            height={59}
            loading="eager"
          />
        </Link>
        <nav
          className="desktop-nav"
          aria-label={fr ? "Navigation principale" : "Main navigation"}
        >
          {links.slice(0, 5).map(({ href, key }) => (
            <div
              key={key}
              className="nav-entry"
              onMouseLeave={() =>
                key === "products" && open === "products" && setOpen(null)
              }
            >
              <Link
                href={go(href)}
                prefetch={false}
                className="nav-link"
                data-active={active(href)}
                aria-current={pathname === go(href) ? "page" : undefined}
              >
                {labels[key]}
              </Link>
              {key === "products" && (
                <>
                  <button
                    type="button"
                    className="nav-trigger"
                    aria-label={fr ? "Afficher les gammes" : "View ranges"}
                    aria-expanded={open === "products"}
                    aria-controls="range-menu"
                    onClick={() =>
                      setOpen(open === "products" ? null : "products")
                    }
                  >
                    <ChevronDown size={15} strokeWidth={2.6} />
                  </button>
                  <div
                    id="range-menu"
                    className="nav-tray"
                    hidden={open !== "products"}
                  >
                    {ranges.map(([key, f, e, image]) => (
                      <Link key={key} prefetch={false} href={go("/products/category/" + key)}>
                        <Image
                          src={"/brand/products/" + image + ".png"}
                          width={43}
                          height={50}
                          alt=""
                        />
                        {fr ? f : e}
                      </Link>
                    ))}
                    <Link prefetch={false} href={go("/products")}>{copy.common.viewAll}</Link>
                  </div>
                </>
              )}
            </div>
          ))}
        </nav>
        <div className="header-actions">
          <div className="language-switch">
            <button
              className="lang-trigger"
              type="button"
              aria-label={fr ? "Langue, français" : "Language, English"}
              aria-expanded={open === "language"}
              aria-controls="language-menu"
              onClick={() => setOpen(open === "language" ? null : "language")}
            >
              <Globe2 size={18} />
              {language.toUpperCase()}
              <ChevronDown size={14} />
            </button>
            <div
              id="language-menu"
              className="nav-tray"
              hidden={open !== "language"}
            >
              {(["fr", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  lang={lang}
                  aria-pressed={language === lang}
                  onClick={() => {
                    setOpen(null);
                    setLanguage(lang);
                  }}
                >
                  {lang === "fr" ? "Français" : "English"}{" "}
                  {language === lang && <Check size={16} />}
                </button>
              ))}
            </div>
          </div>
          <Link
            prefetch={false}
            className="header-locator"
            href={go("/find-our-products")}
            aria-label={labels.findProducts}
          >
            <MapPin size={18} strokeWidth={2.4} />{" "}
            <span>{fr ? "Où nous trouver" : "Find YOLA"}</span>
          </Link>
          <button
            className="menu-toggle icon-button"
            type="button"
            aria-expanded={open === "mobile"}
            aria-controls="mobile-menu"
            aria-label={
              open === "mobile"
                ? copy.common.close
                : fr
                  ? "Ouvrir le menu"
                  : "Open menu"
            }
            onClick={() => setOpen(open === "mobile" ? null : "mobile")}
          >
            {open === "mobile" ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <nav
        className="mobile-nav"
        id="mobile-menu"
        hidden={open !== "mobile"}
        aria-label={fr ? "Navigation mobile" : "Mobile navigation"}
      >
        {links.map(({ href, key }) => (
          <Link key={key} prefetch={false} href={go(href)} data-active={active(href)}>
            {labels[key]}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function Footer() {
  const { copy, language } = useLanguage();
  const fr = language === "fr";
  return (
    <footer className="site-footer">
      <div className="page-container footer-main">
        <div className="footer-brand">
          <Link prefetch={false} href={localizedPath(language, "/")}>
            <Image
              src="/brand/logos/soeicam.png"
              alt="SOEICAM"
              width={160}
              height={64}
            />
          </Link>
          <p>{copy.footer.tagline}</p>
          <a
            className="footer-social"
            href={company.yolaTikTok}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Music2 size={18} strokeWidth={2.6} /> @yola.yoghurt
          </a>
        </div>
        <div>
          <h2>{copy.footer.explore}</h2>
          <nav
            className="footer-links"
            aria-label={fr ? "Navigation de pied de page" : "Footer navigation"}
          >
            {links.slice(1).map(({ href, key }) => (
              <Link prefetch={false} key={key} href={localizedPath(language, href)}>
                {copy.nav[key]}
              </Link>
            ))}
          </nav>
        </div>
        <div>
          <h2>{copy.footer.getInTouch}</h2>
          <div className="footer-links">
            <a href={"tel:" + company.telephone}>
              <Phone size={17} />
              {company.phone}
            </a>
            <a href={"mailto:" + company.email}>
              <Mail size={17} />
              {company.email}
            </a>
            <span>
              <MapPin size={17} />
              {fr
                ? company.address
                : company.address.replace("Cameroun", "Cameroon")}
            </span>
          </div>
        </div>
      </div>
      <div className="footer-bottom page-container">
        <span>
          © {new Date().getFullYear()} SOEICAM. {copy.footer.rights}
        </span>
        <Link prefetch={false} href={localizedPath(language, "/privacy")}>
          {fr ? "Confidentialité" : "Privacy"}
        </Link>
        <Link prefetch={false} href={localizedPath(language, "/terms")}>
          {fr ? "Conditions d’utilisation" : "Terms of use"}
        </Link>
      </div>
    </footer>
  );
}

export default function SiteShell({
  children,
  language,
}: {
  children: ReactNode;
  language: SiteLanguage;
}) {
  const router = useRouter();
  const pathname = usePathname();
  function setLanguage(next: SiteLanguage) {
    if (next !== language)
      router.push(
        localizedPath(next, pathname) +
          window.location.search +
          window.location.hash,
      );
  }

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, copy: translations[language] }}
    >
      <Header />
      <main id="main-content">{children}</main>
      <Footer />
      <AnalyticsConsent />
      <AgentTools language={language} />
    </LanguageContext.Provider>
  );
}
