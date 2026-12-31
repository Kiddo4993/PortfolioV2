# DESIGN.md: Coding Version

The portfolio is an edition in six chapters. Each chapter opens on one of Dylan's paintings, drawn
full-bleed on a fixed canvas; a giant chapter word and a serif line scroll over it, then torn paper
slides up carrying the projects. Everything below describes what shipped in `home.html`,
`style.css`, `script.js` and `robot3d.js`.

Mode: Experience. Direction contract: `.impeccable/surfaces/home-html.md` (pinned by the user to the
motion and graphic treatment of a product-release edition page; techniques only, no borrowed brand).

## Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#e6e5da` | Torn paper, the ledger; same fill as `img/torn-*.svg` |
| `--paper-hi` | `#f6f5ee` | Paper fibre along torn edges, code chips |
| `--ink` | `#23221a` | Text on paper (13.9:1) |
| `--ink-2` | `#4f4e43` | Secondary text on paper (6.4:1) |
| `--night` | `#0d0e11` | Behind the canvas, cover box, door ground |

Over paintings, text is white. Legibility comes from the canvas itself: a bottom-up and a left-right
darkening are painted under every chapter word, and `data-dim` darkens busy paintings further.

## Type

| Role | Face | Setting |
|---|---|---|
| Chapter words | Host Grotesk 650 | `clamp(64px, 13.4vw, 220px)`, line-height 0.84, tracking -0.04em |
| Chapter lines, subheads | Alegreya italic 400 | `clamp(28px, 3.25vw, 52px)` |
| Swash initial | Pinyon Script | 2.05em of the line, dropped 0.2em |
| UI and body | Host Grotesk 400–650 | 15.5px body on paper |
| Readout, code | system monospace | 12.5px, tabular |

All self-hosted with OFL licences in `fonts/`.

## Components

- **Stage** (`canvas#stage`, `stage.js`): fixed, full viewport, one WebGL quad (2D canvas fallback). The active scene is the last `.scene` whose top is
  above the bottom of the viewport. Each scene names its painting (`data-art`), focal point
  (`data-focus`), zoom target (`data-zoom`) and dimming (`data-dim`).
- **Opener**: 190vh. Word starts at 92vh, line 34vh below it, painting credit bottom-right.
- **Paper**: torn SVG edges as `::before`/`::after` with a soft drop shadow; left padding equals the
  rail's gutter (`--gut`).
- **Feature**: a plate (crop of the chapter painting via `--crop`/`--at`) with a real screenshot
  floating on it, a bold title, light text, an italic serif note, outline pills for links.
- **Cloud**: the stack words in Alegreya italic, absolutely placed, drifting at per-word rates (`--d`).
- **Rail**: chapter list with roman numerals, bottom-left; it starts inside the cover box and travels
  to its corner. White over paintings, ink over paper. On phones it collapses to the current chapter.
- **Drive**: 380vh with a sticky stage; three.js renders `robot/robot.glb` on a field patch, driven by
  a recorded run of `robot.mjs`, with a live readout (x, y, θ, error, speed).
- **Ledger**: a paper sheet over the inverted ink drawing, two dense columns of smaller things.
- **Doors**: Art (painting) and Film (looping clip on hover) linking the other two portfolios.

## Motion

Smooth scroll is Lenis (`lerp 0.085`). Everything else is driven by scroll position, not time:

- the cover painting itself moves: 40 frames of an AI clip of *Recurrence* (the wolf lowers its head to the
  child) are scrubbed across the cover's scroll;
- the opening: construction lines draw themselves around the cover box on black (SVG, 1.5s), then
  the box, the painting and the chrome arrive in that order;
- the stage is a WebGL shader (`stage.js`): each painting pushes in toward a face (zoom up to 1.7) as
  you scroll, with slight pointer parallax;
- between chapters the painting dissolves: it turns to white line-work (Sobel edges), an orb of light
  opens, the picture burns away from the orb into sparks and a starfield, and the next painting draws
  itself back in from its own lines, then fills with colour;
- the charcoal-to-colour turn in chapter IV: 122 WebP frames of an AI clip (MiniMax H3 Max via
  Creative Claw, first and last frames are Dylan's two paintings), scrubbed while the chapter holds;
- plates settle as they arrive (the painting crop scales 1.28 to 1, the screenshot rises 90px);
  cloud words drift at their own rates, the small ones blurred and pale like distant ones;
- the robot drives, lifts its arm at 74–88%, and the camera cranes up at the end.
- each lead project is a set-piece: its section is 230vh and the stage sticks while `--p` runs 0 to 1,
  and every effect is a function of `--p` in CSS (scroll back and it plays backwards):
  - **Fixel:** the screenshot rises and settles while crops of the chapter painting and two fact chips
    orbit it at three depths (back ones blurred and pale);
  - **Train AI:** pale cards drift past at depth-scaled speeds behind the screenshot; a prompt in
    front types the clone command, then holds;
  - **SparkVEX, Star Trek Lab:** a full-length capture of the live site scrolls inside a browser
    window, with a tap ring at three points;
  - **For people:** SaintThunderBird and Leo Club rise in as a staggered pair, each growing a caption
    bubble;
  - **Ledger:** rows write in, in reading order, with a hairline wiping in above each.

  On phones the pieces unpin and play as they enter the screen.

UI transitions use `cubic-bezier(0.22, 1, 0.36, 1)` at 200–400ms. Reduced motion: no Lenis, no intro, zoom,
dissolve, drift or rail travel (paintings cut at the midpoint); the turn and the drive still follow the scrollbar.
Set-pieces unpin and show their finished state, with the browser captures resting on the top of each site.

## Rasters and provenance

Paintings in `art/` are WebP q90 from the photos in `~/Desktop/Art Folder/Art` (no upscaling); the stage samples them with Catmull-Rom. `og.jpg` is laid out in HTML over *Recurrence* and rendered in Chrome. The tab icon is a D with three stars from *Recurrence* at the top of the stem, the far edge of the bowl and the foot, the same on all three sites: plotted (an outlined D with ringed nodes) here, painted (a gold D with coral dabs) on the art site, filmed (a beige D whose stars streak) on the film site. Sources are `favicon.svg` and `marks/`.


- `art/`: Dylan's paintings, from art-portfolio.dylanduan2010.dev; `life-after-effects-ink.webp` is an
  inverted, desaturated derivative.
- `shots/`: captured from each project's live site.
- `film/reel/`: one print still per film from media-portfolio.dylanduan2010.dev (`media/*/print-*.jpg`), 480 px WebP. `film/ascend.*` is no longer used. `film/morph/`: the AI clip above.
  `film/wolf/`: *Recurrence* set in motion by Muse Video 2 (Creative Claw), first frame is the painting.
- `robot/robot.glb`: built by `robot/make-robot.py` in Blender.
