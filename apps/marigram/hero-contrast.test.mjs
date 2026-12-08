import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skyAt } from "./curve-math.js";

const css = readFileSync(new URL("./site.css", import.meta.url), "utf8");

const scrim = (name) => {
  const match = css.match(new RegExp(`--scrim-${name}:\\s*([0-9.]+)`));
  assert.ok(match, `site.css must define --scrim-${name} on .hero`);
  return Number(match[1]);
};

const NAVY = [11, 21, 48];
const rgb = (text) => text.match(/\d+/g).map(Number);
const over = (fg, bg, alpha) => fg.map((v, i) => v * alpha + bg[i] * (1 - alpha));
const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const WHITE = [244, 247, 251];
const SAND = [233, 196, 106];
const CYAN = [76, 195, 230];

// Hero text sits over the sky with a navy scrim. Opacity values match site.css:
// .scrub-hint .65, .note .7, .sub .82.
test("hero text and focus ring meet contrast in every sky hour", () => {
  const top = scrim("top");
  const bottom = scrim("bottom");
  for (let t = 0; t <= 24; t += 0.25) {
    const sky = skyAt(t);
    const skyTop = rgb(sky.top);
    const skyBottom = rgb(sky.bottom);
    const bgTop = over(NAVY, skyTop, top);
    const bgBottom = over(NAVY, skyBottom, bottom);
    const bgMid = over(NAVY, skyTop.map((v, i) => (v + skyBottom[i]) / 2), (top + bottom) / 2);

    const hint = over(WHITE, bgBottom, 0.65);
    assert.ok(ratio(hint, bgBottom) >= 4.5, `hint at ${t}h: ${ratio(hint, bgBottom).toFixed(2)}`);
    const sub = over(WHITE, bgMid, 0.82);
    assert.ok(ratio(sub, bgMid) >= 4.5, `subline at ${t}h: ${ratio(sub, bgMid).toFixed(2)}`);
    assert.ok(ratio(WHITE, bgTop) >= 4.5, `headline at ${t}h: ${ratio(WHITE, bgTop).toFixed(2)}`);
    assert.ok(ratio(SAND, bgMid) >= 3, `ramp line at ${t}h: ${ratio(SAND, bgMid).toFixed(2)}`);
    assert.ok(ratio(WHITE, bgBottom) >= 3, `dot and focus ring at ${t}h: ${ratio(WHITE, bgBottom).toFixed(2)}`);
    assert.ok(ratio(CYAN, bgBottom) >= 3, `curve stroke at ${t}h: ${ratio(CYAN, bgBottom).toFixed(2)}`);
  }
});
