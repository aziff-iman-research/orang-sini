/**
 * A postcard from an invented small town, 240x144: hills at dusk, a shophouse row, the night market
 * under its bulbs, a bus shelter and palms, inside a white border with a picture stamp. No lettering.
 */
import { house, palm } from './bus.ts';
import { Canvas, scatter } from './canvas.ts';
import type { ColourName } from './palette.ts';
import { bandedSky, haze } from './scene.ts';

export const POSTCARD_W = 240;
export const POSTCARD_H = 144;

const VIEW_W = 224;
const VIEW_H = 128;
const STREET = 92;

function sky(c: Canvas): void {
  bandedSky(c, STREET, [[0, 'blue'], [14, 'violet'], [26, 'magenta'], [36, 'rose'], [45, 'tangerine'], [55, 'yellow']]);
  haze(c, 87, 47, 20, 17, 'yellow', true);
  c.ellipse(87, 48, 12, 12, 'glow');
  for (const [x, y, w, colour] of [[10, 12, 40, 'lilac'], [22, 9, 20, 'lilac'], [104, 22, 46, 'peach'], [118, 19, 22, 'peach'], [30, 33, 30, 'rose'], [146, 40, 34, 'peach']] as const) {
    c.rect(x, y, w, 2, colour);
    c.rect(x + 3, y + 2, w - 9, 1, colour);
  }
  for (const [x, y] of [[8, 4], [60, 6], [96, 3], [130, 8], [152, 4]] as const) c.set(x, y, 'white');
  // birds going home
  for (const [x, y] of [[98, 36], [108, 32], [115, 39]] as const) c.stamp(['k...k', '.k.k.', '..k..'], { k: 'ink' }, x, y);
}

function hills(c: Canvas): void {
  for (const [cx, rx, ry] of [[24, 60, 32], [120, 52, 20], [196, 66, 38]] as const) c.ellipse(cx, 70, rx, ry, 'violet');
  for (const [cx, rx, ry] of [[66, 56, 18], [152, 50, 22], [230, 44, 18], [-6, 36, 16]] as const) c.ellipse(cx, 72, rx, ry, 'tealDark');
  c.rect(0, 68, VIEW_W, STREET - 68, 'leafDark');
  const random = scatter(5);
  for (let i = 0; i < 90; i++) c.ellipse(Math.floor(random() * VIEW_W), 68 + Math.floor(random() * 8), 3, 2, i % 3 ? 'leafDark' : 'leaf');
}

function shophouses(c: Canvas): void {
  const row: [number, number, number, ColourName, ColourName][] = [
    [3, 27, 33, 'mint', 'red'], [32, 25, 29, 'peach', 'maroon'], [59, 29, 36, 'cream', 'red'],
    [90, 25, 31, 'sky', 'maroon'], [117, 28, 34, 'rose', 'red'], [147, 24, 29, 'lilac', 'maroon'],
  ];
  for (const [x, w, h, wall, roof] of row) house(c, x, STREET - 4, w, h, wall, roof);
}

/** A market stall: striped awning, two poles, a lit counter heaped with goods. */
function stall(c: Canvas, x: number, y: number, w: number, stripe: ColourName, goods: ColourName): void {
  c.rect(x + 2, y + 8, w - 4, 11, 'amberDark');
  haze(c, x + w / 2, y + 10, w / 2 - 2, 6, 'amber');
  for (const px of [x + 1, x + w - 2]) c.rect(px, y + 6, 1, 20, 'ink');
  // the seller
  const sx = x + Math.floor(w / 2) - 3;
  c.ellipse(sx + 3, y + 12, 3, 3, 'skin4');
  c.rect(sx, y + 9, 7, 2, 'hairBlack');
  c.rect(sx, y + 15, 7, 5, 'teal');
  c.box(x, y + 18, w, 9, 'wood');
  c.rect(x + 1, y + 19, w - 2, 1, 'sand');
  for (let i = x + 2; i < x + w - 3; i += 4) c.ellipse(i + 1.5, y + 17.5, 2, 1.5, (i - x) % 8 === 2 ? goods : 'yellow');
  c.poly([[x - 2, y + 7], [x + 3, y], [x + w - 3, y], [x + w + 2, y + 7]], 'ink');
  for (let j = 1; j < 7; j++) {
    const inset = Math.round((6 - j) * 0.7);
    for (let i = x - 1 + inset; i < x + w + 1 - inset; i++) c.set(i, y + j, Math.floor((i - x + 40) / 4) % 2 ? stripe : 'white');
  }
  for (let i = x - 2; i < x + w + 2; i++) if ((i - x + 40) % 4 < 3) c.set(i, y + 7, Math.floor((i - x + 40) / 4) % 2 ? stripe : 'white');
}

