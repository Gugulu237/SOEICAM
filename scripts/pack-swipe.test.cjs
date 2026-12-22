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

test("swipe travel stays practical on compact previews and wide desktops", () => {
  assert.equal(swipeSpan(190), 144);
  assert.equal(swipeSpan(390), 215);
  assert.equal(swipeSpan(1570), 300);
});

const { projectPack, turnWidth } = require("../src/components/packProjection.ts");
const { products } = require("../src/lib/products.ts");

test("use the decoded AVIF grid for high-density phones and cap large views", () => {
  const original = Object.getOwnPropertyDescriptor(global, "devicePixelRatio");
  const nav = Object.getOwnPropertyDescriptor(global, "navigator");
  const phone = {
    currentSrc: "/yola-media/version/products/stirred-500g-nature-448.avif",
    clientWidth: 212, clientHeight: 283, naturalWidth: 143,
  };
  try {
    for (const cores of [4, 8]) {
      Object.defineProperty(global, "navigator", {
        value: { hardwareConcurrency: cores }, configurable: true,
      });
      for (const dpr of [2, 3]) {
        global.devicePixelRatio = dpr;
        assert.equal(turnWidth(phone), 448);
        assert.equal(turnWidth({ ...phone, currentSrc: "/product-1080.avif",
          clientWidth: 600, clientHeight: 800 }), cores === 4 ? 448 : 576);
      }
    }
    global.devicePixelRatio = 1;
    assert.equal(turnWidth({ ...phone, currentSrc: "/product-256.avif" }), 256);
  } finally {
    if (original) Object.defineProperty(global, "devicePixelRatio", original);
    else delete global.devicePixelRatio;
    if (nav) Object.defineProperty(global, "navigator", nav);
    else delete global.navigator;
  }
});

test("a fine printed stroke stays distinct on small left and right turns", () => {
  const width = 448;
  const front = new Uint32Array(width * 597).fill(0xff000000);
  const mid = width / 2;
  // A two-pixel white vertical stroke on the centreline of the label.
  for (let y = 340; y < 440; y++) front.fill(0xffffffff, y * width + mid - 1, y * width + mid + 1);
  const turn = projectPack("stirred-nature-500g", width, front, new Uint32Array(512 * 128));
  const output = front.slice();
  for (const sign of [-1, 1]) {
    turn(sign * 3 / 360, output);
    const row = output.subarray(390 * width + mid - 16, 390 * width + mid + 16);
    // The projected centre is about 6.5 pixels from the axis. The two
    // antialiased edges share a pixel of coverage on this fractional turn.
    const peak = 15.5 + sign * 6.5;
    assert.ok((row[peak] & 255) >= 235);
    for (let i = 0; i < row.length; i++) {
      if (Math.abs(i - peak) > 1) assert.equal(row[i] & 255, 0);
    }
  }
});

test("the front moves with the finger, the reverse faces us at half a turn and a full turn restores the photo", () => {
  const w = 225;
  const center = 205 * w + 112;
  // Two distinguishable sides and a plain reverse make direction observable.
  const front = Uint32Array.from({ length: w * 300 }, (_, i) =>
    i % w < 112 ? 0xff0000ff : 0xff00ff00,
  );
  const back = new Uint32Array(512 * 128).fill(0xffff0000);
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
    const render = projectPack(product.slug, 150, front, new Uint32Array(512 * 128).fill(0xffffffff));
    for (const turns of [0.25, 0.5, 0.75]) {
      render(turns, output);
      let changed = 0;
      let gaps = 0;
      for (let i = 0; i < front.length; i++) {
        if (output[i] !== front[i]) changed++;
        if ((output[i] >>> 24) !== (front[i] >>> 24)) gaps++;
      }
      assert.ok(changed > 1000, product.slug);
      assert.equal(gaps, 0, product.slug);
    }
    render(1, output);
    assert.deepEqual(output, front);
  }
});

