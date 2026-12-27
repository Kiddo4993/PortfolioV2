// Dylan Duan, Coding Version. Everything here is progressive: without JavaScript each
// chapter opener simply shows its painting as a background (style.css), and with
// reduced motion there is no smooth scroll, no zoom and no drifting.
import Lenis from "./vendor/lenis.mjs";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// ---------- smooth scroll (the reference page uses Lenis too) ----------
const lenis = reduce ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: 0 } });

// ---------- the paintings ----------
const ART = {
  wolf: "art/recurrence.webp",
  khwarizmi: "art/al-khwarizmi.webp",
  street: "art/street-corner.webp",
  charcoal: "art/door-to-friendship.webp",
  colour: "art/door-to-friendship-colour.webp",
  ink: "art/life-after-effects-ink.webp",
};
const MORPH_FRAMES = 122; // film/morph/f001…f122.webp, the AI-generated charcoal-to-colour turn
const images = {};
function load(key, src) {
  if (images[key]) return images[key];
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  images[key] = img;
  img.onload = () => { dirty = true; };
  return img;
}
load("wolf", ART.wolf);

const morph = [];
let morphRequested = false;
function loadMorph() {
  if (morphRequested) return;
  morphRequested = true;
  // every 4th frame first so scrubbing works early, then fill in the rest
  const order = [];
  for (let step of [8, 4, 2, 1]) for (let i = 0; i < MORPH_FRAMES; i += step) if (!order.includes(i)) order.push(i);
  let next = 0;
  const pump = () => {
    if (next >= order.length) return;
    const i = order[next++];
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { morph[i] = img; dirty = true; pump(); };
    img.onerror = pump;
    img.src = `film/morph/f${String(i + 1).padStart(3, "0")}.webp`;
  };
  for (let k = 0; k < 4; k++) pump();
}
function morphFrame(i) {
  for (let d = 0; d < MORPH_FRAMES; d++) {
    if (morph[i - d]) return morph[i - d];
    if (morph[i + d]) return morph[i + d];
  }
  return null;
}

const stage = $("#stage");
const ctx = stage.getContext("2d", { alpha: false });
const scenes = $$(".scene").map((el) => {
  const [fx, fy] = (el.dataset.focus || "0.5,0.5").split(",").map(Number);
  return { el, art: el.dataset.art, fx, fy, zoom: +(el.dataset.zoom || 1.12), dim: +(el.dataset.dim || 0), bloom: "bloom" in el.dataset, top: 0, height: 0 };
});

let vw = innerWidth, vh = innerHeight, dpr = 1;
function measure() {
  vw = innerWidth; vh = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 1.5);
  stage.width = Math.round(vw * dpr);
  stage.height = Math.round(vh * dpr);
  const y = scrollY;
  for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + y; s.height = r.height; }
  chapters.forEach((c) => { c.top = c.el.getBoundingClientRect().top + y; });
  dirty = true;
}

function artFor(scene, p) {
  if (scene.art === "morph") {
    loadMorph();
    const t = easeInOut(clamp01((p - 0.1) / 0.72));
    return morphFrame(Math.round(t * (MORPH_FRAMES - 1))) || load("charcoal", ART.charcoal);
  }
  return load(scene.art, ART[scene.art]);
}

// cover-fit the painting, zoomed toward its focal point
function paint(img, scale, fx, fy, alpha = 1) {
  if (!img || !img.complete || !img.naturalWidth) return false;
  const W = stage.width, H = stage.height;
  const base = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const s = base * scale;
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  // keep the focal point where it sits at scale 1, then let it drift toward centre as we zoom
  const x0 = (W - img.naturalWidth * base) / 2 + fx * img.naturalWidth * base;
  const y0 = (H - img.naturalHeight * base) / 2 + fy * img.naturalHeight * base;
  const k = (scale - 1) / 0.4;
  const cx = lerp(x0, W * 0.5, clamp01(k) * 0.5), cy = lerp(y0, H * 0.5, clamp01(k) * 0.5);
  let x = cx - fx * dw, y = cy - fy * dh;
  x = Math.min(0, Math.max(W - dw, x));
  y = Math.min(0, Math.max(H - dh, y));
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x, y, dw, dh);
  ctx.globalAlpha = 1;
  return true;
}