/** A sagging string of bulbs between two points. */
function bulbs(c: Canvas, x0: number, x1: number, y: number, sag: number): void {
  const at = (x: number) => Math.round(y + sag * 4 * ((x - x0) / (x1 - x0)) * (1 - (x - x0) / (x1 - x0)));
  for (let x = x0; x <= x1; x++) c.set(x, at(x), 'ink');
  for (let x = x0 + 3; x < x1; x += 6) {
    haze(c, x + 1, at(x) + 2.5, 2.5, 3, 'amber');
    c.rect(x, at(x) + 1, 2, 3, 'glow');
    c.set(x, at(x) + 2, 'white');
  }
}

/** A shopper seen from behind. */
function walker(c: Canvas, x: number, base: number, shirt: ColourName, hair: ColourName): void {
  const p = new Canvas(c.w, c.h);
  p.ellipse(x + 3, base - 13, 3, 3, hair);
  p.rect(x, base - 10, 7, 6, shirt);
  p.rect(x + 1, base - 4, 2, 4, 'denimDark').rect(x + 4, base - 4, 2, 4, 'denimDark');
  p.rect(x - 1, base - 9, 1, 4, 'skin4').rect(x + 7, base - 9, 1, 4, 'skin4');
  p.rect(x + 2, base - 10, 3, 1, 'skin3');
  c.blit(p.outline());
  c.rect(x + 8, base - 5, 3, 3, 'tan');
}

function shelter(c: Canvas): void {
  c.rect(177, 74, 40, 24, 'tealDark');
  for (const x of [179, 196, 213]) c.rect(x, 73, 2, 28, 'silver');
  c.box(172, 68, 50, 6, 'red');
  c.rect(173, 69, 48, 1, 'rose');
  c.rect(181, 91, 31, 3, 'tan');
  c.rect(181, 94, 31, 1, 'ink');
  c.box(199, 77, 12, 11, 'cream');
  c.rect(201, 80, 8, 1, 'teal').rect(201, 83, 6, 1, 'grey');
  // someone waiting
  c.ellipse(188, 82, 3, 3, 'skin3');
  c.rect(185, 78, 7, 3, 'hairBlack');
  c.rect(185, 85, 7, 7, 'mustard');
  c.rect(186, 92, 5, 8, 'denim');
}

function street(c: Canvas): void {
  c.rect(0, STREET - 4, VIEW_W, 14, 'paving');
  c.rect(0, STREET + 10, VIEW_W, 2, 'silver');
  c.rect(0, STREET + 12, VIEW_W, VIEW_H - STREET - 12, 'asphaltDark');
  for (let x = 6; x < VIEW_W; x += 22) c.rect(x, 117, 11, 2, 'yellow');
  haze(c, 80, 106, 84, 9, 'tan');
}

