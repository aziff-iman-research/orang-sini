import { PNG } from 'pngjs';
import { C, type ColourName } from './palette.ts';

/** A pixel is a palette name, or null for transparent. Nothing else can be drawn. */
export type Pixel = ColourName | null;
export type Legend = Record<string, ColourName>;

export class Canvas {
  readonly px: Pixel[];

  constructor(readonly w: number, readonly h: number, fill: Pixel = null) {
    this.px = new Array<Pixel>(w * h).fill(fill);
  }

  get(x: number, y: number): Pixel {
    x = Math.floor(x);
    y = Math.floor(y);
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x]!;
  }

  /** Coordinates are floored to whole pixels; drawing outside the canvas is silently clipped. */
  set(x: number, y: number, c: Pixel): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.px[y * this.w + x] = c;
  }

  rect(x: number, y: number, w: number, h: number, c: Pixel): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
    return this;
  }

  /** A filled rectangle with a one-pixel edge in another colour. */
  box(x: number, y: number, w: number, h: number, fill: Pixel, edge: Pixel = 'ink'): this {
    this.rect(x, y, w, h, edge);
    return this.rect(x + 1, y + 1, w - 2, h - 2, fill);
  }

  /** Paints every pixel the test accepts; the test sees pixel centres. */
  where(test: (x: number, y: number) => boolean, c: Pixel): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (test(x + 0.5, y + 0.5)) this.set(x, y, c);
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: Pixel): this {
    return this.where(inEllipse(cx, cy, rx, ry), c);
  }

  poly(points: [number, number][], c: Pixel): this {
    return this.where((x, y) => {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i]!;
        const [xj, yj] = points[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Pixel): this {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), c);
    }
    return this;
  }

  /** Draws rows of characters; '.' and ' ' leave the canvas as it was. */
  stamp(rows: readonly string[], legend: Legend, x = 0, y = 0): this {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch === '.' || ch === ' ') return;
        const c = legend[ch];
        if (!c) throw new Error(`no colour for '${ch}' in "${row}"`);
        this.set(x + i, y + j, c);
      });
    });
    return this;
  }

  blit(src: Canvas, x = 0, y = 0, flip = false): this {
    for (let j = 0; j < src.h; j++) {
      for (let i = 0; i < src.w; i++) {
        const c = src.get(flip ? src.w - 1 - i : i, j);
        if (c) this.set(x + i, y + j, c);
      }
    }
    return this;
  }

  crop(x: number, y: number, w: number, h: number): Canvas {
    const out = new Canvas(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.set(i, j, this.get(x + i, y + j));
    return out;
  }

  /** Puts a one-pixel edge on every transparent pixel that touches paint. */
  outline(c: ColourName = 'ink'): this {
    const edge: [number, number][] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, c);
    return this;
  }

  toPNG(): Buffer {
    const png = new PNG({ width: this.w, height: this.h });
    png.data.fill(0);
    this.px.forEach((c, i) => {
      if (!c) return;
      const hex = C[c];
      png.data[i * 4] = parseInt(hex.slice(1, 3), 16);
      png.data[i * 4 + 1] = parseInt(hex.slice(3, 5), 16);
      png.data[i * 4 + 2] = parseInt(hex.slice(5, 7), 16);
      png.data[i * 4 + 3] = 255;
    });
    return PNG.sync.write(png);
  }
}

export const inEllipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** Repeatable scatter for speckles and leaves: the same seed always gives the same art. */
export function scatter(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