function shade(dim) {
  const W = stage.width, H = stage.height;
  if (dim > 0) { ctx.fillStyle = `rgba(8,9,12,${dim})`; ctx.fillRect(0, 0, W, H); }
  // the chapter word and its line sit bottom-left: darken there, like a vignette in the paint
  let g = ctx.createLinearGradient(0, H, 0, H * 0.35);
  g.addColorStop(0, "rgba(6,6,8,0.55)");
  g.addColorStop(1, "rgba(6,6,8,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createLinearGradient(0, 0, W * 0.55, 0);
  g.addColorStop(0, "rgba(6,6,8,0.42)");
  g.addColorStop(1, "rgba(6,6,8,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// a burst of warm light, the way the reference page cuts from one painting to the next
function bloom(t, fx, fy) {
  if (t <= 0) return;
  const W = stage.width, H = stage.height;
  const x = W * fx, y = H * fy;
  const r = Math.max(W, H) * (0.15 + 1.1 * t);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,250,236,${Math.min(1, t * 1.4)})`);
  g.addColorStop(0.35, `rgba(255,236,200,${t * 0.85})`);
  g.addColorStop(1, "rgba(255,236,200,0)");
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
}

function sceneState(i) {
  const s = scenes[i];
  const p = clamp01((scrollY + vh - s.top) / (s.height + vh));
  // a scene that continues the same painting picks up the zoom where the last one left off
  const prev = scenes[i - 1];
  const from = prev && prev.art === s.art ? prev.zoom : 1;
  const fromDim = prev && prev.art === s.art ? prev.dim : 0;
  const z = reduce ? 1 : lerp(from, s.zoom, easeOut(p));
  return { s, p, z, dim: lerp(fromDim, s.dim, clamp01(p * 3)) };
}

function render() {
  const y = scrollY;
  let i = 0;
  for (let k = 0; k < scenes.length; k++) if (scenes[k].top < y + vh) i = k;
  const cur = sceneState(i);
  ctx.fillStyle = "#0d0e11";
  ctx.fillRect(0, 0, stage.width, stage.height);

  if (cur.s.bloom && i > 0 && !reduce) {
    // first 30% of the opener: light floods in, the painting changes under it, light ebbs
    const t = clamp01(cur.p / 0.3);
    const prev = sceneState(i - 1);
    if (t < 0.5) { paint(artFor(prev.s, 1), prev.z + t * 0.12, prev.s.fx, prev.s.fy); shade(prev.dim); }
    else { paint(artFor(cur.s, cur.p), cur.z, cur.s.fx, cur.s.fy); shade(cur.dim); }
    bloom(Math.sin(Math.PI * t), lerp(prev.s.fx, cur.s.fx, t), lerp(prev.s.fy, cur.s.fy, t) * 0.8);
  } else {
    if (!paint(artFor(cur.s, cur.p), cur.z, cur.s.fx, cur.s.fy) && i > 0) {
      const prev = sceneState(i - 1);
      paint(artFor(prev.s, 1), prev.z, prev.s.fx, prev.s.fy);
    }
    shade(cur.dim);
  }
  // look ahead: start loading the next painting while this one is on screen
  const next = scenes[i + 1];
  if (next) next.art === "morph" ? (cur.p > 0.2 && loadMorph()) : load(next.art, ART[next.art]);
}

// ---------- chapters, rail and the cover ----------
const chapters = $$(".chapter").map((el) => ({ el, id: el.id, name: $(`.rail a[data-chapter="${el.id}"]`)?.firstChild.textContent.trim(), top: 0 }));
const rail = $(".rail");
const railLinks = $$(".rail a");
const railNow = $("[data-rail-now]");
const slot = $(".rail-slot");
const papers = $$(".paper, .ledger");
let currentChapter = null;

function chrome() {
  const y = scrollY;
  let on = null;
  for (const c of chapters) if (c.top <= y + vh * 0.5) on = c;
  if (on !== currentChapter) {
    currentChapter = on;
    railLinks.forEach((a) => a.classList.toggle("is-on", on && a.dataset.chapter === on.id));
    railLinks.forEach((a) => (on && a.dataset.chapter === on.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    railNow.textContent = on ? on.name : "Cover";
  }

  // the chapter list starts inside the cover box and travels down to its rail
  const slotVisible = slot && slot.offsetParent && innerWidth > 760;
  const k = reduce ? 1 : easeInOut(clamp01(y / (vh * 0.6)));
  if (slotVisible && k < 1) {
    const sr = slot.getBoundingClientRect();
    const rh = rail.offsetHeight;
    const dx = sr.left - 28, dy = sr.top - (vh - 22 - rh);
    rail.style.transform = `translate3d(${dx * (1 - k)}px, ${dy * (1 - k)}px, 0)`;
  } else rail.style.transform = "";
  document.body.toggleAttribute("data-cover", slotVisible ? k < 0.98 : y < vh * 0.35);

  // ink on paper, white on paintings
  const over = (py) => papers.some((p) => { const r = p.getBoundingClientRect(); return r.top - 30 < py && r.bottom + 30 > py; });
  document.body.dataset.top = over(40) ? "paper" : "art";
  document.body.dataset.rail = over(vh - 60) ? "paper" : "art";
}

// ---------- small parallax: screenshots settle onto their plates, the cloud drifts ----------
const plates = $$(".plate-ui");
const cloud = $$(".cloud li");
function drift() {
  if (reduce) return;
  for (const el of plates) {
    const r = el.parentElement.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) continue;
    const t = clamp01((r.top - vh * 0.25) / (vh * 0.75));
    el.style.transform = `translate3d(0, ${Math.round(easeOut(t) * 70)}px, 0)`;
  }
  if (vw > 760) for (const el of cloud) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) continue;
    const d = +getComputedStyle(el).getPropertyValue("--d");
    el.style.transform = `translate3d(0, ${((r.top + r.height / 2 - vh / 2) * d) / 500}px, 0)`;
  }
}

// ---------- the robot ----------
const drive = $(".drive");
let robot = null, robotLoading = false;
function driveProgress() {
  const r = drive.getBoundingClientRect();
  return clamp01(-r.top / (r.height - vh));
}
if (drive) {
  new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting) || robotLoading) return;
    robotLoading = true;
    import("./robot3d.js").then(async ({ mountRobot }) => {
      const r = (k) => $(`[data-r="${k}"]`);
      robot = await mountRobot($("#robot-gl"), { x: r("x"), y: r("y"), t: r("t"), e: r("e"), v: r("v") });
      robot.update(driveProgress());
    }).catch((err) => { console.warn("robot did not load", err); drive.classList.add("no-robot"); });
  }, { rootMargin: "120% 0px" }).observe(drive);
}

// ---------- the loop ----------
let dirty = true, lastY = -1;
function frame(t) {
  lenis?.raf(t);
  const y = scrollY;
  if (y !== lastY || dirty) {
    lastY = y; dirty = false;
    render();
    chrome();
    drift();
    if (robot) { const r = drive.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) robot.update(driveProgress()); }
  }
  requestAnimationFrame(frame);
}

addEventListener("resize", () => { measure(); if (robot) robot.update(driveProgress()); });
addEventListener("load", measure);
document.fonts?.ready.then(measure);
measure();
requestAnimationFrame(frame);

// ---------- doors: the film door plays its loop on hover, or when it is on screen on touch ----------
const film = $(".door video");
if (film && !reduce) {
  const door = film.closest(".door");
  const play = () => { film.preload = "auto"; film.play().catch(() => {}); };
  const stop = () => film.pause();
  door.addEventListener("pointerenter", play);
  door.addEventListener("pointerleave", stop);
  door.addEventListener("focus", play);
  door.addEventListener("blur", stop);
  if (matchMedia("(hover: none)").matches) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.6 }).observe(door);
  }
}

// ---------- copy ----------
for (const b of $$("[data-copy]")) {
  b.addEventListener("click", async () => {
    const text = document.getElementById(b.dataset.copy).textContent.trim();
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; }
    catch { b.textContent = "Select it and copy"; }
    setTimeout(() => { b.textContent = "Copy"; }, 1800);
  });
}
