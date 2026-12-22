import { categories, flavors, sizeLabels } from "./products";
import type { Language, Product } from "./products";

// Cards and swatches only need labels. Keep the detailed catalogue copy off their bundle.
export function productName(product: Product, language: Language) {
  if (language === "en")
    return `YOLA ${flavors.en[product.flavor]} ${product.category === "drinkable" ? "drinking yogurt" : "stirred yogurt"} ${sizeLabels[product.size].replace(",", ".")}`;
  return `YOLA ${categories[language][product.category]} ${flavors[language][product.flavor]} ${sizeLabels[product.size]}`;
}
export function productDisplayName(product: Product, language: Language) {
  const flavor =
    language === "fr" && product.flavor === "unsweetened"
      ? "Non Sucré"
      : flavors[language][product.flavor];
  const size =
    language === "fr" ? product.size.replace(".", ",") : product.size;
  const category =
    product.category === "drinkable"
      ? language === "fr"
        ? " Yaourt à Boire"
        : " Drinking Yogurt"
      : "";
  return `Yola ${flavor} ${size}${category}`;
}

export function getProductLabels(product: Product, language: Language) {
  const name = productName(product, language);
  return { name, displayName: productDisplayName(product, language), alt: name };
}
