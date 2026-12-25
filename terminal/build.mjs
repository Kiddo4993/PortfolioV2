#!/usr/bin/env node
// Builds terminal.txt: the version of this site that only exists in a terminal.
//   node terminal/build.mjs
// Vercel serves it at / to curl, wget and HTTPie (see vercel.json); browsers
// get home.html. Every project and artwork is read out of home.html, so the
// two versions can't drift apart. No dependencies.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const html = fs.readFileSync(path.join(root, "home.html"), "utf8");
const WIDTH = 78; // fits an 80-column terminal

// ---------- read the site ----------
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = (s) => decode(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const pick = (block, re) => { const m = block.match(re); return m ? text(m[1]) : ""; };
const links = (block) => [...block.matchAll(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map((m) => ({ url: m[1], label: text(m[2]) }));

function software() {
  const out = [];
  for (const m of html.matchAll(/<article class="(?:work work--feature|label)">([\s\S]*?)<\/article>/g)) {
    const b = m[1];
    const label = b.includes('class="label"') ? b.slice(b.indexOf('class="label"')) : b;
    const plain = [...label.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => text(p[1]));
    out.push({
      title: pick(b, /<cite>(.*?)<\/cite>/),
      year: pick(b, /<\/cite>,\s*(\d{4})/),
      medium: pick(b, /class="label-medium">([\s\S]*?)<\/p>/),
      about: plain[0] || "",
      note: pick(b, /class="label-note">([\s\S]*?)<\/p>/),
      links: links(b.slice(b.indexOf("label-links"))).filter((l) => l.url.startsWith("http")),
    });
  }
  return out;
}

function smaller() {
  const list = html.match(/<ul class="minor">([\s\S]*?)<\/ul>/);
  return [...(list ? list[1] : "").matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => {
    const [link] = links(m[1]);
    return { title: link ? link.label : "", url: link ? link.url : "", line: text(m[1]) };
  });
}

function art() {
  return [...html.matchAll(/<figure class="work[^"]*">([\s\S]*?)<\/figure>/g)].map((m) => {
    const b = m[1];
    const ps = [...b.matchAll(/<p(?: class="([^"]*)")?>([\s\S]*?)<\/p>/g)];
    return {
      title: pick(b, /<cite>(.*?)<\/cite>/),
      medium: pick(b, /class="label-medium">([\s\S]*?)<\/p>/),
      award: ps.filter((p) => !p[1]).map((p) => text(p[2]))[0] || "",
    };
  });
}

// Real projects that aren't on the wall yet.
const WORKSHOP = [
  { title: "Deep Underground", medium: "Luau, Roblox Studio, Blender", about: "A survival horror roguelike for 1 to 4 players. You start at depth 6 and climb to the surface, crafting C4 while demons hunt you by sound." },
  { title: "Override VR Simulator", medium: "JavaScript, Three.js", about: "This season's VEX V5RC field, Override, rebuilt from the game manual so the team can practise and plan in a browser." },
];

const projects = software(), minor = smaller(), pieces = art();
if (projects.length < 5 || pieces.length < 5) throw new Error(`home.html changed shape: ${projects.length} projects, ${pieces.length} artworks`);

// ---------- ink ----------
const esc = (c) => `\x1b[${c}m`;
const fg = (n) => esc(`38;5;${n}`);
const R = esc(0), DIM = esc(2), B = esc(1), IT = esc(3);
const link = (url, label = url.replace(/^https?:\/\/|\/$/g, "").replace(/^mailto:/, "")) => `\x1b]8;;${url}\x1b\\${label}\x1b]8;;\x1b\\`;
const visible = (s) => s.replace(/\x1b\][^\x1b]*\x1b\\/g, "").replace(/\x1b\[[0-9;]*m/g, "");
const PAPER = 236, CHALK = 254, PEN = 147, GOLD = 179, RUST = 167, MOSS = 108, FOG = 242;
// one hue per accession record, drifting from pen blue to gold down the page
const DRIFT = [147, 146, 182, 181, 180, 179, 173, 167, 168, 175, 139, 103];

let seed = 7; // deterministic noise, so the file only changes when content does
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const noise = (n, set = " .·:˙") => Array.from({ length: n }, () => set[Math.floor(rand() * set.length)]).join("");

function wrap(s, width) {
  const out = []; let line = "";
  for (const word of s.split(" ")) {
    if (visible(line).length + word.length + (line ? 1 : 0) > width) { out.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}
const spaced = (s) => s.toUpperCase().split("").join(" ");

// ---------- Recurrence in braille ----------
function braille(file) {
  const buf = fs.readFileSync(file);
  const w = buf.readInt32LE(18), hRaw = buf.readInt32LE(22), h = Math.abs(hRaw), off = buf.readUInt32LE(10);
  const row = Math.ceil((w * 3) / 4) * 4;
  const lum = (x, y) => {
    const yy = hRaw < 0 ? y : h - 1 - y, i = off + yy * row + x * 3;
    return 0.0722 * buf[i] + 0.7152 * buf[i + 1] + 0.2126 * buf[i + 2];
  };
  const M = 4; // the photo has a strip of white wall round the paper: crop it
  const L = (x, y) => lum(x + M, y + M);
  const W = w - 2 * M, H = h - 2 * M;
  // White ink on black paper, with a smoky wash at the top. A pixel counts as
  // ink when it's clearly brighter than its own neighbourhood, so the drawn
  // lines survive and the haze doesn't turn into a solid block.
  const R = 3;
  const local = (x, y) => {
    let sum = 0, n = 0;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const xx = x + i, yy = y + j;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H) { sum += L(xx, yy); n++; }
    }
    return sum / n;
  };
  const ink = (x, y) => { const v = L(x, y); return v > 70 && v > local(x, y) + 14; };
  const dots = [[0, 0, 0x01], [0, 1, 0x02], [0, 2, 0x04], [1, 0, 0x08], [1, 1, 0x10], [1, 2, 0x20], [0, 3, 0x40], [1, 3, 0x80]];
  const lines = [];
  for (let y = 0; y < H; y += 4) {
    let s = "";
    for (let x = 0; x < W; x += 2) {
      let bits = 0;
      for (const [dx, dy, bit] of dots) if (x + dx < W && y + dy < H && ink(x + dx, y + dy)) bits |= bit;
      s += String.fromCharCode(0x2800 + bits);
    }
    lines.push(s);
  }
  return lines;
}
const wolfFile = path.join(here, "wolf.txt");
const wolf = fs.existsSync(path.join(here, "recurrence.bmp"))
  ? braille(path.join(here, "recurrence.bmp"))
  : fs.readFileSync(wolfFile, "utf8").trimEnd().split("\n");
fs.writeFileSync(wolfFile, wolf.join("\n") + "\n");

// ---------- compose ----------
const out = [];
const put = (s = "") => out.push(s);
const rule = (ch = "─", n = WIDTH) => ch.repeat(n);

put();
put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put(`${fg(GOLD)}${B} ${spaced("the dylan duan collection")}${R}${fg(FOG)}   storage room b${R}`);
put(`${fg(FOG)} the gallery upstairs is closed. you came in through a terminal,${R}`);
put(`${fg(FOG)} so this is the basement: everything, in crates, under bad light.${R}`);
put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put();

// the wolf on the left, its wall label drifting down the right
const label = [
  `${fg(FOG)}ACC. 2026.001${R}`,
  "",
  ...wrap(pieces[0].title, 28).map((l) => `${IT}${fg(CHALK)}${l}${R}`),
  ...wrap(pieces[0].medium, 28).map((l) => `${fg(FOG)}${l}${R}`),
  "",
  ...wrap(pieces[0].award, 28).map((l) => `${fg(GOLD)}${l}${R}`),
  "",
  `${fg(FOG)}condition: copied into braille${R}`,
  `${fg(FOG)}by a script, at 2 dots a pixel.${R}`,
  `${fg(FOG)}the original is in better shape.${R}`,
];
const gap = WIDTH - wolf[0].length - 31;
wolf.forEach((line, i) => {
  const right = label[i - 4] ?? "";
  const pad = " ".repeat(Math.max(2, gap + Math.round(Math.sin(i / 3) * 2)));
  put(` ${fg(CHALK)}${line}${R}${pad}${right}`);
});
put();

// software, as accession records stepping down the page like a staircase
put(`${fg(PEN)}${B} ${spaced("software")}${R}  ${fg(FOG)}${rule("╌", WIDTH - 20)}${R}`);
put(`${fg(FOG)} things I built. anything with a link runs if you open it.${R}`);
put();
projects.forEach((p, i) => {
  const c = DRIFT[i % DRIFT.length];
  const indent = " ".repeat([1, 4, 8, 12, 8, 4][i % 6]);
  const inner = WIDTH - indent.length - 4;
  const acc = `ACC. ${p.year || "2026"}.${String(i + 14).padStart(3, "0")}`;
  put(`${indent}${fg(c)}┌─ ${fg(FOG)}${acc} ${fg(c)}${rule("─", Math.max(3, inner - acc.length - 2))}${R}`);
  put(`${indent}${fg(c)}│${R} ${B}${fg(c)}${p.title}${R}${p.year ? `${fg(FOG)}, ${p.year}${R}` : ""}`);
  if (p.medium) put(`${indent}${fg(c)}│${R} ${fg(FOG)}${p.medium}${R}`);
  wrap(p.about, inner).forEach((l) => put(`${indent}${fg(c)}│${R} ${l}`));
  if (p.note) wrap(`“${p.note}”`, inner - 2).forEach((l) => put(`${indent}${fg(c)}│${R}   ${IT}${fg(FOG)}${l}${R}`));
  const shown = p.links.map((l) => `${fg(c)}${link(l.url)}${R}`);
  const one = shown.join(`${fg(FOG)}  ·  ${R}`);
  if (!shown.length) put(`${indent}${fg(c)}└→${R} ${fg(FOG)}private repo${R}`);
  else if (visible(one).length <= inner) put(`${indent}${fg(c)}└→${R} ${one}`);
  else shown.forEach((l, j) => put(`${indent}${fg(c)}${j === shown.length - 1 ? "└→" : "├→"}${R} ${l}`));
  put();
});

// smaller things, crammed into the back of the drawer
put(`${fg(RUST)}${B} ${spaced("smaller things")}${R} ${fg(FOG)}(back of the drawer)${R}`);
minor.forEach((m) => {
  wrap(m.line, WIDTH - 8).forEach((l, j) => {
    const shown = j === 0 && m.url ? l.replace(m.title, `${fg(RUST)}${link(m.url, m.title)}${R}`) : l;
    put(`${j === 0 ? `${fg(FOG)}  ▪  ${R}` : "     "}${shown}`);
  });
});
put();

// what's still on the workbench
put(`${fg(MOSS)}${B} ${spaced("on the workbench")}${R} ${fg(FOG)}(not finished, not on the wall yet)${R}`);
WORKSHOP.forEach((w) => {
  put(`${fg(MOSS)}  ⌁ ${B}${w.title}${R}  ${fg(FOG)}${w.medium}${R}`);
  wrap(w.about, WIDTH - 6).forEach((l) => put(`    ${l}`));
});
put();

// the art, as a crate list
put(`${fg(GOLD)}${B} ${spaced("in the crates")}${R} ${fg(FOG)}(ink, gouache, charcoal, acrylic. no ai.)${R}`);
pieces.forEach((a, i) => {
  const head = `${fg(FOG)}  crate ${String(i + 1).padStart(2, "0")} ${R}${IT}${fg(CHALK)}${a.title}${R}`;
  if (visible(head).length + a.medium.length + 2 <= WIDTH) put(`${head}  ${fg(FOG)}${a.medium}${R}`);
  else { put(head); put(`            ${fg(FOG)}${a.medium}${R}`); }
  if (a.award) wrap(a.award, WIDTH - 12).forEach((l) => put(`            ${fg(GOLD)}${l}${R}`));
});
put();

put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put(` ${fg(PEN)}${link("https://portfolio-v2-psi-seven.vercel.app", "open this address in a browser")}${R}${fg(FOG)} and the lights come on.${R}`);
put(` ${fg(FOG)}code${R}  ${link("https://github.com/Kiddo4993")}   ${fg(FOG)}art${R}  ${link("https://www.instagram.com/dylan_duan2010/", "instagram @dylan_duan2010")}`);
put(` ${fg(FOG)}mail${R}  ${link("mailto:dylanduancanada@gmail.com")}`);
put(`${fg(FOG)}${noise(WIDTH)}${R}`);
put();

const body = out.join("\n") + R + "\n";
const tooWide = out.map(visible).filter((l) => [...l].length > 80);
if (tooWide.length) throw new Error(`lines over 80 columns:\n${tooWide.join("\n")}`);
fs.writeFileSync(path.join(root, "terminal.txt"), body);
console.log(`terminal.txt: ${out.length} lines, ${projects.length} projects, ${minor.length} smaller things, ${pieces.length} artworks`);
