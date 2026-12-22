import type { Product } from "@/lib/products";
import { preparePrint, printSurface, readyPrint } from "./packPrint";

// Orthographic profiles measured on the 225 × 300 product plates. Each
// ring is [side elevation, radius, projected depth]. We can unwrap the
// tapered wall and the top disk separately, preserving the rim and shadow.
type Profile = [
  top: number,
  radius: number,
  depth: number,
  bottom: number,
  base: number,
  baseDepth: number,
  lid?: number,
  lidRadius?: number,
  lidDepth?: number,
  center?: number,
];

const profiles: Record<string, Profile> = {
  "stirred-nature-500g": [130, 69, 25, 238, 52, 28, 83, 69, 38],
  "stirred-strawberry-500g": [120, 72, 22, 231, 56, 32, 73, 70, 29],
  "stirred-unsweetened-500g": [119, 72, 23, 230, 55, 31, 74, 69, 32],
  "stirred-vanilla-500g": [118, 74, 21, 251, 60, 23, 67, 74, 31],
  "stirred-chocolate-500g": [118, 74, 21, 235, 56, 27, 67, 71, 31],
  "stirred-nature-250g": [130, 61, 16, 203, 48, 23, 94, 54, 21, 110],
  "stirred-strawberry-250g": [127, 65, 17, 215, 52, 19, 92, 57, 20, 108],
  "stirred-vanilla-250g": [128, 66, 17, 213, 51, 18, 89, 63, 28, 111],
  "stirred-nature-1kg": [134, 80, 14, 241, 63, 25, 74, 74, 29],
  "stirred-unsweetened-1kg": [111, 89, 20, 241, 72, 26, 61, 84, 26],
  "stirred-vanilla-1kg": [115, 89, 22, 247, 72, 27, 62, 82, 27],
  "stirred-nature-2.5kg": [147, 70, 14, 239, 59, 22, 108, 59, 8, 110],
  "stirred-strawberry-2.5kg": [147, 73, 16, 240, 61, 24, 109, 66, 11, 110],
  "stirred-vanilla-2.5kg": [156, 73, 25, 235, 57, 26, 117, 65, 30, 111],
  "stirred-nature-10kg": [128, 76, 5, 248, 67, 16],
  "drinkable-nature-250g": [161, 49, 8, 239, 47, 11],
  "drinkable-strawberry-250g": [151, 44, 5, 232, 42, 10, 0, 0, 0, 111],
  "drinkable-nature-330g": [157, 52, 8, 249, 51, 12],
  "drinkable-strawberry-330g": [154, 49, 6, 239, 49, 10],
  "drinkable-unsweetened-330g": [155, 49, 7, 243, 47, 12],
  "drinkable-vanilla-330g": [158, 48, 10, 241, 47, 10],
  "drinkable-nature-500g": [137, 42, 6, 222, 40, 8],
};

const tau = Math.PI * 2;

// Hold the nearest pixel within a quarter pixel of its centre. Interpolate
// between centres to keep narrow letter strokes stable during slow turns.
const coverage = Uint16Array.from({ length: 256 }, (_, i) =>
  Math.max(0, Math.min(256, i * 2 - 128)),
);

// Blend opaque packed RGB samples without allocating per-pixel objects.
function blend(pixel: number, ink: number, a: number) {
  const b = 256 - a;
  return (
    0xff000000 |
    ((((pixel & 0xff00ff) * a + (ink & 0xff00ff) * b) >>> 8) & 0xff00ff) |
    ((((pixel & 0xff00) * a + (ink & 0xff00) * b) >>> 8) & 0xff00)
  );
}

