/**
 * The ride in, 240x96: through a bus window, a road leaving the city for a small town at evening.
 * No lettering and no real place: towers recede on the left, shophouse rows light up on the right.
 */
import { Canvas, scatter } from './canvas.ts';
import type { ColourName } from './palette.ts';

export const BUS_W = 240;
export const BUS_H = 96;

const HORIZON = 54;

/** Horizontal bands of evening sky, each blended into the next with a checker row or two. */
function sky(c: Canvas): void {
  const bands: [number, ColourName][] = [[0, 'navy'], [12, 'violet'], [24, 'magenta'], [32, 'rose'], [39, 'tangerine'], [47, 'yellow']];
  bands.forEach(([y, colour], i) => {
    c.rect(0, y, BUS_W, HORIZON - y, colour);
    if (i === 0) return;
    for (let j = 0; j < 3; j++) {
      for (let x = j % 2; x < BUS_W; x += j === 1 ? 2 : 4) c.set(x, y - 2 + j + (j === 2 ? 1 : 0), j === 2 ? bands[i - 1]![1] : colour);
    }
  });
  c.ellipse(150, 49, 8, 8, 'glow');
  // long thin clouds
  for (const [x, y, w, colour] of [[18, 16, 44, 'lilac'], [30, 14, 22, 'lilac'], [112, 27, 52, 'peach'], [126, 25, 24, 'peach'], [184, 11, 36, 'violet'], [64, 37, 30, 'peach']] as const) {
    c.rect(x, y, w, 2, colour);
    c.rect(x + 4, y + 2, w - 10, 1, colour);
  }
  for (const [x, y] of [[14, 5], [52, 3], [96, 7], [140, 4], [206, 6], [226, 15]] as const) c.set(x, y, 'white');
}

/** The city left behind: a far cluster of plain blocks, smaller the further they are along. */
function city(c: Canvas): void {
  const random = scatter(7);
  for (const [x, w, h] of [[12, 9, 30], [22, 7, 22], [30, 10, 36], [42, 8, 18], [51, 6, 25], [58, 9, 13], [69, 6, 17], [76, 8, 9]] as const) {
    c.rect(x, HORIZON - h, w, h, 'violet');
    c.rect(x + w - 2, HORIZON - h, 2, h, 'slate');
    for (let j = HORIZON - h + 2; j < HORIZON - 3; j += 3) {
      for (let i = x + 1; i < x + w - 2; i += 2) if (random() < 0.3) c.set(i, j, 'glow');
    }
  }
}

function hills(c: Canvas): void {
  for (const [cx, rx, ry] of [[96, 34, 10], [132, 26, 7], [188, 46, 15], [240, 40, 20], [0, 22, 9]] as const) {
    c.where((x, y) => y < HORIZON && ((x - cx) / rx) ** 2 + ((y - HORIZON) / ry) ** 2 <= 1, 'tealDark');
  }
}

function ground(c: Canvas): void {
  c.rect(0, HORIZON, BUS_W, BUS_H - HORIZON, 'leafDark');
  const random = scatter(23);
  for (let i = 0; i < 260; i++) {
    const y = HORIZON + 2 + Math.floor(random() * 32);
    c.rect(Math.floor(random() * BUS_W), y, y > 70 ? 2 : 1, 1, random() < 0.8 ? 'leaf' : 'sageDark');
  }
  // the road runs from the foreground to the town
  c.poly([[124, HORIZON], [131, HORIZON], [172, 96], [38, 96]], 'asphaltDark');
  c.line(124, HORIZON, 40, 95, 'silver');
  c.line(130, HORIZON, 169, 95, 'silver');
  for (const [y, h, w] of [[56, 1, 1], [59, 2, 1], [64, 3, 1], [70, 4, 2], [78, 6, 2], [88, 8, 3]] as const) {
    const x = 127 - ((y + h / 2 - HORIZON) * 22) / 42;
    c.rect(Math.round(x - w / 2), y, w, h, 'yellow');
  }
}

/** One shophouse: pitched roof, a lit upper floor and a warm open front. */
export function house(c: Canvas, x: number, base: number, w: number, h: number, wall: ColourName, roof: ColourName): void {
  const top = base - h;
  const r = Math.max(3, Math.round(h / 4));
  c.rect(x, top, w, h, wall);
  c.poly([[x - 1, top + 1], [x + 2, top - r], [x + w - 2, top - r], [x + w + 1, top + 1]], roof);
  c.rect(x - 1, top, w + 2, 1, 'ink');
  const floor = base - Math.round(h * 0.42);
  for (let i = x + 2; i + 3 <= x + w - 1; i += 5) c.box(i, top + 3, 4, Math.max(3, floor - top - 5), 'glow', 'woodDark');
  c.rect(x - 1, floor - 1, w + 2, 2, roof);
  c.rect(x + 2, floor + 1, w - 4, base - floor - 1, 'amber');
  c.rect(x + 3, floor + 2, w - 6, 1, 'glow');
  for (let i = x + 5; i < x + w - 3; i += 6) c.rect(i, floor + 3, 1, base - floor - 3, 'woodDark');
  c.rect(x, base, w, 1, 'ink');
}

