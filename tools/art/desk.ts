/**
 * Evening at the lodging, 240x96: a wooden desk under a lamp, a laptop still open, notes and a mug,
 * a standing fan, and night outside the window. No lettering: the screen shows only plain bars.
 */
import { Canvas, scatter } from './canvas.ts';
import { bandedSky, haze } from './scene.ts';

export const DESK_W = 240;
export const DESK_H = 96;

/** Painted wall, brighter in rings round the lamp, and a floor under the desk. */
function room(c: Canvas): void {
  c.rect(0, 0, DESK_W, DESK_H, 'tealDark');
  haze(c, 186, 46, 70, 52, 'sageDark');
  c.ellipse(186, 46, 52, 39, 'sageDark');
  haze(c, 186, 46, 40, 31, 'sage');
  c.rect(0, 85, DESK_W, 11, 'woodDark');
  c.rect(0, 85, DESK_W, 1, 'ink');
  for (const y of [89, 93]) c.rect(0, y, DESK_W, 1, 'hairBrown');
}

function nightWindow(c: Canvas): void {
  const sky = new Canvas(76, 44);
  bandedSky(sky, 44, [[0, 'ink'], [8, 'navy'], [28, 'violet']]);
  const random = scatter(41);
  for (let i = 0; i < 22; i++) sky.set(Math.floor(random() * 76), Math.floor(random() * 26), i % 5 ? 'mist' : 'glow');
  sky.ellipse(56, 11, 6, 6, 'cream').ellipse(59, 9, 5, 5, 'navy');
  // roofs and one palm across the way
  sky.poly([[0, 36], [10, 30], [22, 36], [22, 44], [0, 44]], 'ink');
  sky.poly([[20, 40], [34, 33], [50, 40], [50, 44], [20, 44]], 'ink');
  sky.rect(48, 37, 28, 7, 'ink');
  sky.line(66, 38, 68, 26, 'ink');
  for (const [dx, dy] of [[-8, 3], [-6, -3], [0, -5], [6, -3], [7, 3]] as const) {
    sky.line(68, 26, 68 + dx, 26 + dy, 'ink');
    sky.line(68, 27, 68 + dx, 27 + dy, 'ink');
  }
  for (const [x, y] of [[7, 37], [12, 37], [31, 39], [38, 39], [53, 40], [60, 40]] as const) sky.rect(x, y, 2, 2, 'amber');
  c.rect(61, 5, 82, 50, 'ink');
  c.rect(62, 6, 80, 48, 'wood');
  c.blit(sky, 64, 8);
  c.rect(101, 8, 2, 44, 'wood');
  c.rect(64, 29, 76, 1, 'wood');
  c.rect(59, 54, 86, 3, 'tan');
  c.rect(59, 57, 86, 1, 'ink');
  // curtain rod and two curtains drawn aside
  c.rect(52, 3, 100, 2, 'ink');
  for (const [x, flip] of [[53, false], [135, true]] as const) {
    const cloth = new Canvas(16, 56);
    cloth.poly([[0, 0], [15, 0], [11, 22], [7, 32], [12, 55], [0, 55]], 'mustard');
    for (const i of [3, 8]) cloth.line(i + 2, 1, i - 1, 30, 'mustardDark');
    cloth.line(3, 35, 6, 54, 'mustardDark');
    cloth.rect(0, 30, 8, 3, 'maroon');
    c.blit(cloth, x, 5, flip);
  }
}

/** A standing fan: round cage, three blades, pole and a heavy foot. */
function fan(c: Canvas): void {
  const f = new Canvas(DESK_W, DESK_H);
  f.rect(24, 52, 3, 38, 'silver');
  f.rect(26, 52, 1, 38, 'grey');
  f.ellipse(25.5, 91, 14, 3, 'silver');
  f.rect(14, 92, 24, 1, 'grey');
  f.rect(22, 64, 7, 5, 'grey');
  f.ellipse(25.5, 32, 21, 21, 'mist');
  f.ellipse(25.5, 32, 19, 19, 'slate');
  c.blit(f.outline());
  for (const [dx, dy] of [[0, -1], [0.87, 0.5], [-0.87, 0.5]] as const) {
    const px = -dy;
    const py = dx;
    c.poly([
      [25.5, 32], [25.5 + dx * 9 + px * 8, 32 + dy * 9 + py * 8], [25.5 + dx * 16 + px * 4, 32 + dy * 16 + py * 4],
      [25.5 + dx * 15 - px * 3, 32 + dy * 15 - py * 3],
    ], 'sky');
    c.line(25, 32, Math.round(25.5 + dx * 13), Math.round(32 + dy * 13), 'skyLight');
  }
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2;
    c.line(25, 32, Math.round(25 + Math.cos(t) * 20), Math.round(32 + Math.sin(t) * 20), 'silver');
  }
  c.where((x, y) => Math.abs(Math.hypot(x - 25.5, y - 32) - 12) < 0.5, 'silver');
  c.ellipse(25.5, 32, 5, 5, 'mist');
  c.ellipse(25.5, 32, 2, 2, 'teal');
  // moving air
  for (const [x, y, w] of [[49, 22, 6], [48, 33, 9], [49, 43, 5]] as const) c.rect(x, y, w, 1, 'skyLight');
}

