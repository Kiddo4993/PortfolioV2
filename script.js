// Dylan Duan, Coding Version. Everything here is progressive: without JavaScript each
// chapter opener simply shows its painting as a background (style.css), and with
// reduced motion there is no smooth scroll, no zoom and no drifting.
import Lenis from "./vendor/lenis.mjs";
import { createStage } from "./stage.js";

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
// AI clips made from the paintings, cut into frames and scrubbed by scroll:
// wolf, the cover painting coming alive; morph, the charcoal snowball fight turning to colour
const SEQ = {
  wolf: { dir: "film/wolf", n: 40, frames: [], requested: false, fallback: "wolf" },
  morph: { dir: "film/morph", n: 122, frames: [], requested: false, fallback: "charcoal" },
};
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
function loadSeq(name) {
  const q = SEQ[name];
  if (q.requested) return;
  q.requested = true;
  // every 8th frame first so scrubbing works early, then fill in the rest
  const order = [];
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < q.n; i += step) if (!order.includes(i)) order.push(i);
  let next = 0;
  const pump = () => {
    if (next >= order.length) return;
    const i = order[next++];
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { q.frames[i] = img; dirty = true; pump(); };
    img.onerror = pump;
    img.src = `${q.dir}/f${String(i + 1).padStart(3, "0")}.webp`;
  };
  for (let k = 0; k < 4; k++) pump();
}
function seqFrame(name, i) {
  const f = SEQ[name].frames;
  for (let d = 0; d < SEQ[name].n; d++) {
    if (f[i - d]) return f[i - d];
    if (f[i + d]) return f[i + d];
  }
  return null;
}
load("wolf", ART.wolf);
loadSeq("wolf");

const stageEl = $("#stage");
let gl = null;
try { gl = createStage(stageEl); } catch (err) { console.warn("stage fell back to 2D", err); }
const ctx2d = gl ? null : stageEl.getContext("2d", { alpha: false });
const scenes = $$(".scene").map((el) => {
  const [fx, fy] = (el.dataset.focus || "0.5,0.5").split(",").map(Number);
  return { el, art: el.dataset.art, fx, fy, zoom: +(el.dataset.zoom || 1.3), dim: +(el.dataset.dim || 0), top: 0, height: 0 };
});

let vw = innerWidth, vh = innerHeight;
function measure() {
  vw = innerWidth; vh = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, vw < 760 ? 2 : 1.5);
  const w = Math.round(vw * dpr), h = Math.round(vh * dpr);
  if (gl) gl.resize(w, h); else { stageEl.width = w; stageEl.height = h; }
  const y = scrollY;
  for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + y; s.height = r.height; }
  chapters.forEach((c) => { c.top = c.el.getBoundingClientRect().top + y; });
  drawLines();
  dirty = true;
}

function artFor(scene, p) {
  const seq = scene.el.dataset.seq;
  if (seq) {
    loadSeq(seq);
    // the cover plays across its own scroll; the morph eases through the middle of its pinned stretch
    const t = seq === "morph" ? easeInOut(clamp01((p - 0.1) / 0.72)) : clamp01(p / 0.8);
    const f = seqFrame(seq, Math.round(t * (SEQ[seq].n - 1)));
    if (f) return { img: f, key: seq };
    return { img: load(SEQ[seq].fallback, ART[SEQ[seq].fallback]), key: SEQ[seq].fallback };
  }
  return { img: load(scene.art, ART[scene.art] || ART[SEQ[scene.art]?.fallback]), key: scene.art };
}

function sceneState(i) {
  const s = scenes[i];
  // the cover starts wide at the top of the page; the others start as they come on screen
  const p = i === 0 ? clamp01(scrollY / s.height) : clamp01((scrollY + vh - s.top) / (s.height + vh));
  // a scene that continues the same painting picks up the camera where the last one left off
  const prev = scenes[i - 1];
  const cont = prev && prev.art === s.art;
  const z = reduce ? 1 : lerp(cont ? prev.zoom : 1, s.zoom, easeOut(p));
  return { s, p, z, dim: lerp(cont ? prev.dim : 0, s.dim, clamp01(p * 3)) };
}
const pack = (st) => ({ ...artFor(st.s, st.p), zoom: st.z, fx: st.s.fx, fy: st.s.fy, dim: st.dim });

// the morph begins on the charcoal painting itself, so that hand-off needs no transition
const continues = (a, b) => a.art === b.art || (a.art === "charcoal" && b.art === "morph");
function transition(i) {
  const s = scenes[i], prev = scenes[i - 1];
  if (!prev || continues(prev, s)) return null;
  // starts once the paper above has mostly gone, ends as the chapter word arrives
  return clamp01((scrollY + vh - s.top - vh * 0.2) / (vh * 0.9));
}

