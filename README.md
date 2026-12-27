# PortfolioV2

Dylan Duan's software portfolio. Art and film have their own sites:
https://art-portfolio.dylanduan2010.dev and https://media-portfolio.dylanduan2010.dev
Live at https://portfolio-v2-psi-seven.vercel.app

## The idea

The page is the *Coding Version*: six chapters (AI tools, Robots, Learning, For people,
Everything else, Elsewhere). Each one opens on one of my paintings, full-bleed, with the chapter
word huge across it. Keep scrolling and torn paper slides up over the painting with the projects on
it. In Robots, a 3D model of a VEX robot drives a recorded run of the same controller as the
terminal version. In For people, the charcoal snowball fight turns into the colour painting, using
an AI-generated in-between clip scrubbed by scroll. The last chapter links the art and film sites.

With reduced motion there is no smooth scroll, zoom or drift. Without JavaScript each chapter shows
its painting as a plain background.

## Two versions at one address

- **In a browser** you get `home.html`.
- **In a terminal** you get `terminal.txt`: the robot's run log of driving to every project, with
  the field and its real path drawn in braille, and a verdict against the 15 s autonomous period.

```sh
curl -sL portfolio-v2-psi-seven.vercel.app
```

`vercel.json` decides which one to send by the request's user agent (curl, wget, HTTPie, xh).
The page is called `home.html`, not `index.html`, because Vercel serves a real `index.html` before it looks at rewrites.

## Working on it

- Run `python3 -m http.server` and visit `/home.html`. Opening the file directly won't run `script.js`,
  because browsers don't load module scripts from `file://`.
- The robot is built by `robot/make-robot.py` (headless Blender 5.3:
  `Blender -b -P robot/make-robot.py`), which writes `robot/robot.glb` and `robot/preview.png`.
- After changing any project in `home.html`, rebuild the terminal version with `node terminal/build.mjs`.
  It reads each `article.project` and `ul.minor` and drives the
  robot in `robot.mjs` to each project's `data-wp="x,y"` spot on a VEX field, in inches from the
  top-left. It fails if a line would pass 80 columns.

No build step. Lenis and three.js are vendored in `vendor/` with their MIT licences. Fonts (Host
Grotesk, Alegreya, Pinyon Script) are self-hosted with their OFL licences in `fonts/`.
