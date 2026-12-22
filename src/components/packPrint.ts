import type { Product } from "@/lib/products";

// This small shared mask is requested only on a turn. The catalogue still
// supplies every front photo, including the exact flavour, weight and lid.
let artwork: HTMLImageElement | undefined;
let pending: Promise<HTMLImageElement | undefined> | undefined;

export function preparePrint() {
  return (pending ??= new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new Image();
    image.onload = () => resolve((artwork = image));
    image.onerror = () => {
      pending = undefined;
      resolve(undefined);
    };
    image.src = "/brand/spin/print-v1.webp";
  }));
}

export function readyPrint() {
  return artwork;
}

const ink = {
  nature: "#008ade",
  unsweetened: "#038338",
  strawberry: "#d70d22",
  vanilla: "#697281",
  chocolate: "#76351e",
};

// A few strokes stand in for the printed matter on an offline or very
// slow first turn. They carry no invented ingredients or nutrition data.
function placeholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  grid: boolean,
) {
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - 46, y, 92, 38);
  ctx.fillStyle = "#7f8081";
  if (grid) {
    for (let i = 0; i < 5; i++) ctx.fillRect(x - 45, y + 2 + i * 8, 90, 1);
    ctx.fillRect(x + 9, y, 1, 36);
  } else {
    for (let i = -31; i < 31; i += 3)
      ctx.fillRect(x + i, y + 5, (i & 1) + 1, 25);
  }
}

// The 384 × 84 sheet contains the milk artwork, two rectified cup prints
// and the two bottle panels. The reference strips were for 128 g. Only
// the layout and ink texture are used, never their weight or product data.
// Longitude runs left to right from 0° to 360°, with the rear at x=256.
export function printSurface(product: Product, sheet?: HTMLImageElement) {
  const bottle = product.category === "drinkable";
  // Draw the fine rules of the cup at twice the resolution locally. The
  // downloaded sheet, including the photographic ink, stays the same size.
  const scale = sheet && !bottle ? 2 : 1;
  const canvas = document.createElement("canvas");
  canvas.width = 512 * scale;
  canvas.height = 128 * scale;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  ctx.scale(scale, scale);
  const colour = ink[product.flavor];
  const berry = product.flavor === "strawberry";
  const cocoa = product.flavor === "chocolate";
  const green = product.flavor === "unsweetened";
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 512, 128);

  if (bottle) {
    // Two brand faces, with the producer and nutrition panels in between.
    // These two photos show the other side of the same label facing front.
    const swapped = green || (berry && product.size === "250g");
    ctx.fillStyle = "#fffefb";
    ctx.fillRect(0, 44, 512, 84);
    const base = ctx.createLinearGradient(0, 93, 0, 128);
    base.addColorStop(0, berry ? "#ffdee1" : "#e9e7df");
    base.addColorStop(0.46, berry ? "#ffa8ba" : "#f7f6f1");
    base.addColorStop(1, berry ? "#e56180" : "#d4d4cf");
    ctx.fillStyle = base;
    ctx.fillRect(0, 94, 512, 34);
    for (const center of [128, 384]) {
      const ingredients = (center === 128) === swapped;
      if (sheet) {
        ctx.drawImage(
          sheet,
          ingredients ? 288 : 336,
          0,
          48,
          84,
          center - 57,
          10,
          114,
          101,
        );
        // Tint the fine print in the flavour's ink, leaving the bars black.
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.74;
        ctx.fillStyle = colour;
        ctx.fillRect(center - 53, 15, 106, ingredients ? 92 : 41);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      } else {
        ctx.fillStyle = "#fffeff";
        ctx.fillRect(center - 57, 10, 114, 101);
        ctx.fillStyle = colour;
        for (let i = 0; i < 5; i++)
          ctx.fillRect(center - 40, 23 + i * 6, 80, 2);
        placeholder(ctx, center, 60, ingredients);
      }
    }
  } else {
    // The printed cup has a continuous coloured wall with a blue foot.
    ctx.fillStyle = "#fbfaf6";
    ctx.fillRect(0, 88, 512, 40);
    if (sheet) {
      // Inset each crop so that interpolation cannot pick up a neighbouring panel.
      ctx.drawImage(sheet, 1, 0, 130, 84, 52, 0, 174, 128);
      ctx.drawImage(sheet, 1, 0, 130, 84, 286, 0, 174, 128);
      // Keep the originals' ingredient heading, table, barcode and producer
      // stacked on one panel. Other colours share the light-ink layout.
      ctx.drawImage(sheet, green ? 211 : 133, 0, 76, 84, 175, 1, 162, 121);
      // Trace the shared heading and grid from the rear references. Leave
      // the SKU-specific small print in the photographic layer.
      ctx.fillStyle = colour;
      ctx.fillRect(217, 1, 80, 17);
      ctx.fillStyle = green ? "#101810" : "white";
      ctx.textAlign = "center";
      ctx.font = "italic bold 12px Arial, sans-serif";
      ctx.fillText("Ingrédients", 256, 13.5, 77);
      ctx.fillRect(222, 15, 68, 0.5);
      ctx.fillStyle = "#171716aa";
      for (const y of [32, 43.5, 49, 54.5, 60, 65.5])
        ctx.fillRect(197, y, 116, 0.5);
      ctx.fillRect(255, 43.5, 0.5, 22);
      ctx.fillStyle = "#fbfaf6ed";
      ctx.fillRect(231, 101, 50, 7);
      ctx.fillStyle = "#161616";
      ctx.font = "bold 7px Arial, sans-serif";
      ctx.fillText("SOEICAM", 256, 107, 57);
    } else {
      placeholder(ctx, 256, 30, true);
      placeholder(ctx, 256, 76, false);
    }
    ctx.fillStyle = cocoa ? "#562514" : "#0057a7";
    ctx.fillRect(0, 122, 512, 6);
  }
  return new Uint32Array(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer,
  );
}
