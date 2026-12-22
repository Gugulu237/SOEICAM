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
  assert.equal(swipeSpan(190), 138);
  assert.equal(swipeSpan(390), 195);
  assert.equal(swipeSpan(1570), 280);
});
