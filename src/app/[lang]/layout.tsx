import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import JsonLd from "@/components/JsonLd";
import { isLanguage, languages } from "@/lib/locales";
import { organization, websiteSchema } from "@/lib/seo";
import { company } from "@/lib/company";
import "../globals.css";
import "../brand.css";
import "../campaign.css";
import "../catalogue.css";
import "../editorial.css";
import "../motion.css";

const display = localFont({
  src: "../../../public/fonts/Outfit.woff2",
  variable: "--font-display",
  weight: "100 900",
  display: "swap",
});
const body = localFont({
  src: "../../../public/fonts/PlusJakartaSans.woff2",
  variable: "--font-body",
  weight: "200 800",
  display: "swap",
});

// French and English subset of Lobster Regular, renamed under the SIL OFL.
const yolaDisplay = localFont({
  src: "../../../public/fonts/YolaScript-Latin.woff2",
  variable: "--font-yola-display",
  weight: "400",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(company.site),
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
};
export function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}
export const dynamicParams = false;
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return (
    <html
      lang={`${lang}-CM`}
      data-scroll-behavior="smooth"
      className={`${body.variable} ${display.variable} ${yolaDisplay.variable}`}
    >
      <body>
        <a className="skip-link" href="#main-content">
          {lang === "fr" ? "Aller au contenu" : "Skip to content"}
        </a>
        <JsonLd data={organization} />
        <JsonLd data={websiteSchema} />
        <SiteShell language={lang}>{children}</SiteShell>
      </body>
    </html>
  );
}
