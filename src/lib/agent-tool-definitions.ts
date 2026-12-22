import { sizeOrder } from "./products";

const languageProperty = { type: "string", enum: ["fr", "en"], description: "Response language; defaults to the page language or French." };
const categoryProperty = { type: "string", enum: ["stirred", "drinkable"] };
const sizeProperty = { type: "string", enum: sizeOrder };

export const publicAgentTools = [
  {
    name: "get_company_information",
    description: "Read SOEICAM SARL's public company identity, Yola brand, business contacts and official website links. Does not send messages or access customer records.",
    inputSchema: { type: "object", properties: { language: languageProperty }, additionalProperties: false },
  },
  {
    name: "search_yola_products",
    description: "Search the public Yola yogurt catalogue by flavour, type or size. Returns descriptions, images and links to product pages. Contact SOEICAM for availability and orders.",
    inputSchema: { type: "object", properties: {
      language: languageProperty,
      query: { type: "string", maxLength: 80 },
      category: categoryProperty,
      size: sizeProperty,
      flavor: { type: "string", enum: ["nature", "strawberry", "vanilla", "chocolate", "unsweetened"] },
      limit: { type: "integer", minimum: 1, maximum: 22 },
    }, additionalProperties: false },
  },
] as const;
