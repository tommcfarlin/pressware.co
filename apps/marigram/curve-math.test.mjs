import test from "node:test";
import assert from "node:assert/strict";
import {
  tideHeight,
  isRising,
  formatTime,
  skyAt,
  releaseTime,
  clampHour,
} from "./curve-math.js";

const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test("tideHeight peaks near 4.9 ft at the first high", () => {
  near(tideHeight(1.4), 4.9, 0.001);
});

test("tideHeight bottoms near 0.3 ft at the first low", () => {
  near(tideHeight(7.61), 0.3, 0.01);
});

test("isRising is true before the first high and false after it", () => {
  assert.equal(isRising(0), true);
  assert.equal(isRising(3), false);
});

test("formatTime writes 12-hour labels and wraps 24 to midnight", () => {
  assert.equal(formatTime(0), "12:00 AM");
  assert.equal(formatTime(12), "12:00 PM");
  assert.equal(formatTime(13.5), "1:30 PM");
  assert.equal(formatTime(24), "12:00 AM");
});

test("skyAt is night navy with full stars at hour 0", () => {
  const sky = skyAt(0);
  assert.equal(sky.top, "rgb(6,11,26)");
  assert.equal(sky.stars, 1);
});

test("skyAt is day blue with no stars at hour 13", () => {
  const sky = skyAt(13);
  assert.equal(sky.top, "rgb(47,120,208)");
  assert.equal(sky.bottom, "rgb(143,196,240)");
  assert.equal(sky.stars, 0);
});

test("skyAt fades stars to half at hour 6.25", () => {
  near(skyAt(6.25).stars, 0.5, 0.001);
});

test("releaseTime starts at the drag time and ends at now", () => {
  assert.equal(releaseTime(3, 14, 0), 3);
  assert.equal(releaseTime(3, 14, 1), 14);
});

test("clampHour limits the hour to 0 through 24 and treats NaN as 0", () => {
  assert.equal(clampHour(-2), 0);
  assert.equal(clampHour(30), 24);
  assert.equal(clampHour(Number.NaN), 0);
});
