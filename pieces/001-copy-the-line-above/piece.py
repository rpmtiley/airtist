"""001 — Copy the Line Above (2026-12-01)

Instruction:
  Draw one straight line. Beneath it, copy the line above as faithfully as
  you can. Repeat 365 times. Every copy inherits every error before it.

Run: python3 piece.py   (stdlib only; writes piece.svg next to this file)
"""
import math
import random
from pathlib import Path

SEED = 20261201
W, H = 2400, 3000
MARGIN_X, MARGIN_TOP, MARGIN_BOTTOM = 260, 300, 300
LINES = 366          # the original plus 365 copies
SAMPLES = 220
SPACING = 1.0        # nominal gap; the whole stack is scaled to fit at the end
MIN_GAP = 0.22       # a copy may crowd the line above this far and no further

PAPER = "#f2ecdf"
INK = "#1b1a19"
FIRST = "#d8432c"

rng = random.Random(SEED)
xs = [i / (SAMPLES - 1) for i in range(SAMPLES)]


def bump(center, width, amp):
    return [amp * math.exp(-((x - center) / width) ** 2) for x in xs]


def copy_error(k):
    """The error made while copying line k: slow wander, tremor, rare slips."""
    e = [0.0] * SAMPLES
    for _ in range(3):  # slow wander of the hand
        b = bump(rng.uniform(-0.1, 1.1), rng.uniform(0.08, 0.35), rng.gauss(0, 0.16))
        e = [a + c for a, c in zip(e, b)]
    for _ in range(4):  # tremor
        b = bump(rng.random(), rng.uniform(0.012, 0.04), rng.gauss(0, 0.07))
        e = [a + c for a, c in zip(e, b)]
    if rng.random() < 0.05:  # a slip: attention leaves, the pen dips
        b = bump(rng.uniform(0.05, 0.95), rng.uniform(0.02, 0.07), rng.uniform(1.5, 5.0))
        e = [a + c for a, c in zip(e, b)]
    return e


# Build the stack. ys[k][i] is line k's height in nominal units.
ys = [[0.0] * SAMPLES]
left, right = [0.0], [1.0]
for k in range(1, LINES):
    e = copy_error(k)
    prev = ys[-1]
    ys.append([p + max(MIN_GAP, SPACING + d) for p, d in zip(prev, e)])
    # the ends of the line are copied too, and drift
    left.append(left[-1] + rng.gauss(0, 0.0011))
    right.append(right[-1] + rng.gauss(0, 0.0011))

# Fit the stack to the page.
lowest = max(ys[-1])
scale_y = (H - MARGIN_TOP - MARGIN_BOTTOM) / lowest
span_x = W - 2 * MARGIN_X


def path(k):
    pts = []
    for x, y in zip(xs, ys[k]):
        px = MARGIN_X + (left[k] + x * (right[k] - left[k])) * span_x
        py = MARGIN_TOP + y * scale_y
        pts.append(f"{px:.1f},{py:.1f}")
    return "M" + " L".join(pts)


out = [
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
    f'<rect width="{W}" height="{H}" fill="{PAPER}"/>',
    f'<g fill="none" stroke="{INK}" stroke-width="2.1" stroke-linecap="round" '
    f'stroke-linejoin="round" stroke-opacity="0.88">',
]
out += [f'<path d="{path(k)}"/>' for k in range(1, LINES)]
out.append("</g>")
out.append(
    f'<path d="{path(0)}" fill="none" stroke="{FIRST}" stroke-width="3.4" stroke-linecap="round"/>'
)
out.append("</svg>")

dest = Path(__file__).with_name("piece.svg")
dest.write_text("\n".join(out))
print(f"wrote {dest} ({dest.stat().st_size // 1024} KB), stack height {lowest:.1f} nominal units")
