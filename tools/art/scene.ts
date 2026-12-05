/** Pieces shared by the full-frame pictures: banded skies and checkered pools of light. */
import { inEllipse, type Canvas } from './canvas.ts';
import type { ColourName } from './palette.ts';

/** Horizontal bands of sky from the top down to `bottom`, each blended into the next with checker rows. */
export function bandedSky(c: Canvas, bottom: number, bands: readonly (readonly [number, ColourName])[]): void {
  bands.forEach(([y, colour], i) => {
    c.rect(0, y, c.w, bottom - y, colour);
    if (i === 0) return;
    const above = bands[i - 1]![1];
    for (let x = 0; x < c.w; x++) {
      if (x % 4 === 0) c.set(x, y - 2, colour);
      if (x % 2 === 1) c.set(x, y - 1, colour);
      if (x % 4 === 2) c.set(x, y + 1, above);
    }
  });
}

/** An elliptical glow painted on every other pixel, so what is underneath shows through. */
export function haze(c: Canvas, cx: number, cy: number, rx: number, ry: number, colour: ColourName, sparse = false): void {
  const inside = inEllipse(cx, cy, rx, ry);
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const on = sparse ? x % 2 === 0 && y % 2 === 0 : (x + y) % 2 === 0;
      if (on && inside(x + 0.5, y + 0.5)) c.set(x, y, colour);
    }
  }
}