function scenery(c: Canvas): void {
  sky(c);
  hills(c);
  palm(c, 52, 76, 42);
  palm(c, 164, 82, 48);
  shophouses(c);
  street(c);
  shelter(c);
  palm(c, 214, 100, 66);
  for (const [x, y, w, stripe, goods] of [[8, 75, 30, 'red', 'grass'], [47, 78, 32, 'blue', 'red'], [88, 75, 30, 'leaf', 'orange'], [127, 78, 32, 'magenta', 'lime']] as const) {
    stall(c, x, y, w, stripe, goods);
  }
  for (const x of [2, 83, 164]) c.rect(x, 62, 1, 42, 'ink');
  bulbs(c, 2, 83, 63, 7);
  bulbs(c, 83, 164, 63, 7);
  for (const [x, base, shirt, hair] of [[37, 111, 'cyan', 'hairBlack'], [70, 108, 'rose', 'hairBrown'], [82, 111, 'white', 'hairBlack'], [118, 112, 'violet', 'hairBlack'], [157, 107, 'orange', 'hairBrown']] as const) {
    walker(c, x, base, shirt, hair);
  }
  // planters in the near corner
  for (const [x, y, rx] of [[4, 127, 15], [24, 130, 11], [220, 128, 16]] as const) {
    c.ellipse(x, y, rx, rx * 0.6, 'leafDark');
    c.ellipse(x - 2, y - 3, rx * 0.55, rx * 0.3, 'leaf');
    for (const d of [-6, 1, 5]) c.rect(x + d, y - 4 - (d & 3), 2, 2, 'rose');
  }
}

/** A perforated stamp with a hibiscus, and the wavy lines of a postmark beside it. */
function stampMark(c: Canvas): void {
  const x = 199;
  const y = 11;
  const w = 28;
  const h = 32;
  c.rect(x + 1, y + 1, w, h, 'ink');
  c.rect(x, y, w, h, 'white');
  for (let i = x + 2; i < x + w - 1; i += 4) for (const j of [y, y + h - 1]) c.rect(i, j, 2, 1, 'slate');
  for (let j = y + 2; j < y + h - 1; j += 4) for (const i of [x, x + w - 1]) c.rect(i, j, 1, 2, 'slate');
  c.box(x + 3, y + 3, w - 6, h - 6, 'skyLight', 'teal');
  const cx = x + 14;
  const cy = y + 15;
  c.poly([[cx - 9, y + 28], [cx - 8, cy + 5], [cx - 1, cy + 8]], 'leaf');
  c.poly([[cx + 10, y + 28], [cx + 9, cy + 6], [cx + 1, cy + 8]], 'leafDark');
  c.line(cx, cy + 5, cx, y + 28, 'leafDark');
  for (let a = 0; a < 5; a++) {
    const t = (a / 5) * Math.PI * 2 - Math.PI / 2;
    c.ellipse(cx + Math.cos(t) * 5, cy + Math.sin(t) * 5, 4.5, 4.5, 'red');
  }
  c.ellipse(cx, cy, 2.5, 2.5, 'maroon');
  c.line(cx, cy, cx + 5, cy - 6, 'yellow');
  c.rect(cx + 4, cy - 7, 3, 2, 'glow');
  // postmark
  c.where((px, py) => Math.abs(Math.hypot(px - 188, py - 22) - 11) < 0.5, 'ink');
  c.where((px, py) => Math.abs(Math.hypot(px - 188, py - 22) - 7) < 0.5, 'ink');
  for (const row of [34, 38, 42]) {
    for (let i = 172; i < 206; i++) c.set(i, row + [0, 0, 1, 1][i % 4]!, 'ink');
  }
}

export function postcardPicture(): Canvas {
  const view = new Canvas(VIEW_W, VIEW_H);
  scenery(view);
  const c = new Canvas(POSTCARD_W, POSTCARD_H, 'cream');
  c.rect(0, 0, POSTCARD_W, 1, 'tan').rect(0, POSTCARD_H - 2, POSTCARD_W, 2, 'tan');
  c.rect(0, 0, 1, POSTCARD_H, 'tan').rect(POSTCARD_W - 2, 0, 2, POSTCARD_H, 'tan');
  c.rect(7, 7, VIEW_W + 2, VIEW_H + 2, 'ink');
  c.blit(view, 8, 8);
  stampMark(c);
  return c;
}