// Precompute the visible pixels, then sample the original photograph at
// the rotated coordinates. An intermediate unwrapped image would discard
// letter strokes and make them shimmer as the label moves across pixels.
export function projectPack(
  slug: string,
  width: number,
  front: Uint32Array,
  wrap: Uint32Array,
) {
  const [top, radius, depth, bottom, base, baseDepth, , , , center = 112.5] =
    profiles[slug];
  const columns = 4096;
  const mask = columns - 1;
  const scale = width / 225;
  const bottle = slug.startsWith("drinkable-");
  const cap = bottle ? Math.round(0.22 * radius * scale) : 0;
  const tab =
    slug === "stirred-strawberry-500g" || slug === "stirred-unsweetened-500g";
  const rim = tab ? Math.round(21 * scale) : 0;
  // The cap and moulded tabs use a smaller strip of repeating detail.
  const stripWidth = 1024;
  const texture = new Uint32Array((cap + rim) * stripWidth);
  const angleAt = new Int16Array(columns + 1);
  const zAt = new Float32Array(columns + 1);
  const shade = new Uint8Array(columns + 1);
  for (let i = 0; i <= columns; i++) {
    const u = (i * 2) / columns - 1;
    angleAt[i] = Math.round((Math.asin(u) * columns) / tau);
    const z = (zAt[i] = Math.sqrt(1 - u * u));
    shade[i] = Math.round(183 + 67 * z - 7 * u);
    // A soft reflection along the lit edge, fixed relative to the camera.
    if (Math.abs(u + 0.61) < 0.16)
      shade[i] += 12 * (1 - Math.abs(u + 0.61) / 0.16);
  }

  // Each longitude maps to a straight line on the photographed taper.
  // A bottle has a second, upright brand face opposite its first one.
  const startX = new Float32Array(columns);
  const startY = new Float32Array(columns);
  const stepX = new Float32Array(columns);
  const stepY = new Float32Array(columns);
  const weight = new Uint16Array(columns);
  const edge = bottle ? 0.8 : 0.18;
  const feather = bottle ? 0.1 : 0.24;
  for (let i = 0; i < columns; i++) {
    const angle = (i * tau) / columns;
    const side = bottle && i > columns / 4 && i < (3 * columns) / 4 ? -1 : 1;
    const u = Math.sin(angle) * side;
    const z = Math.cos(angle) * side;
    startX[i] = (center + u * radius) * scale - 0.5;
    startY[i] = (top + z * depth) * scale - 0.5;
    stepX[i] = u * (base - radius) * scale;
    stepY[i] = (bottom - top + z * (baseDepth - depth)) * scale;
    weight[i] = Math.round(
      256 * Math.min(1, Math.max(0, (z - edge) / feather)),
    );
  }

  // Only the projected wall and the tab or cap need per-pixel storage.
  const capacity =
    Math.ceil((bottom + baseDepth - top) * scale + 2) *
      (Math.ceil(2 * radius * scale) + 2) +
    (rim + cap) * width;
  const pixels = new Uint32Array(capacity);
  const longitude = new Uint16Array(capacity);
  const height = new Float32Array(capacity);
  const light = new Uint8Array(capacity);
  let count = 0;
  if (rim) {
    // These moulded rims show a tab in both the front packshot and the
    // rear reference. Follow the lip's ellipse as it rolls out of sight.
    const bottomY = slug === "stirred-strawberry-500g" ? 139 : 141;
    const r = 84;
    for (let row = 0; row < rim; row++) {
      const strip = row * stripWidth;
      const at = (x: number, z: number) =>
        (Math.floor((bottomY - 33 * (1 - z)) * scale) - 1 - row) * width + x;
      const sample = (u: number) =>
        front[at(Math.floor((center + r * u) * scale), Math.sqrt(1 - u * u))];
      const left = sample(-0.51);
      const right = sample(0.51);
      for (let i = 0; i < stripWidth; i++) {
        const angle = ((i % (stripWidth / 2)) * tau) / stripWidth;
        const u = Math.sin(angle);
        // Continue the unprinted plastic smoothly between the two tabs.
        texture[strip + i] =
          u <= 0.51
            ? sample(angle < Math.PI / 2 ? u : -u)
            : blend(right, left, Math.round(128 + 148 * Math.cos(angle)));
      }
      for (
        let x = Math.ceil((center - r * 0.94) * scale);
        x < (center + r * 0.94) * scale;
        x++
      ) {
        const column = Math.round(
          ((((x + 0.5) / scale - center) / r + 1) * columns) / 2,
        );
        const index = at(x, zAt[column]);
        if (front[index] >>> 24 < 220) continue;
        pixels[count] = index;
        height[count] = strip;
        longitude[count] = angleAt[column] & mask;
        light[count++] = 224 + shade[column] / 8;
      }
    }
  }
  if (cap) {
    // The blue cap has repeated ribs. Map one unobscured section of the
    // photographed cap to each quadrant so it turns with the label.
    const cx = Math.round(center * scale);
    const r = Math.round(radius * 0.59 * scale);
    let y = 0;
    while (y < top * scale && front[y * width + cx] >>> 24 < 230) y++;
    for (let row = 0; row < cap; row++) {
      const start = (y + row + 1) * width + cx;
      const strip = row * stripWidth;
      for (let i = 0; i < stripWidth; i++) {
        const angle =
          ((i + stripWidth / 8) % (stripWidth / 4)) - stripWidth / 8;
        const rib =
          front[start + Math.round(r * Math.sin((angle * tau) / stripWidth))];
        texture[strip + i] = rib >>> 24 < 220 ? front[start] : rib;
      }
      for (let x = -r; x <= r; x++) {
        if (front[start + x] >>> 24 < 240) continue;
        const column = Math.round(((x / r + 1) * columns) / 2);
        pixels[count] = start + x;
        height[count] = strip;
        longitude[count] = angleAt[column] & mask;
        light[count++] = shade[column];
      }
    }
  }
  const band = count;
  const left = Math.floor((center - radius) * scale);
  const right = Math.ceil((center + radius) * scale);
  for (let y = Math.floor(top * scale); y < (bottom + baseDepth) * scale; y++) {
    const py = (y + 0.5) / scale;
    for (let x = left; x < right; x++) {
      const index = y * width + x;
      if (front[index] >>> 24 < 220) continue;
      const dx = (x + 0.5) / scale - center;
      if (py < top || Math.abs(dx) >= radius) continue;
      // Refine the intersection with the taper at the current depth.
      let v = (py - top - depth / 2) / (bottom - top);
      let column = 0;
      for (let pass = 0; pass < 3; pass++) {
        const r = radius + (base - radius) * v;
        column = Math.round(((dx / r + 1) * columns) / 2);
        if (column < 0 || column > columns) break;
        const z = zAt[column];
        v = (py - top - depth * z) / (bottom - top + z * (baseDepth - depth));
      }
      if (v < 0 || v > 1 || column < 0 || column > columns) continue;
      pixels[count] = index;
      height[count] = v;
      longitude[count] = angleAt[column] & mask;
      light[count++] = shade[column];
    }
  }

  function printAt(column: number, v: number) {
    // The 4096 longitudes map onto either a 512- or a 1024-pixel wrap.
    const wide = wrap.length === 1024 * 256;
    const row = Math.round(v * (wide ? 255 : 127));
    return wide
      ? wrap[row * 1024 + (column >>> 2)]
      : wrap[row * 512 + (column >>> 3)];
  }

  function sample(column: number, v: number) {
    const a = weight[column];
    if (!a) return printAt(column, v);
    const x = startX[column] + stepX[column] * v;
    const y = startY[column] + stepY[column] * v;
    const i = (y | 0) * width + (x | 0);
    if (front[i] >>> 24 < 220) return printAt(column, v);

    // A single subpixel lookup keeps the print stable in either direction.
    const fx = coverage[(x * 256) & 255];
    const fy = coverage[(y * 256) & 255];
    const pixel = blend(
      blend(front[i + width + 1], front[i + width], fx),
      blend(front[i + 1], front[i], fx),
      fy,
    );
    return a === 256 ? pixel : blend(pixel, printAt(column, v), a);
  }

  function render(turns: number, output: Uint32Array) {
    const offset = Math.round(turns * columns);
    if (!(offset & mask)) {
      output.set(front);
      return;
    }
    for (let k = 0; k < count; k++) {
      const column = (longitude[k] - offset) & mask;
      const c =
        k < band
          ? texture[height[k] + (column >>> 2)]
          : sample(column, height[k]);
      const l = light[k];
      // Only the print moves. Retain the original antialiased outline and
      // shade the turned surface under stationary lighting.
      output[pixels[k]] =
        (front[pixels[k]] & 0xff000000) |
        ((((c & 0xff00ff) * l) >>> 8) & 0xff00ff) |
        ((((c & 0xff00) * l) >>> 8) & 0xff00);
    }
  }
  return Object.assign(render, {
    applyPrint(surface: Uint32Array) {
      wrap = surface;
    },
  });
}

