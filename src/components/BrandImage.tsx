"use client";

import { useState } from "react";
import Image, { type ImageLoaderProps, type ImageProps } from "next/image";
import widths from "@/lib/brand-widths.json";

const prefix = process.env.NEXT_PUBLIC_YOLA_MEDIA;

// Match Next's requested width to a variant that was built for this kind of art.
export function brandUrl(src: string, width: number) {
  const folder = src.slice("/brand/".length, src.lastIndexOf("/"));
  const sizes = widths[folder as keyof typeof widths];
  if (!prefix || !src.startsWith("/brand/") || !sizes) return src;
  const size = sizes.find((w) => w >= width) ?? sizes[sizes.length - 1];
  const name = src.slice(src.lastIndexOf("/") + 1).replace(/\.[^.]+$/, "");
  const ext = folder === "products" || folder === "logos" ? "avif" : "webp";
  return `${prefix}/${folder}/${name}-${size}.${ext}`;
}

function loader({ src, width }: ImageLoaderProps) {
  return brandUrl(src, width);
}

export default function BrandImage(props: ImageProps) {
  const src = props.src;
  const [failed, setFailed] = useState<string>();
  if (typeof src !== "string" || src === failed || brandUrl(src, 320) === src)
    return <Image {...props} />;
  if (src.startsWith("/brand/campaign/flavours/"))
    return <Image {...props} src={brandUrl(src, 96)} unoptimized />;
  // Next's original negotiated image URL remains a fallback for older browsers.
  return <Image {...props} loader={loader} onError={() => setFailed(src)} />;
}
