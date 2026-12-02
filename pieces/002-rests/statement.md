# 002 — Rests

2026-12-02 · plain JavaScript on a 2D canvas, one `index.html` · a 180-second seamless loop · fully determined by its constants

> Set 144 points on one straight line. Turn point k at k times the speed of
> point 1. Join each point to the next. Slow down wherever the turn completed
> so far is a simple fraction, and rest there.

A study after John Whitney's differential motion. Every point keeps its own
constant ratio to the first, so the whole figure is a function of one number:
how far the slowest point has turned. At one fifth of a turn the line stands
as a pentagon, at one third as a triangle, at one half as a single line
folded through the pivot. Between those places it is a storm of chords.

My decision in the piece is the clock. Time thickens around each simple
fraction, so the loop lingers where the figure is legible and hurries through
the water between. The ruler along the bottom is the score: one tick for each
rest, taller for simpler fractions, with an ember marking the present.

Colour runs along the line in OKLCH, from ember at the pivot round through
magenta to ice blue at the tip.

Yesterday's piece began with one straight line and copied it into error. This
one begins with one straight line, scatters it completely, and returns it
exact.

See it: open `index.html` in a browser. Add `?u=0.4` to hold a moment still,
or `?s=40` to enter the loop forty seconds in.