test("bottles have distinct quarter-turn panels and a second readable brand face", () => {
  const w = 225;
  const center = 205 * w + 112;
  const front = Uint32Array.from({ length: w * 300 }, (_, i) =>
    i % w < 112 ? 0xff0000ff : 0xff00ff00,
  );
  const output = front.slice();
  const panel = new Uint32Array(512 * 128).fill(0xff000000);
  const render = projectPack("drinkable-nature-330g", w, front, panel);
  render(0.25, output);
  assert.equal(output[center], 0xff000000);
  // Late artwork should update the current view without rebuilding geometry.
  for (let i = 0; i < panel.length; i++)
    panel[i] = i % 512 < 256 ? 0xffff0000 : 0xff00ffff;
  render.applyPrint(panel);
  render(0.25, output);
  assert.ok(output[center] & 0xffff);
  assert.equal(output[center] & 0xff0000, 0);
  render(-0.25, output);
  assert.ok(output[center] & 0xff0000);
  assert.equal(output[center] & 0xffff, 0);
  for (const dir of [1, -1]) {
    render(dir * 0.5, output);
    assert.ok(output[center - 12] & 0xff);
    assert.ok(output[center + 12] & 0xff00);
    render(dir, output);
    assert.deepEqual(output, front);
  }
});

test("one small print sheet is shared on demand and can retry a failed request", async () => {
  const { preparePrint, readyPrint } = require("../src/components/packPrint.ts");
  const requests = [];
  const original = global.Image;
  global.Image = class {
    set src(url) {
      this.url = url;
      requests.push(this);
    }
  };
  try {
    assert.equal(readyPrint(), undefined);
    const first = preparePrint();
    assert.equal(preparePrint(), first);
    assert.equal(requests.length, 1);
    requests[0].onerror();
    assert.equal(await first, undefined);
    const retry = preparePrint();
    requests[1].onload();
    assert.equal(await retry, readyPrint());
    assert.equal(await preparePrint(), requests[1]);
    assert.equal(requests.length, 2);
    const file = require("node:path").join(__dirname, "../public", readyPrint().url);
    const { width, height, format } = await require("sharp")(file).metadata();
    assert.deepEqual([width, height, format], [384, 84, "webp"]);
    assert.ok(require("node:fs").statSync(file).size < 8192);
  } finally {
    if (original === undefined) delete global.Image;
    else global.Image = original;
  }
});

const { swipePose } = require("../src/components/packSwipe.ts");

test("the two photos follow opposite swipes symmetrically without rotating", () => {
  const travel = 172;
  function read(layer, progress, direction) {
    const pose = swipePose(layer, progress, direction, travel);
    const match = /^translate3d\(([^p]+)px,([^%]+)%,0\) scale\(([^)]+)\)$/.exec(pose.transform);
    assert.ok(match, "only translation and uniform scaling on the photos");
    return { x: Number(match[1]), y: Number(match[2]), scale: Number(match[3]), opacity: pose.opacity };
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      const p = i / 100;
      const out = read("out", p, sign);
      const next = read("in", p, sign);
      assert.ok(Math.abs(out.x - next.x - sign * travel) < 1e-6);
      assert.ok(out.y >= 0 && next.y <= 0);
      assert.ok(Math.max(out.opacity, next.opacity) > 0.95);
      assert.ok(out.scale > 0.5 && next.scale > 0.5);
    }
    assert.deepEqual(read("out", 0, sign), { x: 0, y: 0, scale: 1, opacity: 1 });
    assert.deepEqual(read("in", 1, sign), { x: 0, y: 0, scale: 1, opacity: 1 });
    assert.ok(read("in", 0.5, sign).opacity > 0.95);
    assert.ok(read("out", 0.5, sign).opacity > 0.95);
  }
});

test("the splash appears only during the glide and the two backgrounds stay in sync", () => {
  for (const sign of [-1, 1]) {
    for (const p of [0, 0.15, 0.5, 0.75, 1]) {
      const pose = layer => swipePose(layer, p, sign, 170);
      assert.equal(pose("wash").opacity, p);
      assert.equal(pose("art").opacity + pose("nextArt").opacity, 1);
      assert.equal(pose("splash").opacity > 0, p !== 0 && p !== 1);
    }
    assert.equal(swipePose("in", 0.15, sign, 170).opacity, 0);
    assert.equal(swipePose("out", 0.15, sign, 170).opacity, 1);
  }
});
