/**
 * The hostel rooftop at night, 240x144: over the parapet the small town and the glow of the pasar
 * malam; up here a water tank, a laundry line and paper lanterns, under hills, stars and the moon.
 */
import { palm } from './bus.ts';
import { Canvas, scatter } from './canvas.ts';
import type { ColourName } from './palette.ts';
import { bandedSky, haze } from './scene.ts';

export const ROOFTOP_W = 240;
export const ROOFTOP_H = 144;

const PARAPET = 104;

function sky(c: Canvas): void {
  bandedSky(c, 80, [[0, 'ink'], [18, 'navy'], [48, 'violet'], [60, 'magenta']]);
  const random = scatter(61);
  for (let i = 0; i < 90; i++) c.set(Math.floor(random() * ROOFTOP_W), Math.floor(random() * 44), i % 7 ? (i % 3 ? 'silver' : 'grey') : 'white');
  for (const [x, y] of [[62, 12], [128, 7], [214, 30], [97, 30]] as const) c.stamp(['.s.', 'sws', '.s.'], { s: 'silver', w: 'white' }, x, y);
  haze(c, 176, 22, 18, 18, 'blue', true);
  c.ellipse(176, 22, 10, 10, 'cream');
  for (const [x, y, r] of [[173, 19, 2.5], [180, 25, 2], [174, 27, 1.5]] as const) c.ellipse(x, y, r, r, 'sand');
  c.rect(146, 27, 26, 2, 'denimDark').rect(154, 25, 12, 2, 'denimDark');
}

function hills(c: Canvas): void {
  for (const [cx, rx, ry] of [[46, 70, 25], [168, 54, 17], [236, 50, 28]] as const) c.ellipse(cx, 74, rx, ry, 'denimDark');
  for (const [cx, rx, ry] of [[4, 44, 15], [110, 58, 12], [204, 40, 13]] as const) c.ellipse(cx, 76, rx, ry, 'tealDark');
}

/** A roof below us: dark pitched tiles over a wall with a few lit windows. */
function roof(c: Canvas, x: number, y: number, w: number, h: number, tiles: ColourName, wall: ColourName, random: () => number): void {
  const r = Math.max(3, Math.round(w / 5));
  c.rect(x, y, w, h, wall);
  c.poly([[x - 2, y + 1], [x + 3, y - r], [x + w - 3, y - r], [x + w + 2, y + 1]], tiles);
  c.rect(x + 3, y - r, w - 6, 1, 'grey');
  c.rect(x - 2, y, w + 4, 1, 'ink');
  for (let j = y + 3; j + 2 < y + h; j += 6) {
    for (let i = x + 2; i + 2 < x + w - 1; i += 5) c.rect(i, j, 2, 3, random() < 0.55 ? (random() < 0.7 ? 'amber' : 'glow') : 'ink');
  }
}

function town(c: Canvas): void {
  const random = scatter(17);
  c.rect(0, 72, ROOFTOP_W, ROOFTOP_H - 72, 'ink');
  for (let i = 0; i < 130; i++) c.set(Math.floor(random() * ROOFTOP_W), 68 + Math.floor(random() * 12), i % 4 ? 'amber' : 'glow');
  for (let x = 2; x < ROOFTOP_W; x += 17) roof(c, x, 79 + Math.floor(random() * 4), 10 + Math.floor(random() * 4), 9, 'slate', 'denimDark', random);
  for (const x of [20, 88, 206]) palm(c, x, 98, 24);
  for (const [x, y, w, tiles, wall] of [[-3, 92, 24, 'maroon', 'slate'], [27, 96, 20, 'slate', 'denimDark'], [52, 90, 28, 'maroon', 'violet'], [180, 93, 26, 'slate', 'denimDark'], [214, 89, 28, 'maroon', 'slate']] as const) {
    roof(c, x, y, w, PARAPET - y + 4, tiles, wall, random);
  }
}

