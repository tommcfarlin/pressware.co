// Pure math for the sample tide curve on the Marigram landing page.
// No DOM access, so Node can test every function.

const PERIOD = 12.42;
const FIRST_HIGH = 1.4;
const MID = 2.6;
const AMPLITUDE = 2.3;

// [hour, top color, bottom color]. The last row repeats the first so midnight blends.
const SKY_KEYFRAMES = [
  [0, "#060B1A", "#0B1530"],
  [5, "#161f45", "#2d3563"],
  [6.8, "#3a4f8a", "#e8a77a"],
  [9, "#3d7cc9", "#9cc9ec"],
  [13, "#2f78d0", "#8fc4f0"],
  [17, "#36508f", "#e59a6a"],
  [19.2, "#1b2350", "#6b3f6e"],
  [21.5, "#0b1530", "#16264F"],
  [24, "#060B1A", "#0B1530"],
];

const phase = (t) => (2 * Math.PI * (t - FIRST_HIGH)) / PERIOD;

/** Returns the sample tide height in feet at hour `t` (0 to 24). */
export function tideHeight(t) {
  return MID + AMPLITUDE * Math.cos(phase(t));
}

/** Returns true when the sample tide is rising at hour `t`. */
export function isRising(t) {
  return -Math.sin(phase(t)) > 0;
}

/** Returns a 12-hour label such as "1:30 PM". Hour 24 wraps to "12:00 AM". */
export function formatTime(t) {
  const totalMinutes = Math.round(t * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

/** Limits `t` to 0 through 24. Treats NaN as 0. */
export function clampHour(t) {
  if (Number.isNaN(t)) return 0;
  return Math.min(24, Math.max(0, t));
}

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const blend = (a, b, f) => {
  const from = channels(a);
  const to = channels(b);
  return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * f)).join(",")})`;
};

const starLevel = (t) => {
  if (t < 5.5 || t > 20) return 1;
  if (t < 7) return (7 - t) / 1.5;
  if (t > 18.5) return (t - 18.5) / 1.5;
  return 0;
};

/** Returns the sky gradient colors and star opacity (0 to 1) for hour `t`. */
export function skyAt(t) {
  const hour = clampHour(t);
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
    const [h0, top0, bottom0] = SKY_KEYFRAMES[i];
    const [h1, top1, bottom1] = SKY_KEYFRAMES[i + 1];
    if (hour <= h1) {
      const f = (hour - h0) / (h1 - h0);
      return { top: blend(top0, top1, f), bottom: blend(bottom0, bottom1, f), stars: starLevel(hour) };
    }
  }
  const last = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
  return { top: blend(last[1], last[1], 0), bottom: blend(last[2], last[2], 0), stars: 1 };
}

/** Returns the spring-back hour for progress `f` (0 to 1) from `from` toward `to`. */
export function releaseTime(from, to, f) {
  const eased = 1 - Math.pow(1 - f, 3);
  const overshoot = Math.sin(f * Math.PI * 2.2) * (1 - f) * 0.25;
  return from + (to - from) * eased + overshoot;
}
