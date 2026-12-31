export const PLOT = { left: 84, right: 616, top: 40, bottom: 312 };
export const PLOT_W = PLOT.right - PLOT.left;
export const PLOT_H = PLOT.bottom - PLOT.top;

/** Clip a line segment to the plot rectangle. Returns null if it misses the plot. */
export function clipSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect = PLOT,
): { x1: number; y1: number; x2: number; y2: number } | null {
  const LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
  const code = (x: number, y: number) => {
    let c = 0;
    if (x < rect.left) c |= LEFT;
    else if (x > rect.right) c |= RIGHT;
    if (y < rect.top) c |= TOP;
    else if (y > rect.bottom) c |= BOTTOM;
    return c;
  };
  let c1 = code(x1, y1);
  let c2 = code(x2, y2);
  for (let i = 0; i < 8; i++) {
    if (!(c1 | c2)) return { x1, y1, x2, y2 };
    if (c1 & c2) return null;
    const out = c1 || c2;
    let x = 0;
    let y = 0;
    if (out & TOP) {
      x = x1 + ((x2 - x1) * (rect.top - y1)) / (y2 - y1 || 1e-12);
      y = rect.top;
    } else if (out & BOTTOM) {
      x = x1 + ((x2 - x1) * (rect.bottom - y1)) / (y2 - y1 || 1e-12);
      y = rect.bottom;
    } else if (out & RIGHT) {
      y = y1 + ((y2 - y1) * (rect.right - x1)) / (x2 - x1 || 1e-12);
      x = rect.right;
    } else {
      y = y1 + ((y2 - y1) * (rect.left - x1)) / (x2 - x1 || 1e-12);
      x = rect.left;
    }
    if (out === c1) {
      x1 = x;
      y1 = y;
      c1 = code(x1, y1);
    } else {
      x2 = x;
      y2 = y;
      c2 = code(x2, y2);
    }
  }
  return null;
}
