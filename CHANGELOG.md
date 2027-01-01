# Portfolio Changelog

All notable changes to this project will be documented here.

## [2026-12-31] - Open source chapter, the D comes back
### Changed
- Chapter V is now Open source instead of Everything else:
  - the smaller public projects come first;
  - then an index of every repo on the site, each with its language;
  - the two unreleased games stay at the end.
- The Discord bot moved into AI tools, beside THP and doc-mode.
- VentureLift and FutureMe moved into Learning, with links to venturelift.org and futureme.venturelift.org. FutureMe is now described from its own site, a three-day personal finance program; the old "hackathon" description was wrong.
- Elsewhere has a third door, Code, linking to GitHub.
- The tab icon is a D again, with the three stars from *Recurrence* at its corners: plotted here, painted gold and coral on the art site, streaking on the film site.
- Open source now ends with the 49 open-source projects that have merged a pull request from me, most starred first (awesome-go, GitHub Docs, tinygo, PyRIT, openlibrary and the rest). Each links to the pull request, and its title shows on hover. This replaces the index of my own repos: each project still links its source from its own chapter, and the three portfolio sites' source is one click away through the Code door.
- The curl edition lists the text-only cards too (THP, doc-mode, the Discord bot, VentureLift, FutureMe) under Smaller things, so it matches the page again.

## [2026-12-30] - Icons that tell one story, and a filmstrip door
### Changed
- New tab icons on all three sites, showing the same three stars from *Recurrence* in the same places:
  - plotted as a graph here (code);
  - painted as dabs of gold and coral on the art site;
  - filmed as long-exposure trails on the film site.
- The Film door is now a strip of film across its frame: one real still from each of the seven films, each labelled with its title. Hovering or focusing the door winds the strip on through the gate; leaving winds it back. It no longer uses the drone clip. Under reduced motion the strip stays put.
- Each door carries its site's icon. The colophon explains the three stars.

## [2026-12-30] - Sharper art, icons and covers
### Changed
- The paintings are sharper:
  - The stage samples them bicubically (Catmull-Rom) instead of bilinearly.
  - It draws at the screen's real density (2x on retina, stepping down to 1.5x only if a device can't keep up).
  - The push-in zooms are gentler (at most 1.45x).
- The paintings are re-encoded from the originals at quality 90, about half as far from the source as before.
- The cover clip is re-cut at its full 1280 px width with light denoising.
- Set-pieces finish their motion at 85% of the pin and hold. The Train AI cards hold too.

### Added
- One favicon family across the three portfolios: the same D, whose counter is a caret here, a dot of coral paint on the art site and a play mark on the film site.
- A 1200x630 link-preview cover (`og.jpg`) over *Recurrence*, with Open Graph and canonical tags.

## [2026-12-29] - Scroll set-pieces
### Added
- Each lead project now pins while its picture plays from the scroll:
  - Fixel's screenshot with painting details and two facts orbiting it at three depths;
  - Train AI's screenshot behind a prompt that types the clone command, with pale cards drifting past;
  - SparkVEX and Star Trek Lab scrolling their real pages inside a browser window, with tap rings;
  - SaintThunderBird and Leo Club rising in as a pair with caption bubbles.
- The ledger writes itself in row by row.
- Full-length captures of the two live sites: `shots/sparkvex-full.webp`, `shots/star-trek-lab-full.webp`.

### Changed
- THP, doc-mode, Wipeout-Core and Sanctum sit in two-column text rows under the pieces.
- Maîtrise and Lineage sit side by side.
- The terminal version is unchanged.

## [2026-12-27] - Dylan Duan, Coding Version
### Changed
- The card pack is gone. The page is now an edition in six chapters, each opening on one of my paintings drawn on a fixed canvas that zooms toward its focal point as you scroll. The giant chapter word and a serif line scroll over it, then torn paper slides up with the projects.
- Projects are feature blocks: a real screenshot floating on a crop of the chapter painting, the original description, an italic note and outline pills. The stack words drift in a cloud under chapter I.
- The chapter list starts inside the cover box and travels down to become the rail; it turns ink over paper and white over paintings.
- Smaller things and the two unreleased projects sit on a ledger over an inverted drawing.
- The terminal version now lists the film site next to the art site; nothing else in its run changed.
- New typefaces: Host Grotesk, Alegreya italic, Pinyon Script.

### Added
- The cover painting comes alive as you scroll: an AI clip made from *Recurrence* (Muse Video 2 via Creative Claw), cut into 40 frames in `film/wolf/` and scrubbed on the stage.
- An opening sequence: construction lines draw in around the cover box on black before the painting fades up.
- Chapter transitions in WebGL (`stage.js`): the painting turns to line-work, an orb of light opens, it burns away into stars, and the next painting draws itself in from its own lines.
- A much stronger scroll camera: each painting pushes in toward a face. Plates settle as they arrive; the word cloud has depth.
- Robots: a Blender-built VEX robot (`robot/make-robot.py`) rendered with three.js, driving a recorded run of `robot.mjs` as you scroll, with a live readout, an arm lift and a crane shot at the end.
- For people: the charcoal snowball painting turns into the colour version through an AI-generated clip (122 frames, scrubbed by scroll).
- Elsewhere: doors to the art and film portfolios; the film door plays a clip on hover.
- Smooth scrolling with Lenis.

### Removed
- The pack, binder, foil tilt and the scratch-off code card. (`cards/` and the old fonts are no longer used.)

## [2026-12-26] - Software Only, as a Card Set
### Changed
- Art removed: drawings and paintings have their own site, linked from the top and from contact.
- The page is now a 16-card set, *DD Series 2026*. It opens as a sealed foil pack; tearing the strip (drag, tap or the button) deals the four AI tools (Fixel, Train AI From Scratch, Lineage, Sanctum) into a fanned hand of holo cards.
- Everything else lives in a binder, framed by kind of work: robots (orange), learning (teal), for other people (pink), small stuff (lilac). Projects that aren't out yet are sealed promo cards with no links.
- Every card has its own coded illustration (`cards/make-art.py`), a stack line, the original description, its links and a set number.
- Cards tilt toward the pointer on a small spring and the holo foil follows it. Reduced motion opens the pack straight away with no tilt; without JavaScript the cards are already out.
- The terminal command is now on a scratch-off code card with Reveal and Copy.
- Terminal version rewritten as a robot's run log: a PID move-to-point controller (`robot.mjs`) simulated in Node drives to every project, with the field and its path in braille and a verdict against the 15 s autonomous period. The build now reads the new card markup.
- New typefaces: Anybody, Atkinson Hyperlegible Next and Martian Mono.

### Added
- Two unreleased projects: Deep Underground and Override VR Simulator.

### Removed
- Artwork, the artwork viewer, the art animations and the braille drawing of *Recurrence*.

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