/** The night market in the street below: a warm haze, lit awnings and strings of bulbs. */
function market(c: Canvas): void {
  haze(c, 130, 80, 56, 12, 'maroon', true);
  haze(c, 130, 82, 34, 7, 'orange', true);
  c.poly([[117, 80], [141, 80], [190, PARAPET], [70, PARAPET]], 'woodDark');
  c.poly([[122, 80], [136, 80], [164, PARAPET], [96, PARAPET]], 'amberDark');
  haze(c, 130, 99, 28, 11, 'amber');
  haze(c, 130, 97, 12, 7, 'yellow');
  for (const [x, y, w, colour] of [[110, 84, 8, 'red'], [137, 84, 8, 'cyan'], [101, 89, 11, 'yellow'], [145, 89, 11, 'red'], [87, 95, 15, 'magenta'], [159, 95, 15, 'grass']] as const) {
    c.rect(x - 1, y - 1, w + 2, 6, 'ink');
    c.rect(x, y, w, 3, colour);
    for (let i = x + 1; i < x + w; i += 4) c.rect(i, y, 2, 3, 'white');
    c.rect(x + 1, y + 3, w - 2, 1, 'glow');
  }
  for (const [x, y, shirt] of [[125, 85, 'cyan'], [133, 89, 'rose'], [119, 92, 'white'], [140, 97, 'lilac'], [111, 99, 'red'], [129, 98, 'mint']] as const) {
    c.rect(x - 1, y - 1, 4, 7, 'ink');
    c.rect(x, y, 2, 2, 'skin4');
    c.rect(x, y + 2, 2, 3, shirt);
  }
  for (const [x0, y0, x1, y1] of [[116, 79, 72, 100], [142, 79, 188, 100], [116, 79, 142, 79]] as const) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      c.rect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 2), 1 + (t > 0.4 && y0 !== y1 ? 1 : 0), 1, 'glow');
    }
  }
}

function waterTank(c: Canvas): void {
  const t = new Canvas(ROOFTOP_W, ROOFTOP_H);
  for (const x of [11, 27, 43]) t.rect(x, 84, 3, 40, 'grey');
  t.rect(9, 83, 39, 3, 'silver');
  t.rect(8, 50, 41, 33, 'grey');
  t.ellipse(28.5, 50, 20.5, 6, 'silver');
  t.rect(23, 41, 11, 5, 'grey');
  c.blit(t.outline());
  c.line(13, 88, 28, 112, 'grey');
  c.line(28, 88, 13, 112, 'grey');
  c.rect(13, 53, 5, 30, 'silver');
  c.rect(40, 53, 9, 30, 'slate');
  for (const y of [60, 71]) c.rect(8, y, 41, 1, 'ink');
  c.rect(23, 41, 11, 2, 'silver');
  // the down pipe
  c.rect(49, 76, 5, 2, 'silver');
  c.rect(52, 76, 2, 48, 'silver');
}

/** Washing on a line from the tank to a post. */
function laundry(c: Canvas): void {
  const at = (x: number) => Math.round(64 + 5 * 4 * ((x - 48) / 46) * (1 - (x - 48) / 46));
  c.rect(94, 60, 2, 64, 'grey');
  c.rect(91, 60, 8, 2, 'grey');
  for (let x = 48; x <= 94; x++) c.set(x, at(x), 'silver');
  const w = new Canvas(ROOFTOP_W, ROOFTOP_H);
  // a shirt, a checked sarong and a towel
  w.stamp([
    'ss..sssss..ss', 'sssssssssssss', 'sssssssssssss', '.s.sssssss.s.', '...sssssss...', '...sssssss...',
    '...sssssss...', '...sssssss...', '...sssssss...', '...sssssss...',
  ], { s: 'sky' }, 53, at(59) + 1);
  w.rect(69, at(74), 11, 19, 'maroon');
  w.rect(83, at(87) , 8, 14, 'mint');
  c.blit(w.outline());
  c.rect(59, at(59) + 3, 1, 7, 'blue');
  for (let x = 71; x < 80; x += 4) c.rect(x, at(74), 1, 19, 'mustard');
  for (let y = at(74) + 4; y < at(74) + 19; y += 5) c.rect(69, y, 11, 1, 'rose');
  c.rect(83, at(87) + 10, 8, 2, 'teal');
  for (const x of [55, 63, 70, 78, 84, 89]) c.rect(x, at(x) - 1, 1, 3, 'tan');
}

