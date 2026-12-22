// Render local images once at build time. The original pack photos remain
// available to crawlers, structured data, and links shared before this build.
const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash } = require("node:crypto");
const sharp = require("sharp");
const widths = require("../src/lib/brand-widths.json");

const root = path.join(__dirname, "..", "public");
module.exports = async function buildBrandImages() {
  const hash = createHash("sha256")
    .update(await fs.readFile(__filename))
    .update(JSON.stringify(widths))
    .update(JSON.stringify(sharp.versions));
  const sources = [];
  for (const folder of Object.keys(widths)) {
    const dir = path.join(root, "brand", folder);
    for (const name of (await fs.readdir(dir)).sort()) {
      if (!/\.(png|webp)$/.test(name)) continue;
      const input = path.join(dir, name);
      hash.update(folder + "/" + name).update(await fs.readFile(input));
      sources.push({ folder, name, input });
    }
  }
  const prefix = "/yola-media/" + hash.digest("hex").slice(0, 16);
  // Limit parallelism for small shared hosting plans.
  async function render() {
    while (sources.length) {
      const { folder, name, input } = sources.pop();
      const dir = path.join(root, prefix, folder);
      await fs.mkdir(dir, { recursive: true });
      for (const width of widths[folder]) {
        const product = folder === "products";
        const ext = product ? ".avif" : ".webp";
        const out = path.join(dir, name.replace(/\.[^.]+$/, "-" + width + ext));
        if (await fs.stat(out).catch(() => null)) continue;
        const quality =
          folder === "logos" ? 89 : folder === "campaign" ? 76 : 81;
        const image = sharp(input).resize({ width });
        const data = product
          ? await image.avif({ quality: 51, effort: 3 }).toBuffer()
          : await image
              .webp({ quality, alphaQuality: 84, effort: 4 })
              .toBuffer();
        await fs.writeFile(out, data);
      }
    }
  }
  await Promise.all([render(), render()]);
  return prefix;
};
