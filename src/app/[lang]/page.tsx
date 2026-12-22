import localFont from "next/font/local";
import HomePage from "@/components/HomePage";
import { seo, homeSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { getPage } from "@/lib/pages";
import { routeLanguage, type LocaleProps } from "@/lib/route-language";

// Subset of YolaScript-Latin (renamed Lobster, SIL OFL). The glyphs cover
// the French and English flavour names and the words “gammes” and “range”.
const yolaDisplay = localFont({
  src: "../../../public/fonts/YolaScript-Flavours.woff2",
  variable: "--font-yola-display",
  weight: "400",
  display: "swap",
});

export async function generateMetadata({ params }: LocaleProps) {
  const lang = await routeLanguage(params);
  const c = getPage(lang, "home");
  return seo(lang, "/", c.title, c.description);
}
export default async function Page({ params }: LocaleProps) {
  const lang = await routeLanguage(params);
  const c = getPage(lang, "home");
  return (
    <div className={yolaDisplay.variable}>
      <JsonLd data={homeSchema(lang, c.h1, c.description)} />
      <HomePage />
    </div>
  );
}
