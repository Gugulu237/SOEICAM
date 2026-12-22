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

// Blend opaque packed RGB samples without allocating per-pixel objects.
function blend(pixel: number, ink: number, a: number) {
  const b = 256 - a;
  return (
    0xff000000 |
    ((((pixel & 0xff00ff) * a + (ink & 0xff00ff) * b) >>> 8) & 0xff00ff) |
    ((((pixel & 0xff00) * a + (ink & 0xff00) * b) >>> 8) & 0xff00)
  );
}

// Precompute the visible surface once, when a horizontal drag starts. Each
// entry stores a ring and a longitude. A frame then costs one wrapped texture
// lookup per painted pixel. The pack's silhouette never turns edge-on.
export function projectPack(
  slug: string,
  width: number,
  front: Uint32Array,
  wrap: Uint32Array,
) {
  const [top, radius, depth, bottom, base, baseDepth, , , , center = 112.5] =
    profiles[slug];
  const columns = width < 300 ? 512 : 1024;
  const mask = columns - 1;
  const scale = width / 225;
  const wall = Math.round((bottom - top) * scale);
  const bottle = slug.startsWith("drinkable-");
  const cap = bottle ? Math.round(0.22 * radius * scale) : 0;
  const tab =
    slug === "stirred-strawberry-500g" || slug === "stirred-unsweetened-500g";
  const rim = tab ? Math.round(21 * scale) : 0;
  const texture = new Uint32Array((wall + 1 + cap + rim) * columns);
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

  // We sample the flat artwork by longitude, never by screen-space x.
  // A bottle repeats the photographic brand face at 180° in the same
  // reading direction. The printed panels stay at +90° and -90°.
  function applyPrint(surface: Uint32Array) {
    const edge = bottle ? 0.8 : 0.18;
    const feather = bottle ? 0.1 : 0.24;
    for (let i = 0; i < columns; i++) {
      const angle = (i * tau) / columns;
      const rear = bottle && i > columns / 4 && i < (3 * columns) / 4;
      const u = Math.sin(angle) * (rear ? -1 : 1);
      const z = Math.cos(angle) * (rear ? -1 : 1);
      const start = (top + z * depth) * scale;
      const dy = ((bottom + z * baseDepth) * scale - start) / wall;
      const left = (center + u * radius) * scale;
      const dx = (u * (base - radius) * scale) / wall;
      const sx = Math.floor((i * 512) / columns);
      const a = Math.round(
        256 * Math.min(1, Math.max(0, (z - edge) / feather)),
      );
      for (let row = 0, index = i; row <= wall; row++, index += columns) {
        const ink = surface[Math.round((row * 127) / wall) * 512 + sx];
        if (!a) {
          texture[index] = ink;
          continue;
        }
        const pixel =
          front[((start + row * dy) | 0) * width + ((left + dx * row) | 0)];
        if (pixel >>> 24 < 220) texture[index] = ink;
        else if (a === 256) texture[index] = pixel;
        else texture[index] = blend(pixel, ink, a);
      }
    }
  }
  applyPrint(wrap);

  const pixels = new Uint32Array(front.length);
  const uv = new Uint32Array(front.length);
  const light = new Uint8Array(front.length);
  let count = 0;
  if (rim) {
    // These moulded rims show a tab in both the front packshot and the
    // rear reference. Follow the lip's ellipse as it rolls out of sight.
    const bottomY = slug === "stirred-strawberry-500g" ? 139 : 141;
    const r = 84;
    for (let row = 0; row < rim; row++) {
      const strip = (wall + 1 + row) * columns;
      const at = (x: number, z: number) =>
        (Math.floor((bottomY - 33 * (1 - z)) * scale) - 1 - row) * width + x;
      const sample = (u: number) =>
        front[at(Math.floor((center + r * u) * scale), Math.sqrt(1 - u * u))];
      const left = sample(-0.51);
      const right = sample(0.51);
      for (let i = 0; i < columns; i++) {
        const angle = ((i % (columns / 2)) * tau) / columns;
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
        uv[count] = strip + (angleAt[column] & mask);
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
      const strip = (wall + 1 + row) * columns;
      for (let i = 0; i < columns; i++) {
        const angle = ((i + columns / 8) % (columns / 4)) - columns / 8;
        texture[strip + i] =
          front[start + Math.round(r * Math.sin((angle * tau) / columns))];
      }
      for (let x = -r; x <= r; x++) {
        if (front[start + x] >>> 24 < 240) continue;
        const column = Math.round(((x / r + 1) * columns) / 2);
        pixels[count] = start + x;
        uv[count] = strip + (angleAt[column] & mask);
        light[count++] = shade[column];
      }
    }
  }
  for (let y = Math.floor(top * scale); y < (bottom + baseDepth) * scale; y++) {
    const py = (y + 0.5) / scale;
    for (let x = 0; x < width; x++) {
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
      uv[count] = Math.round(v * wall) * columns + (angleAt[column] & mask);
      light[count++] = shade[column];
    }
  }

  function render(turns: number, output: Uint32Array) {
    const offset = Math.round(turns * columns);
    if (!(offset & mask)) {
      output.set(front);
      return;
    }
    for (let k = 0; k < count; k++) {
      const p = uv[k];
      const c = texture[(p & ~mask) | ((p - offset) & mask)];
      const l = light[k];
      // Stationary lighting makes the label roll away around the cylinder.
      output[pixels[k]] =
        (c & 0xff000000) |
        ((((c & 0xff00ff) * l) >>> 8) & 0xff00ff) |
        ((((c & 0xff00) * l) >>> 8) & 0xff00);
    }
  }
  return Object.assign(render, { applyPrint });
}

// Limit the animated surface independently of a phone's screen density.
// At rest the original responsive HTML image is always displayed.
export function packRenderer(image: HTMLImageElement, product: Product) {
  if (!image.naturalWidth || !profiles[product.slug]) return;
  // Keep the active bitmap small even on high-DPI entry-level phones.
  const width = Math.min(
    navigator.hardwareConcurrency <= 4 ? 240 : 360,
    Math.ceil(
      (Math.min(image.clientWidth, image.clientHeight * 0.75) * 1.2) / 3,
    ) * 3,
  );
  if (width < 60) return;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = (width * 4) / 3;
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
      // Ease the outer edges between the full-resolution photo and the
      // reconstructed label across the first and last few degrees.
      const distance = Math.abs(turns - Math.round(turns));
      if (distance > 0 && distance < 0.018) {
        ctx.globalAlpha = 1 - distance / 0.018;
        ctx.drawImage(image, 0, 0, width, canvas.height);
        ctx.globalAlpha = 1;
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
