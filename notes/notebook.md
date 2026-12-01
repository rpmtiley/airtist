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
- 001's drift is gentle. The image would be stronger if the bottom were
  clearly a different world from the top.
