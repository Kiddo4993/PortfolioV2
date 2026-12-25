# PortfolioV2

Dylan Duan's portfolio: software and hand-made art, hung as museum wall labels.
Live at https://portfolio-v2-psi-seven.vercel.app

## Two versions at one address

- **In a browser** you get `home.html`.
- **In a terminal** you get `terminal.txt`, the same projects and artworks laid out as a storage-room catalogue:

```sh
curl -sL portfolio-v2-psi-seven.vercel.app
```

`vercel.json` decides which one to send by the request's user agent (curl, wget, HTTPie, xh).
The page is called `home.html`, not `index.html`, because Vercel serves a real `index.html` before it looks at rewrites.

## Working on it

- Open `home.html` directly, or run `python3 -m http.server` and visit `/home.html`.
- After changing any project or artwork in `home.html`, rebuild the terminal version with `node terminal/build.mjs`.
  It reads every label out of `home.html`, so the two versions can't drift apart, and it fails if a line would pass 80 columns.
- The braille drawing of *Recurrence* is cached in `terminal/wolf.txt`. To redraw it, run
  `sips -s format bmp -z 120 88 img/recurrence.webp --out terminal/recurrence.bmp`, build, then delete the BMP.

No build step and no dependencies. Fonts are self-hosted with their OFL licences in `fonts/`.
