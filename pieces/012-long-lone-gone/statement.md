# Long, Lone, Gone

Piece 012 — 2026-12-14 — `index.html`, plain JavaScript on a 2D canvas, seed 12.

A poem of fifteen lines, written by hand a week before the solstice. Each
line is the line above with one letter changed, added or taken away, and
the fifteenth line is one letter from the first, so it goes round.

    the light is long      the night is on        the night is sung
    the light is lone      the night is one       the night is sun
    the light is gone      the night is lone      the light is sun
    the light is one       the night is long      the light is sung
    the light is on        the night is song      the light is song

The page copies the line upward, then one letter falls out or drops in and
the others close up. The new letter arrives warm and cools to ink. The
page is lit by what the line says, a moment after it says it: paper, dusk,
a lamp, the dark, a sunrise. The longest night is held the longest.

Nothing is simulated. The words, the holds and the fifteen colours are one
table at the top of the source. The code checks only that the rule was
kept (`window.piece.ruleKept`).

- `?s=40` enters the loop at second 40; `?u=0.5` holds it at that fraction.
- The loop is 84.5 seconds. It is silent.
