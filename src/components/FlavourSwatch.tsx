"use client";

import Image from "@/components/BrandImage";
import { Check } from "lucide-react";
import { flavors, type Flavor } from "@/lib/products";
import { useLanguage } from "./SiteShell";

type Props = { flavor: Flavor; selected: boolean };

export default function FlavourSwatch({ flavor, selected }: Props) {
  const { language } = useLanguage();
  return (
    <span className="flavour-swatch" data-selected={selected}>
      <Image
        src={`/brand/campaign/flavours/${flavor}.webp`}
        alt=""
        width={48}
        height={48}
        unoptimized
        draggable={false}
      />
      <span>{flavors[language][flavor]}</span>
      {selected && (
        <Check
          size={16}
          className="flavour-tick"
          strokeWidth={3.2}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