function desk(c: Canvas): void {
  // legs and a drawer under the right-hand end
  for (const x of [56, 224]) c.box(x, 76, 7, 18, 'wood');
  c.box(176, 76, 49, 13, 'wood');
  c.rect(194, 81, 13, 2, 'amber');
  c.rect(63, 76, 113, 3, 'woodDark');
  // top seen from a little above, then its front edge
  c.poly([[54, 62], [230, 62], [236, 73], [48, 73]], 'tan');
  c.rect(54, 62, 176, 1, 'wood');
  for (const [x, y, w] of [[60, 66, 22], [96, 71, 30], [150, 65, 18], [204, 70, 22], [70, 70, 10]] as const) c.rect(x, y, w, 1, 'wood');
  haze(c, 197, 68, 30, 6, 'sand');
  c.rect(48, 73, 189, 4, 'wood');
  c.rect(48, 73, 189, 1, 'sand');
  c.rect(48, 77, 189, 1, 'ink');
}

function laptop(c: Canvas): void {
  const l = new Canvas(DESK_W, DESK_H);
  l.rect(88, 40, 44, 25, 'slate');
  l.poly([[86, 65], [134, 65], [140, 71], [80, 71]], 'silver');
  c.blit(l.outline());
  c.rect(91, 43, 38, 19, 'skyLight');
  c.rect(91, 43, 38, 3, 'blue');
  for (const x of [93, 96, 99]) c.set(x, 44, 'white');
  c.rect(91, 46, 10, 16, 'sky');
  for (let y = 48; y < 60; y += 3) c.rect(93, y, 6, 1, 'white');
  for (const [y, w] of [[48, 22], [50, 17], [52, 20]] as const) c.rect(104, y, w, 1, 'blue');
  for (const [x, h] of [[105, 3], [110, 5], [115, 4], [120, 6]] as const) c.rect(x, 61 - h, 3, h, 'teal');
  for (const y of [66, 68]) for (let x = 88 - (y - 66); x < 132 + (y - 66); x += 3) c.rect(x, y, 2, 1, 'slate');
  c.rect(104, 70, 13, 1, 'grey');
}

function notebook(c: Canvas): void {
  const n = new Canvas(DESK_W, DESK_H);
  n.poly([[147, 63], [163, 64], [163, 72], [142, 71]], 'white');
  n.poly([[163, 64], [179, 63], [184, 71], [163, 72]], 'cream');
  c.blit(n.outline());
  c.line(163, 64, 163, 71, 'silver');
  for (const [y, a, b] of [[65, 149, 160], [67, 148, 158], [69, 147, 161]] as const) c.line(a, y, b, y, 'grey');
  for (const [y, a, b] of [[65, 166, 176], [67, 166, 172]] as const) c.line(a, y, b, y, 'grey');
  // the pen lies across the right-hand page
  c.line(167, 71, 181, 66, 'red');
  c.line(167, 72, 181, 67, 'maroon');
  c.set(166, 72, 'ink');
  c.rect(180, 66, 2, 1, 'silver');
}

function mug(c: Canvas): void {
  const m = new Canvas(DESK_W, DESK_H);
  m.rect(66, 56, 11, 13, 'red');
  m.rect(77, 58, 4, 2, 'red').rect(79, 58, 2, 8, 'red').rect(77, 64, 4, 2, 'red');
  c.blit(m.outline());
  c.rect(67, 57, 9, 2, 'woodDark');
  c.rect(67, 60, 2, 8, 'rose');
  c.rect(66, 63, 11, 2, 'cream');
  for (const [x, y] of [[70, 53], [69, 52], [69, 51], [70, 50], [71, 49], [71, 48], [70, 47], [74, 52], [75, 51], [75, 50], [74, 49], [74, 48]] as const) c.set(x, y, 'mist');
}

function lamp(c: Canvas): void {
  // the cone of light falls on the notes
  for (let y = 33; y < 62; y++) {
    const t = (y - 33) / 29;
    for (let x = Math.round(180 - t * 30); x < 202 + t * 22; x++) if (x % 2 === 0 && y % 2 === 0) c.set(x, y, 'glow');
  }
  const l = new Canvas(DESK_W, DESK_H);
  l.ellipse(213, 66, 11, 3, 'amberDark');
  for (const d of [0, 1]) {
    l.line(213 + d, 65, 222 + d, 42, 'amberDark');
    l.line(222 + d, 42, 202 + d, 21, 'amberDark');
  }
  l.poly([[196, 17], [207, 21], [204, 34], [178, 34], [184, 23]], 'amber');
  l.ellipse(222.5, 42, 3, 3, 'amber');
  c.blit(l.outline());
  c.line(186, 24, 181, 32, 'yellow');
  c.rect(179, 34, 25, 2, 'glow');
  c.ellipse(191, 36, 6, 2, 'white');
}

export function deskPicture(): Canvas {
  const c = new Canvas(DESK_W, DESK_H);
  room(c);
  nightWindow(c);
  // a pinned photo and a note on the wall
  c.box(156, 12, 15, 17, 'white');
  c.rect(158, 14, 11, 10, 'sky');
  c.poly([[158, 24], [163, 18], [169, 24]], 'leaf');
  c.set(163, 12, 'red');
  c.box(161, 34, 11, 11, 'glow', 'mustardDark');
  for (const y of [37, 39, 41]) c.rect(163, y, y === 41 ? 4 : 7, 1, 'mustardDark');
  fan(c);
  desk(c);
  laptop(c);
  mug(c);
  lamp(c);
  notebook(c);
  return c;
}
