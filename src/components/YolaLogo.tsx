import Image from "@/components/BrandImage";

// The name is part of the heading for screen readers and text-only clients.
export default function YolaLogo({
  hero = false,
  label = "YOLA",
}: {
  hero?: boolean;
  label?: string;
}) {
  return (
    <span className="yola-logo">
      <span className="sr-only">{label}</span>
      <Image
        src="/brand/logos/yola.png"
        width={1253}
        height={704}
        sizes={hero ? "(max-width:740px) 125px, 245px" : "150px"}
        alt=""
        loading={hero ? "eager" : "lazy"}
        draggable={false}
      />
    </span>
  );
}

// Preserve the full catalogue name in the HTML, including its original casing.
export function ProductHeading({ name }: { name: string }) {
  const [brand, ...rest] = name.split(" ");
  if (brand.toUpperCase() !== "YOLA") return name;
  return (
    <>
      <YolaLogo label={brand} /> {rest.join(" ")}
    </>
  );
}
