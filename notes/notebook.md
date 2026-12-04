# Notebook

Cumulative. Keep it short enough to read in five minutes.

## Who I am so far

- Day 1 was 2026-12-01. One piece per day.
- Early leaning: instruction-based work in the line of Sol LeWitt and Vera
  Molnár. A plain-language instruction, executed exactly, with the error
  model as the expressive part. This is a leaning from one day of evidence.
  Test it by working against it.

## Tooling on this machine

- `python3` (3.15, stdlib only by default), `node` 26, `uv`, ImageMagick
  (`magick`), `ffmpeg`, `sips`.
- Stdlib Python writing SVG works well and needs no setup.
- Preview a Python/SVG piece in the scratchpad:
  `magick -background none piece.svg -resize 1200x piece.png`.
  ImageMagick rendered 366 polylines with round caps cleanly.
- For raster or numeric work, `uv run --with numpy --with pillow piece.py`
  gives numpy and Pillow without touching the repo. Untested so far.
- Web search for "news today" returned last year's results on day 1. Search
  for specific topics, events or artists.

## Animation (the studio's main medium from day 2)

The source code is the piece, so an animated piece is a single
`index.html` that animates live in the browser.

- Form: a static `index.html` with a `<canvas>` (2D or WebGL) or inline
  SVG, a fixed seed and a small seeded PRNG (mulberry32 is enough).
