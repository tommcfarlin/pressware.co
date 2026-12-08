import { tideHeight, isRising, formatTime, skyAt, releaseTime, clampHour } from "./curve-math.js";

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 300;
const MIN_FT = 0;
const MAX_FT = 5.2;
const RELEASE_MS = 520;

const x = (t) => (t / 24) * VIEW_WIDTH;
const y = (feet) => VIEW_HEIGHT - 18 - ((feet - MIN_FT) / (MAX_FT - MIN_FT)) * (VIEW_HEIGHT - 60);

/** Builds the SVG path for the whole sample day. */
function curvePath() {
  const points = [];
  for (let i = 0; i <= 96; i++) {
    const t = i / 4;
    points.push(`${x(t).toFixed(1)} ${y(tideHeight(t)).toFixed(1)}`);
  }
  return `M${points.join(" L")}`;
}

/**
 * Makes the sample curve draggable.
 * @param {HTMLElement} root The `.scrubber` element that holds the readout and the SVG.
 * @param {number} now The visitor's local hour as a float, where the dot rests.
 */
export function initCurve(root, now) {
  const svg = root.querySelector("#curve");
  const hero = root.closest(".hero");
  if (!svg || !hero) return;

  const line = svg.querySelector("#line");
  const area = svg.querySelector("#area");
  const dot = svg.querySelector("#dot");
  const halo = svg.querySelector("#halo");
  const guide = svg.querySelector("#guide");
  const height = root.querySelector("#ht");
  const time = root.querySelector("#tm");
  const trend = root.querySelector("#tr");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const path = curvePath();
  line.setAttribute("d", path);
  area.setAttribute("d", `${path} L${VIEW_WIDTH} ${VIEW_HEIGHT} L0 ${VIEW_HEIGHT} Z`);

  let current = clampHour(now);
  let dragging = false;
  let frame = 0;

  function show(t) {
    current = clampHour(t);
    const px = x(current);
    const py = y(tideHeight(current));
    dot.setAttribute("cx", px);
    dot.setAttribute("cy", py);
    halo.setAttribute("cx", px);
    halo.setAttribute("cy", py);
    guide.setAttribute("x1", px);
    guide.setAttribute("x2", px);

    const feet = tideHeight(current).toFixed(1);
    const rising = isRising(current);
    height.textContent = feet;
    time.textContent = formatTime(current);
    trend.textContent = rising ? "Rising" : "Falling";
    svg.setAttribute("aria-valuenow", current.toFixed(2));
    svg.setAttribute("aria-valuetext", `${formatTime(current)}, ${feet} feet, ${rising ? "rising" : "falling"}`);

    const sky = skyAt(current);
    hero.style.setProperty("--sky-top", sky.top);
    hero.style.setProperty("--sky-bot", sky.bottom);
    hero.style.setProperty("--stars", sky.stars.toFixed(2));
  }

  const hourFromPointer = (event) => {
    const box = svg.getBoundingClientRect();
    return ((event.clientX - box.left) / box.width) * 24;
  };

  function release() {
    if (!dragging) return;
    dragging = false;
    if (reduceMotion) {
      show(localHour());
      return;
    }
    const target = localHour();
    const from = current;
    const start = performance.now();
    const step = (stamp) => {
      const f = Math.min(1, (stamp - start) / RELEASE_MS);
      show(releaseTime(from, target, f));
      if (f < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  svg.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    dragging = true;
    cancelAnimationFrame(frame);
    svg.setPointerCapture(event.pointerId);
    root.classList.add("scrubbed");
    show(hourFromPointer(event));
  });
  svg.addEventListener("pointermove", (event) => {
    if (dragging) show(hourFromPointer(event));
  });
  svg.addEventListener("pointerup", release);
  svg.addEventListener("pointercancel", release);
  svg.addEventListener("lostpointercapture", release);

  svg.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 3 : 0.5;
    const moves = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 3, PageDown: -3 };
    if (event.key in moves) {
      show(current + moves[event.key]);
      root.classList.add("scrubbed");
      event.preventDefault();
    } else if (event.key === "Home" || event.key === "End") {
      show(event.key === "Home" ? 0 : 24);
      root.classList.add("scrubbed");
      event.preventDefault();
    } else if (event.key === "Escape") {
      show(localHour());
      root.classList.remove("scrubbed");
    }
  });

  show(now);
}

function localHour() {
  const date = new Date();
  return date.getHours() + date.getMinutes() / 60;
}

const root = document.querySelector(".scrubber");
if (root) initCurve(root, localHour());