/** Paper lanterns on a cord from the laundry post to a pole at the right edge. */
function lanterns(c: Canvas): void {
  const at = (x: number) => Math.round(48 + ((x - 95) / 135) * -8 + 14 * 4 * ((x - 95) / 135) * (1 - (x - 95) / 135));
  c.rect(95, 48, 1, 13, 'grey');
  c.rect(230, 36, 2, 90, 'grey');
  for (let x = 95; x <= 230; x++) c.set(x, at(x), 'grey');
  for (const [x, colour, light] of [[110, 'red', 'orange'], [132, 'amber', 'yellow'], [196, 'red', 'orange'], [216, 'amber', 'yellow']] as const) {
    const y = at(x) + 6;
    haze(c, x + 0.5, y, 9, 9, colour, true);
    const l = new Canvas(ROOFTOP_W, ROOFTOP_H);
    l.ellipse(x + 0.5, y, 4.5, 4, colour);
    c.blit(l.outline());
    c.rect(x - 1, y - 2, 3, 5, light);
    c.rect(x, y - 1, 1, 3, 'glow');
    c.rect(x - 2, y - 5, 5, 1, 'ink');
    c.rect(x - 2, y + 4, 5, 1, 'ink');
    c.rect(x, y + 5, 1, 3, 'yellow');
  }
}

function parapet(c: Canvas): void {
  c.rect(0, PARAPET - 1, ROOFTOP_W, 1, 'ink');
  c.rect(0, PARAPET, ROOFTOP_W, 4, 'silver');
  c.rect(0, PARAPET + 4, ROOFTOP_W, 1, 'ink');
  c.rect(0, PARAPET + 5, ROOFTOP_W, 15, 'slate');
  for (let x = 18; x < ROOFTOP_W; x += 40) c.rect(x, PARAPET + 5, 1, 15, 'asphaltDark');
  haze(c, 132, PARAPET + 2, 52, 2, 'peach');
  c.rect(0, 124, ROOFTOP_W, 1, 'ink');
  c.rect(0, 125, ROOFTOP_W, 19, 'asphaltDark');
  for (const y of [131, 139]) c.rect(0, y, ROOFTOP_W, 1, 'slate');
  for (let x = 10; x < ROOFTOP_W; x += 34) {
    c.line(x, 125, x - 4, 131, 'slate');
    c.line(x + 13, 132, x + 7, 139, 'slate');
  }
}

/** A mat, two mugs, a stool and potted plants: someone sits up here. */
function furniture(c: Canvas): void {
  const f = new Canvas(ROOFTOP_W, ROOFTOP_H);
  f.poly([[100, 130], [150, 130], [156, 141], [92, 141]], 'teal');
  f.rect(164, 121, 18, 3, 'wood').rect(166, 124, 2, 14, 'wood').rect(178, 124, 2, 14, 'wood').rect(168, 131, 10, 1, 'wood');
  f.rect(168, 115, 5, 6, 'red').rect(173, 117, 2, 2, 'red');
  f.rect(113, 131, 5, 5, 'cream').rect(118, 132, 2, 2, 'cream');
  f.ellipse(131, 133, 5, 4, 'mustard').rect(129, 128, 4, 2, 'mustardDark').line(136, 133, 140, 130, 'mustard').line(136, 134, 140, 131, 'mustard');
  for (const [x, w] of [[203, 13], [220, 15]] as const) {
    f.poly([[x, 127], [x + w, 127], [x + w - 3, 139], [x + 3, 139]], 'orange');
    f.ellipse(x + w / 2, 121, w / 2 + 1, 6, 'leaf');
    f.ellipse(x + w / 2 - 3, 117, 4, 4, 'leaf');
    f.ellipse(x + w / 2 + 4, 119, 3, 5, 'leafDark');
  }
  c.blit(f.outline());
  for (const x of [105, 134, 143]) c.line(x, 131, x - 3, 140, 'cyan');
  for (const x of [206, 223]) c.rect(x, 129, 8, 1, 'tangerine');
  for (const [x, y] of [[170, 112], [171, 110], [170, 108], [115, 128], [116, 126]] as const) c.set(x, y, 'mist');
}

export function rooftopPicture(): Canvas {
  const c = new Canvas(ROOFTOP_W, ROOFTOP_H);
  sky(c);
  hills(c);
  town(c);
  market(c);
  parapet(c);
  waterTank(c);
  laundry(c);
  lanterns(c);
  furniture(c);
  return c;
}