// ---------- the opening: construction lines draw in around the cover box, then the painting ----------
let t0 = 0;
const intro = $(".intro-lines");
function introFade(now) { return reduce || !t0 ? (t0 ? 1 : 0) : easeInOut(clamp01((now - t0 - 900) / 1400)); }
function drawLines() {
  if (!intro) return;
  const box = $(".cover-box").getBoundingClientRect();
  const cov = $(".cover").getBoundingClientRect();
  const W = vw, H = vh, L = box.left - cov.left, T = box.top - cov.top, R = L + box.width, B = T + box.height;
  const line = (x1, y1, x2, y2, d) => `<path pathLength="1" style="--d:${d}s" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  const ring = (cx, cy, r, d) => `<circle pathLength="1" style="--d:${d}s" cx="${cx}" cy="${cy}" r="${r}"/>`;
  intro.setAttribute("viewBox", `0 0 ${W} ${H}`);
  if (!t0) { t0 = performance.now(); requestAnimationFrame(() => document.documentElement.classList.add("intro-go")); }
  intro.innerHTML = [
    line(L, 0, L, H, 0), line(R, 0, R, H, 0.08), line(0, T, W, T, 0.16), line(0, B, W, B, 0.24),
    ring(L, B, box.width * 1.05, 0.3), ring(R, T, box.height * 0.82, 0.38), ring(W * 0.5, H * 0.52, H * 0.6, 0.46),
    line(L - 14, T, L + 14, T, 0.6), line(L, T - 14, L, T + 14, 0.6), line(R - 14, B, R + 14, B, 0.64), line(R, B - 14, R, B + 14, 0.64),
  ].join("");
}

// ---------- pointer parallax on the painting ----------
const pan = [0, 0], panTo = [0, 0];
if (!reduce && matchMedia("(pointer: fine)").matches) {
  addEventListener("pointermove", (e) => { panTo[0] = (e.clientX / vw - 0.5) * 0.025; panTo[1] = (e.clientY / vh - 0.5) * 0.02; }, { passive: true });
}

let live = false; // true while something animates on its own (the intro, a transition's sparks, parallax easing)
function render(now) {
  const y = scrollY;
  let i = 0;
  for (let k = 0; k < scenes.length; k++) if (scenes[k].top < y + vh) i = k;
  const cur = sceneState(i);
  let a = pack(cur), b = null, t = 0;
  const tr = transition(i);
  if (tr !== null && tr < 1) {
    const prev = pack(sceneState(i - 1));
    if (reduce) a = tr < 0.5 ? prev : a;
    else { b = a; a = prev; t = tr; }
  }
  pan[0] += (panTo[0] - pan[0]) * 0.06; pan[1] += (panTo[1] - pan[1]) * 0.06;
  const fade = introFade(now);
  const orb = [0.5 + (cur.s.fx - 0.5) * 0.5, 0.42];
  if (gl) gl.draw({ a, b, t, orb, fade, pan, time: now / 1000 });
  else draw2d(a, fade);
  live = fade < 1 || (t > 0 && t < 1) || Math.abs(panTo[0] - pan[0]) + Math.abs(panTo[1] - pan[1]) > 0.0002;
  // look ahead: start loading the next painting while this one is on screen
  const next = scenes[i + 1];
  if (next) next.el.dataset.seq ? (cur.p > 0.2 && loadSeq(next.el.dataset.seq)) : load(next.art, ART[next.art]);
}

function draw2d(a, fade) {
  const W = stageEl.width, H = stageEl.height, img = a.img;
  ctx2d.fillStyle = "#0d0e11"; ctx2d.fillRect(0, 0, W, H);
  if (!img || !img.complete || !img.naturalWidth) return;
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * a.zoom;
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  const x = Math.min(0, Math.max(W - dw, W / 2 - a.fx * dw)), y = Math.min(0, Math.max(H - dh, H / 2 - a.fy * dh));
  ctx2d.globalAlpha = fade; ctx2d.drawImage(img, x, y, dw, dh); ctx2d.globalAlpha = 1;
  ctx2d.fillStyle = `rgba(8,9,12,${0.25 + a.dim})`; ctx2d.fillRect(0, 0, W, H);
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

  if (intro) intro.style.opacity = String(1 - clamp01(y / (vh * 0.45)));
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
    const e = easeOut(t);
    el.style.transform = `translate3d(0, ${Math.round(e * 90)}px, 0) scale(${(1 - e * 0.06).toFixed(4)})`;
    el.parentElement.style.setProperty("--pz", (1 + e * 0.28).toFixed(4));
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
  if (y !== lastY || dirty || live) {
    lastY = y; dirty = false;
    render(t);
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
