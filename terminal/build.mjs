#!/usr/bin/env node
// Builds terminal.txt: the version of this site that only exists in a terminal.
//   node terminal/build.mjs
// Vercel serves it at / to curl, wget, HTTPie and xh (see vercel.json);
// browsers get home.html. Everything is read out of home.html, and the robot
// is robot.mjs, the module the page itself drives with, so the run log is a real simulation:
// the path, times and overshoots below are what the page's robot does.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRobot, START, DT } from "../robot.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
// the cards' decoration (art, collector numbers) is marked .chrome and is not content
const html = fs.readFileSync(path.join(root, "home.html"), "utf8").replace(/<div class="chrome[^"]*"[^>]*>[\s\S]*?<\/div>/g, "");
const WIDTH = 78; // fits an 80-column terminal

// ---------- read the site ----------
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = (s) => decode(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const pick = (block, re) => { const m = block.match(re); return m ? text(m[1]) : ""; };
const links = (block) => [...block.matchAll(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map((m) => ({ url: m[1], label: text(m[2]) }));
const wp = (attrs) => { const m = attrs.match(/data-wp="(\d+),(\d+)"/); return m ? { x: +m[1], y: +m[2] } : null; };

const projects = [...html.matchAll(/<article class="project[^"]*"([^>]*)>([\s\S]*?)<\/article>/g)].map((m) => {
  const b = m[2];
  const body = [...b.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => text(p[1]));
  return {
    wp: wp(m[1]),
    title: pick(b, /<cite>(.*?)<\/cite>/),
    year: pick(b, /<time>(\d{4})<\/time>/) || pick(b, /<\/cite>,\s*(\d{4})/),
    stack: pick(b, /class="project-stack">([\s\S]*?)<\/p>/),
    about: body[0] || "",
    note: pick(b, /class="project-note">([\s\S]*?)<\/p>/),
    links: links(b.slice(Math.max(0, b.indexOf("project-links")))).filter((l) => l.url.startsWith("http")),
  };
});
// the run visits the field column by column, whatever order the page shows the cards in
const built = projects.filter((p) => p.wp).sort((a, b) => a.wp.x - b.wp.x || a.wp.y - b.wp.y);
const wip = projects.filter((p) => !p.wp);
const minorBlock = (html.match(/<ul class="minor"[^>]*>([\s\S]*?)<\/ul>/) || [])[1] || "";
// a small card's Open/Source button repeats its name link, so the terminal skips it
const minor = [...minorBlock.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => { const body = m[1].replace(/<p class="project-links"[^>]*>[\s\S]*?<\/p>/g, ""); const [l] = links(body); return { title: l?.label || "", url: l?.url || "", line: text(body) }; });
// text-only cards (THP, doc-mode, the Discord bot, the VentureLift sites) are not articles, so they ride with the smaller things
const textCards = [...html.matchAll(/<div class="feature feature-text">([\s\S]*?)<\/div>/g)].map((m) => {
  const b = m[1], title = pick(b, /<h3[^>]*>([\s\S]*?)<\/h3>/), [l] = links(b);
  return { title, url: l?.url || "", line: `${title}: ${pick(b, /class="feature-p">([\s\S]*?)<\/p>/)}` };
});
minor.push(...textCards);
const minorAttrs = (html.match(/id="smaller-things"([^>]*)>/) || [])[1] || "";
const artSite = (html.match(/href="(https:\/\/art-portfolio[^"]+)"/) || [])[1];
const filmSite = (html.match(/href="(https:\/\/media-portfolio[^"]+)"/) || [])[1];
if (built.length < 5 || minor.length < 3) throw new Error(`home.html changed shape: ${built.length} projects, ${minor.length} smaller things`);

// ---------- the robot: the same module the page imports ----------
function run(stops) {
  const robot = createRobot(START);
  const trace = [[robot.pose.x, robot.pose.y]], log = [];
  let t = 0;
  for (const stop of stops) {
    robot.retarget(stop.wp);
    let peak = 0;
    for (let i = 0; i < 8 / DT; i++) {
      robot.step();
      t += DT;
      peak = Math.max(peak, Math.abs(robot.wheel.v));
      if (i % 8 === 0) trace.push([robot.pose.x, robot.pose.y]);
      if (robot.settled()) break;
    }
    log.push({ stop, t, pose: { ...robot.pose }, overshoot: robot.overshoot, peak });
  }
  return { trace, log, total: t };
}

const route = [...built, ...(minorAttrs ? [{ title: "Smaller things", wp: wp(minorAttrs), minor: true }] : [])];
const { trace, log, total } = run(route);

// ---------- ink ----------
const esc = (c) => `\x1b[${c}m`;
const fg = (n) => esc(`38;5;${n}`);
const R = esc(0), B = esc(1), IT = esc(3);
const link = (url, label = url.replace(/^https?:\/\/|\/$/g, "").replace(/^mailto:/, "")) => `\x1b]8;;${url}\x1b\\${label}\x1b]8;;\x1b\\`;
const visible = (s) => s.replace(/\x1b\][^\x1b]*\x1b\\/g, "").replace(/\x1b\[[0-9;]*m/g, "");
const PEN = 147, GOLD = 179, MOSS = 108, FOG = 242, RED = 203;
const DRIFT = [147, 146, 182, 181, 180, 179, 173, 167, 168, 175, 139, 103];
let seed = 7; // deterministic noise, so the file only changes when content does
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const noise = (n, set = " .·:˙") => Array.from({ length: n }, () => set[Math.floor(rand() * set.length)]).join("");
function wrapText(s, width) {
  const out = []; let line = "";
  for (const word of s.split(" ")) {
    if (visible(line).length + word.length + (line ? 1 : 0) > width) { out.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}
const spaced = (s) => s.toUpperCase().split("").join(" ");
const letter = (i) => String.fromCharCode(65 + i);

// ---------- the field, in braille, with the path it actually drove ----------
function fieldMap(cols = 36, rows = 18) {
  const W = cols * 2, H = rows * 4; // braille dots
  const dots = Array.from({ length: H }, () => new Uint8Array(W));
  const at = (x, y) => [Math.min(W - 1, Math.max(0, Math.floor((x / 144) * W))), Math.min(H - 1, Math.max(0, Math.floor((y / 144) * H)))];
  for (let i = 1; i < trace.length; i++) {
    const [x0, y0] = trace[i - 1], [x1, y1] = trace[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.8));
    for (let j = 0; j <= n; j++) { const [cx, cy] = at(x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n); dots[cy][cx] = 1; }
  }
  const bits = [[0, 0, 0x01], [0, 1, 0x02], [0, 2, 0x04], [1, 0, 0x08], [1, 1, 0x10], [1, 2, 0x20], [0, 3, 0x40], [1, 3, 0x80]];
  const marks = new Map(route.map((s, i) => { const [cx, cy] = at(s.wp.x, s.wp.y); return [`${Math.floor(cx / 2)},${Math.floor(cy / 4)}`, i]; }));
  const lines = [`${fg(FOG)}┌${"─".repeat(cols)}┐${R}`];
  for (let r = 0; r < rows; r++) {
    let s = `${fg(FOG)}│${R}`;
    for (let c = 0; c < cols; c++) {
      const m = marks.get(`${c},${r}`);
      if (m !== undefined) { s += `${B}${fg(DRIFT[m % DRIFT.length])}${letter(m)}${R}`; continue; }
      let b = 0;
      for (const [dx, dy, bit] of bits) if (dots[r * 4 + dy][c * 2 + dx]) b |= bit;
      if (b) s += `${fg(PEN)}${String.fromCharCode(0x2800 + b)}${R}`;
      else if (c % (cols / 6) === 0 && r % (rows / 6) === 0) s += `${fg(238)}+${R}`;
      else s += " ";
    }
    lines.push(s + `${fg(FOG)}│${R}`);
  }
  lines.push(`${fg(FOG)}└${"─".repeat(cols)}┘${R}`);
  return lines;
}

// ---------- compose ----------
const out = [];
const put = (s = "") => out.push(s);
const fmt = (n, w = 5) => n.toFixed(1).padStart(w);

put();
put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put(`${fg(GOLD)}${B} ${spaced("dylan duan")}${R}${fg(FOG)}   autonomous run, recorded${R}`);
put(`${fg(FOG)} you came in through a terminal, so you get the robot's log instead of${R}`);
put(`${fg(FOG)} the website. it drove to every project. this is what it wrote down.${R}`);
put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put();

// map on the left, legend on the right
const map = fieldMap();
const legend = [
  `${fg(FOG)}12 ft field, 6 x 6 tiles${R}`,
  `${fg(FOG)}start: bottom-left tile${R}`,
  `${fg(FOG)}columns: robots, ai, learning, people${R}`,
  "",
  ...route.map((s, i) => `${B}${fg(DRIFT[i % DRIFT.length])}${letter(i)}${R}  ${s.minor ? `${fg(FOG)}smaller things${R}` : s.title}`),
  "",
  `${fg(PEN)}⠒⠒${R}${fg(FOG)} the path it actually drove${R}`,
];
map.forEach((line, i) => put(` ${line}   ${legend[i] ?? ""}`));
put();

// the run log
put(`${fg(PEN)}${B} ${spaced("run log")}${R}  ${fg(FOG)}${"╌".repeat(WIDTH - 17)}${R}`);
put(`${fg(FOG)} t is seconds since the match started. + is how far it rolled past.${R}`);
put();
log.forEach((entry, i) => {
  const p = entry.stop, c = DRIFT[i % DRIFT.length];
  const indent = " ".repeat([1, 4, 8, 12, 8, 4][i % 6]);
  const inner = WIDTH - indent.length - 4;
  const stamp = `t+${entry.t.toFixed(2).padStart(5)}s  ${letter(i)}  x${fmt(entry.pose.x)} y${fmt(entry.pose.y)}  +${entry.overshoot.toFixed(1)} in`;
  put(`${indent}${fg(c)}┌─ ${fg(FOG)}${stamp} ${fg(c)}${"─".repeat(Math.max(2, inner - stamp.length - 2))}${R}`);
  if (p.minor) {
    put(`${indent}${fg(c)}│${R} ${B}${fg(c)}Smaller things${R}`);
    minor.forEach((m) => wrapText(m.line, inner - 2).forEach((l, j) => {
      const shown = j === 0 && m.url ? l.replace(m.title, `${fg(c)}${link(m.url, m.title)}${R}`) : l;
      put(`${indent}${fg(c)}│${R} ${j ? "  " : "▪ "}${shown}`);
    }));
    put(`${indent}${fg(c)}└${R}`);
    put();
    return;
  }
  put(`${indent}${fg(c)}│${R} ${B}${fg(c)}${p.title}${R}${p.year ? `${fg(FOG)}, ${p.year}${R}` : ""}`);
  if (p.stack) put(`${indent}${fg(c)}│${R} ${fg(FOG)}${p.stack}${R}`);
  wrapText(p.about, inner).forEach((l) => put(`${indent}${fg(c)}│${R} ${l}`));
  if (p.note) wrapText(`“${p.note}”`, inner - 2).forEach((l) => put(`${indent}${fg(c)}│${R}   ${IT}${fg(FOG)}${l}${R}`));
  const shown = p.links.map((l) => `${fg(c)}${link(l.url)}${R}`);
  const one = shown.join(`${fg(FOG)}  ·  ${R}`);
  if (!shown.length) put(`${indent}${fg(c)}└→${R} ${fg(FOG)}private repo${R}`);
  else if (visible(one).length <= inner) put(`${indent}${fg(c)}└→${R} ${one}`);
  else shown.forEach((l, j) => put(`${indent}${fg(c)}${j === shown.length - 1 ? "└→" : "├→"}${R} ${l}`));
  put();
});

// the verdict: VEX autonomous periods are 15 seconds
const over = total - 15;
put(`${fg(over > 0 ? RED : MOSS)}${B} ${spaced("verdict")}${R}`);
put(` total run ${B}${total.toFixed(2)} s${R}, top speed ${Math.max(...log.map((l) => l.peak)).toFixed(1)} in/s, worst overshoot ${Math.max(...log.map((l) => l.overshoot)).toFixed(1)} in.`);
if (over > 0) {
  const cut = log.findIndex((l) => l.t > 15);
  put(`${fg(FOG)} the autonomous period is 15 s, so it ran ${over.toFixed(1)} s over. on a real field${R}`);
  put(`${fg(FOG)} it would have frozen on the way to ${letter(cut)}. too many projects. not sorry.${R}`);
} else {
  put(`${fg(FOG)} inside the 15 s autonomous period, with ${(-over).toFixed(1)} s to spare.${R}`);
}
put();

put(`${fg(MOSS)}${B} ${spaced("still in the pits")}${R} ${fg(FOG)}(not finished, no links yet)${R}`);
wip.forEach((w) => {
  put(`${fg(MOSS)}  ⌁ ${B}${w.title}${R}  ${fg(FOG)}${w.stack}${R}`);
  wrapText(w.about, WIDTH - 6).forEach((l) => put(`    ${l}`));
});
put();

put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put(` ${fg(PEN)}${link("https://portfolio-v2-psi-seven.vercel.app", "open this address in a browser")}${R}${fg(FOG)} to watch it drive.${R}`);
put(` ${fg(FOG)}code${R}  ${link("https://github.com/Kiddo4993")}   ${fg(FOG)}mail${R}  ${link("mailto:dylanduancanada@gmail.com")}`);
if (artSite) put(` ${fg(FOG)}art${R}   ${link(artSite)}`);
if (filmSite) put(` ${fg(FOG)}film${R}  ${link(filmSite)}`);
put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put();

const body = out.join("\n") + R + "\n";
const tooWide = out.map(visible).filter((l) => [...l].length > 80);
if (tooWide.length) throw new Error(`lines over 80 columns:\n${tooWide.join("\n")}`);
fs.writeFileSync(path.join(root, "terminal.txt"), body);
console.log(`terminal.txt: ${out.length} lines, ${built.length} projects, ${minor.length} smaller things, ${wip.length} in progress, run ${total.toFixed(2)} s`);
