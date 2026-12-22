import { publicAgentTools } from "./agent-tool-definitions";
import { company } from "./company";
import { categories, flavors, products } from "./products";
import { getProductContent } from "./product-content";
import { localizedPath } from "./locales";

export { publicAgentTools };

type AgentArguments = Record<string, unknown>;
export type PublicToolName = typeof publicAgentTools[number]["name"];
const normalise = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function runPublicAgentTool(name: string, input: unknown, defaultLanguage: "fr" | "en" = "fr") {
  const tool = publicAgentTools.find((definition) => definition.name === name);
  if (!tool) throw new Error("Unknown public tool.");
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Arguments must be an object.");
  const args = input as AgentArguments;
  const properties = tool.inputSchema.properties as Record<string, { type: string; enum?: readonly unknown[]; maxLength?: number; minimum?: number; maximum?: number }>;
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(properties, key)) throw new Error("Invalid public tool arguments.");
    const rule = properties[key];
    if (!rule || (rule.enum && !rule.enum.includes(value))) throw new Error("Invalid public tool arguments.");
    if (rule.type === "string" && (typeof value !== "string" || value.length > (rule.maxLength ?? 100))) throw new Error("Invalid text argument.");
    if (rule.type === "integer" && (typeof value !== "number" || !Number.isInteger(value) || value < rule.minimum! || value > rule.maximum!)) throw new Error("Invalid result limit.");
  }
  const language = args.language === "en" ? "en" : args.language === "fr" ? "fr" : defaultLanguage;
  const url = (path: string) => `${company.site}${localizedPath(language, path)}`;
  if (name === "get_company_information") return {
    name: company.name, legalName: company.legalName, brand: "Yola", website: company.site,
    email: company.email, telephone: company.telephone, address: company.address,
    description: language === "fr" ? "Entreprise camerounaise de transformation alimentaire, productrice et commercialisatrice des yaourts Yola." : "Cameroonian food-processing company producing and commercialising Yola yogurt.",
    ...(company.sameAs.length ? { sameAs: company.sameAs } : {}),
    links: { products: url("/products"), professionals: url("/professionals"), about: url("/about"), contact: url("/contact"), terms: url("/terms"), privacy: url("/privacy") },
  };
  const query = normalise(typeof args.query === "string" ? args.query.trim() : "");
  const matches = products.filter((product) => {
    if (args.category && args.category !== product.category) return false;
    if (args.size && args.size !== product.size) return false;
    if (args.flavor && args.flavor !== product.flavor) return false;
    const text = `Yola ${product.slug} ${flavors.fr[product.flavor]} ${flavors.en[product.flavor]} ${categories.fr[product.category]} ${categories.en[product.category]}`;
    return query.split(/\s+/).every((word) => normalise(text).includes(word));
  });
  return {
    total: matches.length,
    products: matches.slice(0, typeof args.limit === "number" ? args.limit : 22).map((product) => {
      const copy = getProductContent(product, language);
      return {
        slug: product.slug, name: copy.displayName, category: product.category, flavor: product.flavor, size: product.size,
        description: copy.short, image: `${company.site}${product.image}`, url: url(`/products/${product.slug}`),
      };
    }),
  };
}
