# Portfolio Changelog

All notable changes to this project will be documented here.

## [2026-12-25] - Motion, Favicon and a Terminal Version
### Added
- A second version of the site that only exists in a terminal: `curl -sL portfolio-v2-psi-seven.vercel.app` gets a storage-room catalogue (accession numbers, a staircase of projects, *Recurrence* in braille, 256 colours) instead of the page. `terminal/build.mjs` writes it from home.html's own labels; `vercel.json` sends it to curl, wget, HTTPie and xh.
- A "Terminal version" tab pinned to the right edge of the page, with a popover that grows out of it and a Copy button.
- One signature moment on load: the headline rises out of masks phrase by phrase while *Recurrence* is unveiled from the top.
- The other artworks and the SparkVEX screenshot are unveiled once as they come onto the wall; the art intro inks in word by word as you scroll (where the browser supports scroll timelines).
- The artwork viewer now flies the picture from the wall into the viewer and back (View Transitions), with the old fade as the fallback.
- A hairline under the nav follows the section you're reading; link underlines wipe in from the left.

### Changed
- New favicon: a D drawn like *Recurrence*, white lines joining stars on black paper, with the big star in pen blue. Full set: SVG, ICO (16/32/48), Apple touch icon, 192/512 icons and a web manifest.
- index.html is now home.html, so Vercel can choose between the page and the terminal version at `/`. /index.html redirects to /.
- All motion uses measured studio curves and durations; nothing moves under reduced motion.

## [2026-11-23] - Wall Labels Redesign
### Changed
- Rebuilt the page around museum wall labels: every painting and every program gets a label (italic title, year, medium, what it is or what it won).
- Hero is now the real *Recurrence Between Two Best Friends* (Louvre gold medal) instead of a starfield, with one plain first-person sentence.
- Art section shows photos of the originals instead of glyph placeholders, and adds the 2026 pieces (A Door to Friendship, Friendship in Colour, The Legacy of al-Khwarizmi).
- Software section now lists current projects (Star Trek Lab, Train AI From Scratch, Fixel, Wipeout-Core, Maîtrise); Lineage and Sanctum descriptions corrected to match their repos; SaintThunderBird source link removed (repo is private).
- Type: Cooper Hewitt (the Smithsonian design museum's typeface) with Newsreader italic for titles, both self-hosted with their OFL licences in fonts/.
- Light theme is a gallery wall; dark theme is black paper.
- New favicon: three stars joined by constellation lines, from Recurrence.

### Removed
- Starfield canvas, Lenis smooth scroll, custom cursor, parallax, load-in animations, numbered nav, section eyebrows, arrow-on-every-link, glow cards and GitHub star counters.

### Added
- Click any artwork to see it larger (native <dialog>, Escape to close; fade skipped under reduced motion).

## [2026-04-06 05:11:00] - Tone Rewrite
### Changed
- Completely rewrote website copy across all sections (About, Projects, Art, Contact) to sound more casual, human, and rugged.
- Removed AI-sounding corporate phrases to better match the raw, pixelated aesthetic.

## [2026-04-01 13:05:00] - Retro Pixelated Theme Update
### Added
- "Pixelated" aesthetic across the entire application using the `VT323` font.
- Hard-edged, retro box shadows and borders, removing the "AI-generated" glassmorphism/soft glows.
- CRT scanline overlay effect using pure CSS to simulate an old monitor display.
- RGB Glitch animations on header hover.
- Blocky, pixel-perfect stars and shooting stars in the canvas animation.
- A blocky, brutalist restyling of the camera dial navigation menu.

### Changed
- Replaced Google Fonts 'Inter' and 'JetBrains Mono' with 'VT323'.
- Converted soft shadow styles to solid 8-bit style offset shadows (`8px 8px 0px`).
- Canvas stars are now rendered as sharp rectangles (`fillRect`) instead of soft gradients/arcs.
- Replaced smooth shooting star gradients with trailing solid rectangles.