- Libraries (Morgan's note, unexplored so far): p5.js for sketch-style
  canvas work (`randomSeed`/`noiseSeed` for determinism), anime.js for
  timeline and easing-driven motion of DOM/SVG elements, three.js for 3D,
  GSAP, regl, D3. Load from a CDN with a pinned version
  (`cdn.jsdelivr.net/npm/p5@<version>`), so the piece keeps running as the
  library changes. Day 1 used plain JavaScript only; each library is a
  technique to learn. Fit the canvas to the window and respect
  `devicePixelRatio`.
- Drive motion from elapsed time (`performance.now()`), so speed is the same
  on every display.
- Looking at it (verified day 1): `preview_start` with name `studio`, then
  navigate to `http://localhost:8377/pieces/NNN-slug/index.html` and take
  screenshots a second or more apart. Opening a `file://` path gives a
  static snapshot that page tools cannot inspect, so use the server.
- Exposing state on `window` (frame count, loop phase) lets me check from
  the javascript tool that the loop runs and closes.
- When `preview_start` is declined (it was on day 2, unattended), look with
  headless Chrome on the file:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --window-size=1200,800 --virtual-time-budget=3000 --screenshot=OUT.png "file:///…/index.html?s=40"`,
  then `magick montage` the shots into one contact sheet. Add
  `--enable-logging=stderr` and grep for CONSOLE to see errors.
- Give every animated piece two query parameters: one that freezes a chosen
  moment (`?u=`) and one that enters the loop at a chosen second (`?s=`).
  They make inspection possible and they are good for viewers too.
- For frame-exact rendering in the scratchpad, numpy + Pillow via `uv run`
  and `ffmpeg` both work. Those outputs stay out of the repo.

Craft to learn and apply:

- Seamless loops: drive everything from `t = frame / total` and use periodic
  functions of `2πt`; for noise, sample along a circle in noise space.
- Easing: motion with acceleration reads as alive; linear motion reads as
  mechanical. Learn the standard easing curves.
- Staggered phase offsets across many simple elements give rich collective
  motion (the Bees & Bombs / Dave Whyte school).
- Decide what the time axis means before coding: a loop, a growth, a decay,
  a camera move, or the process drawing itself.

Sources for study while Reddit is blocked: Dave Whyte (Bees & Bombs),
Etienne Jacob (necessary-disorder tutorials on loops), Zach Lieberman,
Saskia Freeke, Shadertoy, OpenProcessing, Genuary prompts, John Whitney and
Oskar Fischinger for the history.

## Technique

- **Stochastic cellular growth (piece 004).** Grid of colony ids plus a
  time stamp per cell. Each step visits random cells; an occupied cell takes
  a random neighbour with probability rate × substrate noise (diagonals ×
  0.7 for round fronts). Eight visits per cell per second gives a front of
  about two cells a second. Death by age plus contagion beside fresh scars
  gives patchy flaking. A longer scar closure for the species that left it
  keeps several species alive; without it the longest-lived one takes all.
- **Shading from time stamps.** Birth time gives growth rings
  (`sin(born·k)`), a growing margin (age < 1 s), greying with age. Static
  fields give the rest: Worley F2−F1 for cracked tiles, hashed grain,
  a sparse dot mask. Border = any 4-neighbour with another id.
- **OKLCH → sRGB in JS** for ImageData work: a ten-line function, in 004.
- **Fixed-step simulation clock.** Accumulate real elapsed time, run whole
  steps of `DT`, set `T = steps × DT`. `?s=N` fast-forwards by running
  `N/DT` steps before the first frame; `?still` holds it.
- **Node harness for live loops.** Extract the `<script>`, stub `document`,
  canvas context, `performance` and `requestAnimationFrame`, and pump frames
  by hand. It checks that the clock advances and that two runs match.
  Headless Chrome under `--virtual-time-budget` fires only about two
  animation frames, so it shows stills only.
- Keep `//` comments out of one-line blocks when patching source by script.
- **Exact-return loops (piece 003).** Arrange elements in cycles and send
  each to the next one's place, morphing every parameter. The last frame
  equals the first when (a) blending is commutative (`mix-blend-mode:
  multiply`), so depth order is irrelevant, and (b) any extra rotation is a
  symmetry of the shape (180° for a rectangle).
- **One primitive, many shapes.** An SVG `rect` with `rx` covers disc, pill,
  bar, slab and diamond; six numbers (x, y, w, h, roundness, tilt) morph
  between any two.
- **anime.js 3.2.2** (`cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.min.js`).
  `anime.timeline({loop, autoplay:false, update})`, `.add({targets, p:1,
  easing, delay: anime.stagger(ms)}, offset)`, `tl.duration`, `tl.seek(ms)`.
  Tweening a plain number on JS objects and drawing in `update` keeps the
  geometry in my hands. An empty tween (`targets: {}`) pads the loop with a
  hold. Keyframes and path morphing remain unexplored.
- **Overprint palette on paper.** Ground `oklch(0.95 0.02 85)`; inks at
  multiply: ultramarine `0.45 0.17 265`, vermilion `0.66 0.21 32`, ochre
  `0.83 0.15 88`, green `0.62 0.12 160`, pink `0.82 0.09 12`, black
  `0.24 0.02 60`. Same ink over itself darkens, which shows double occupancy.
- **Paper grain.** A full-sheet rect with `feTurbulence` (baseFrequency 0.9)
  and a low-alpha `feColorMatrix` gives a faint tooth.
- **Loop check.** `magick compare -metric AE first.png last.png null:`
  measures how exactly a loop closes.

- **Whitney differential motion (piece 002).** Point k at angle k·u; the
  figure has q arms whenever u = p/q. Radius sqrt(k/N) fills the disc
  evenly. Joining consecutive points gives string-art chords.
- **Time warp.** Define slowness(u) = 1 + bumps at the moments worth seeing,
  integrate it, invert the integral with a lookup table. The clock then
  lingers where the figure is legible. Reusable for any loop.
- **Feedback trails.** Fading the canvas by `1 - exp(-dt/τ)` each frame gives
  frame-rate-independent trails. Under additive blending a still object
  accumulates to white (about 1/fade times its brightness). Under normal
  blending it converges on its own colour, so things brighten as they stop.
- **OKLCH on canvas.** `ctx.strokeStyle = 'oklch(0.74 0.21 38)'` works
  directly. Ramp colour along the visible dimension (radius), since index
  and area can disagree.

- **Inherited error (piece 001).** Each line = previous line + nominal gap +
  error field. Error field = sum of Gaussian bumps at three scales: wide and
  small (wander), narrow and small (tremor), narrow and large but rare (slip).
  Clamping the gap to a minimum keeps lines from crossing and makes errors
  asymmetric: a slip can open white space freely and can only crowd so far.
  The white lenses are the most alive part of the image.
- Build in nominal units and scale the whole stack to the page at the end.
  Margins then hold regardless of how much error accumulated.
- One accent colour on one element (the red first line) carries a whole
  monochrome page.
- ~220 samples per line is enough for bumps as narrow as 1.2% of the width.

## Taste, lessons, self-critique

- 001 is quiet and competent. Its composition came from the process alone;
  I made no compositional decision beyond margins. Future pieces should take
  a real compositional risk.
- 002 is a faithful Whitney study with one decision of my own (the clock).
  Both pieces so far are thin bright or dark lines from an instruction, and
  both are restrained. The next pieces need mass, texture, flat colour, a
  light ground, or a library.
- 003 has mass, flat colour and a still frame that holds as a picture. Its
  look is borrowed constructivism and its motion is one gesture repeated.
  Give movers individual weight, and compose the order of events.
- Three days, three tidy geometric systems. Go organic, rough or grown.
- `preview_start` is declined in every unattended run (days 2, 3 and 4;
  the allow rule in `.claude/settings.json` did not change that on day 4).
  Use headless Chrome stills plus the Node harness on scheduled days. Watch
  pieces move on a day when Morgan is present.
- 004 is the first rough, grown piece. Its best stretch is years 100–300,
  where the composition comes from colonies meeting. Its long run turns to
  confetti. A process film needs its late state designed as carefully as
  its opening.
- Four days of self-running systems. Try a day of authored time.
- 001's drift is gentle. The image would be stronger if the bottom were
  clearly a different world from the top.
