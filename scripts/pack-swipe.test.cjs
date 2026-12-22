require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { swipeAxis, swipeSpan, completesSwipe, neighbour } = require("../src/components/packSwipe.ts");

test("taps and vertical or diagonal scrolling don't claim the horizontal gesture", () => {
  assert.equal(swipeAxis(-5, 6), "pending");
  assert.equal(swipeAxis(-7, 14), "vertical");
  assert.equal(swipeAxis(12, 11), "vertical");
  assert.equal(swipeAxis(-24, 7), "horizontal");
  assert.equal(swipeAxis(15, -4), "horizontal");
});

test("left advances and right goes back within just the visible products", () => {
  const flavours = ["Nature", "Non sucré", "Fraise", "Vanille", "Chocolat"];
  assert.equal(neighbour(flavours, 0, -40), "Non sucré");
  assert.equal(neighbour(flavours, 0, 40), "Chocolat");
  assert.equal(neighbour(flavours, 4, -40), "Nature");
  assert.equal(neighbour(flavours, 3, 40), "Fraise");
  assert.equal(neighbour(["Nature", "Fraise"], 1, 42), "Nature");
});

test("short slow drags snap back, intentional flicks and long drags commit", () => {
  const span = swipeSpan(390);
  for (const sign of [1, -1]) {
    assert.equal(completesSwipe(sign * 15, span, 10), false);
    assert.equal(completesSwipe(sign * 27, span, 320), false);
    assert.equal(completesSwipe(sign * 27, span, 45), true);
    assert.equal(completesSwipe(sign * 50, span, 800), true);
    assert.equal(completesSwipe(0, span, 800), false);
  }
});

test("full turn travel stays practical on compact previews and wide desktops", () => {
  assert.equal(swipeSpan(190), 144);
  assert.equal(swipeSpan(390), 215);
  assert.equal(swipeSpan(1570), 300);
});

const { projectPack } = require("../src/components/packProjection.ts");
const { products } = require("../src/lib/products.ts");

test("the front moves with the finger, the reverse faces us at half a turn and a full turn restores the photo", () => {
  const w = 225;
  const center = 205 * w + 112;
  // Two distinguishable sides and a plain reverse make direction observable.
  const front = Uint32Array.from({ length: w * 300 }, (_, i) =>
    i % w < 112 ? 0xff0000ff : 0xff00ff00,
  );
  const back = new Uint32Array(192 * 192).fill(0xffff0000);
  const output = front.slice();
  const render = projectPack("stirred-nature-500g", w, front, back);
  render(0.125, output);
  assert.ok(output[center] & 0xff, "swiping right brings the left label to the middle");
  render(-0.125, output);
  assert.ok(output[center] & 0xff00, "swiping left brings the right label to the middle");
  for (const sign of [1, -1]) {
    render(0.25 * sign, output);
    assert.notEqual(output[center - 30] & 0xff0000, output[center + 30] & 0xff0000);
    render(0.5 * sign, output);
    assert.ok(output[center] & 0xff0000);
    render(sign, output);
    assert.deepEqual(output, front);
  }
});

test("every product keeps its silhouette, including on the side and rear", async () => {
  const sharp = require("sharp");
  const path = require("node:path");
  for (const product of products) {
    const data = await sharp(path.join(__dirname, "../public", product.image))
      .resize(150, 200).ensureAlpha().raw().toBuffer();
    const front = new Uint32Array(data.buffer, data.byteOffset, data.length / 4);
    const output = front.slice();
    const render = projectPack(product.slug, 150, front, new Uint32Array(192 * 192).fill(0xffffffff));
    for (const turns of [0.25, 0.5, 0.75]) {
      render(turns, output);
      let changed = 0;
      let gaps = 0;
      for (let i = 0; i < front.length; i++) {
        if (output[i] !== front[i]) changed++;
        if ((output[i] >>> 24 > 200) !== (front[i] >>> 24 > 200)) gaps++;
      }
      assert.ok(changed > 1000, product.slug);
      assert.equal(gaps, 0, product.slug);
    }
    render(1, output);
    assert.deepEqual(output, front);
  }
});