// Reuse the decoded AVIF at its native pixel grid whenever possible.
// With srcset, naturalWidth is density corrected and can be much smaller.
export function turnWidth(image: HTMLImageElement) {
  const css = Math.min(image.clientWidth, image.clientHeight * 0.75);
  const density = Math.max(
    1.25,
    Math.min(2.25, globalThis.devicePixelRatio || 1),
  );
  const budget = navigator.hardwareConcurrency <= 4 ? 448 : 576;
  const source = Number(image.currentSrc?.match(/-(\d+)\.avif(?:\?|$)/)?.[1]);
  const desired = Math.ceil(css * density);
  return Math.min(
    budget,
    source && source <= desired * 1.15 ? source : desired,
  );
}

export function packRenderer(image: HTMLImageElement, product: Product) {
  if (!image.naturalWidth || !profiles[product.slug]) return;
  const width = turnWidth(image);
  if (width < 60) return;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * 4) / 3);
  canvas.className = image.className;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const sheet = readyPrint();
  const wrap = printSurface(product, sheet);
  if (!wrap) return;
  ctx.drawImage(image, 0, 0, width, canvas.height);
  const data = ctx.getImageData(0, 0, width, canvas.height);
  const output = new Uint32Array(data.data.buffer);
  const paint = projectPack(product.slug, width, output.slice(), wrap);
  const [, , , , , , lid, rx, ry, center = 112.5] = profiles[product.slug];
  const scale = width / 225;
  image.after(canvas);
  image.style.opacity = "0";
  let last = 0;
  let disposed = false;
  const renderer = {
    paint(turns: number) {
      last = turns;
      paint(turns, output);
      ctx.putImageData(data, 0, 0);
      // Rotate the lid in its circular plane, then restore its perspective.
      // The lens, handle and cast shadow stay in camera space.
      if (lid && rx && ry && turns % 1) {
        ctx.save();
        ctx.translate(center * scale, lid * scale);
        ctx.scale(rx * scale, ry * scale);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, tau);
        ctx.clip();
        ctx.rotate(-turns * tau);
        ctx.drawImage(image, -center / rx, -lid / ry, 225 / rx, 300 / ry);
        ctx.restore();
      }
    },
    dispose() {
      disposed = true;
      image.style.removeProperty("opacity");
      canvas.remove();
    },
  };
  if (!sheet) {
    // A cold or offline first swipe can start immediately. Update the same
    // projection once, even when the user holds a turn at the rear.
    preparePrint().then((art) => {
      if (disposed || !art) return;
      const detail = printSurface(product, art);
      if (detail) {
        paint.applyPrint(detail);
        renderer.paint(last);
      }
    });
  }
  return renderer;
}