function town(c: Canvas): void {
  house(c, 137, 58, 9, 8, 'peach', 'maroon');
  house(c, 147, 60, 12, 11, 'mint', 'red');
  house(c, 161, 63, 16, 15, 'cream', 'maroon');
  house(c, 179, 67, 20, 20, 'sky', 'red');
  house(c, 201, 73, 26, 27, 'peach', 'maroon');
  house(c, 96, 58, 10, 8, 'cream', 'red');
}

/** A palm in silhouette: a leaning trunk and drooping, tapered fronds. */
export function palm(c: Canvas, x: number, base: number, h: number): void {
  const top = base - h;
  c.poly([[x - 1, base], [x + 2, base], [x + 4, top], [x + 2, top]], 'ink');
  const r = h / 2.6;
  for (const [dx, dy] of [[-1, 0.35], [-0.85, -0.35], [-0.25, -0.75], [0.5, -0.65], [1, -0.1], [0.8, 0.55]] as const) {
    const cx = x + 3;
    const mx = cx + dx * r * 0.55;
    const my = top + dy * r * 0.55 - r * 0.25;
    c.poly([[cx, top - 1], [mx, my - 1], [cx + dx * r, top + dy * r], [mx, my + r * 0.28], [cx, top + 2]], 'ink');
  }
  c.ellipse(x + 3, top, 2, 2, 'ink');
}

function lamp(c: Canvas, x: number, base: number, h: number, arm: number): void {
  c.line(x, base, x, base - h, 'ink');
  c.line(x, base - h, x + arm, base - h, 'ink');
  c.rect(x + arm - 1, base - h + 1, 3, 2, 'glow');
}

function roadside(c: Canvas): void {
  palm(c, 86, 62, 22);
  palm(c, 24, 76, 36);
  for (const [x, base, h, arm] of [[118, 58, 9, 3], [105, 65, 17, 5], [78, 80, 32, 8]] as const) lamp(c, x, base, h, arm);
  for (const [x, y, rx] of [[6, 75, 11], [34, 71, 8], [186, 77, 9], [232, 82, 12]] as const) {
    c.ellipse(x, y, rx, rx / 2, 'leafDark');
    c.ellipse(x - 2, y - 1, rx / 2, rx / 4, 'leaf');
  }
}

/** The inside of the bus: window surround, a sliding-pane bar, the sill and the seat in front. */
function window(c: Canvas): void {
  const inside = (x: number, y: number) => {
    const dx = Math.max(14 - x, 0, x - 226);
    const dy = Math.max(15 - y, 0, y - 70);
    return dx * dx + dy * dy <= 81;
  };
  c.where((x, y) => !inside(x, y), 'slate');
  const rim: [number, number][] = [];
  for (let y = 0; y < BUS_H; y++) {
    for (let x = 0; x < BUS_W; x++) {
      if (inside(x + 0.5, y + 0.5)) continue;
      if ([-2, -1, 1, 2].some((d) => inside(x + 0.5 + d, y + 0.5) || inside(x + 0.5, y + 0.5 + d))) rim.push([x, y]);
    }
  }
  for (const [x, y] of rim) c.set(x, y, 'ink');
  // a short glint in the top corner of the wide pane
  c.line(84, 11, 77, 18, 'lilac');
  c.line(89, 11, 85, 15, 'lilac');
  // pillar between the two panes
  c.rect(66, 6, 5, 76, 'slate');
  c.rect(66, 6, 1, 76, 'ink');
  c.rect(70, 6, 1, 76, 'ink');
  c.rect(67, 6, 1, 76, 'grey');
  // curtain tied back at the left
  c.poly([[0, 0], [24, 0], [16, 30], [9, 48], [15, 82], [0, 82]], 'tealDark');
  for (const x of [4, 9]) c.line(x + 7, 2, x, 46, 'teal');
  c.line(4, 52, 8, 80, 'teal');
  c.rect(0, 46, 11, 3, 'amber');
  // ceiling strip and sill
  c.rect(0, 0, BUS_W, 3, 'ink');
  c.rect(0, 80, BUS_W, 2, 'ink');
  c.rect(0, 82, BUS_W, 3, 'silver');
  c.rect(0, 85, BUS_W, 11, 'slate');
  c.rect(0, 85, BUS_W, 1, 'grey');
  // the top of the seat in front
  const seat = new Canvas(BUS_W, BUS_H);
  seat.ellipse(205, 76, 19, 11, 'navy').rect(186, 76, 38, 20, 'navy');
  seat.rect(190, 80, 30, 16, 'blue');
  for (let x = 194; x < 218; x += 8) for (let y = 84; y < 96; y += 6) seat.rect(x, y, 2, 2, 'tangerine');
  seat.rect(196, 67, 18, 3, 'silver');
  c.blit(seat.outline());
}

export function busPicture(): Canvas {
  const c = new Canvas(BUS_W, BUS_H);
  sky(c);
  city(c);
  hills(c);
  ground(c);
  // behind the shophouses
  palm(c, 170, 62, 30);
  palm(c, 212, 70, 42);
  town(c);
  roadside(c);
  window(c);
  return c;
}
