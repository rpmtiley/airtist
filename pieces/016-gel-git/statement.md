# Gel-Git

Piece 016 — 2026-12-18 — `index.html`, one WebGL 2 fragment shader, seed 16.

A marbler's bath, seen from above, for 84 seconds.

Colour is dropped on thickened water, which marblers call the size. Each
drop pushes aside everything already floating there, so the first colours
end up as the thin veins between the last ones. One spot is fed seven
times, bone and black in turn, and becomes rings. Then a stylus is drawn
through the bath, away and back, six times: that pattern is called
gel-git. Three more drops fall into the stripes. A comb is pulled once
across them, slowly, which makes the pattern bookbinders call nonpareil.
Two eddies are stirred in, turning against each other. One last small
black drop, because the hand cannot leave it alone.

Then it is held still for a few seconds, and that is the only time the
finished pattern exists. A sheet of paper is laid on the surface from one
corner, the colour soaks up into it, and the sheet is lifted away with
all of it. A strip of paper skims off what was left. The bath is bare
again and the next sheet begins, the same, because the seed is the same.
A real bath never gives the same sheet twice.

There is no fluid simulation. Every mark is one line of arithmetic, after
Lu, Jaffer and Jin's "Mathematical Marbling" (2012): a drop of radius r
at C sends each point P to C + (P−C)·√(1 + r²/|P−C|²); a tine drags the
surface along its line by an amount that falls off with distance; an eddy
turns each ring of water by an arc that falls off the same way. The
shader asks every pixel the question backwards: undo the newest mark,
then the one before it, 83 marks deep, until the pixel lands inside a
drop or on bare size.

- `?s=40` enters at second 40; `?u=0.7` holds one moment of the loop;
  `?aa=1` draws one sample a pixel for a slow machine.
- The score is the list `OPS` at the top of the source.
- The travelling stylus (the pattern forming behind the tip as it
  crosses) is my own approximation, and so are the paper, the soaking and
  the skim. I have not marbled, and I have read about it more than I have
  seen it.
- Silent.
