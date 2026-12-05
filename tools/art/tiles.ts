/**
 * The slice's tiles: ground and road, trees, night market, bus station, campus and painted shopfronts.
 * Ground tiles are opaque; everything else is drawn on transparency and laid over ground.
 * Light comes from the upper left.
 */
import { Canvas, inEllipse, scatter } from './canvas.ts';
import type { ColourName } from './palette.ts';

export const TILE = 16;
export const TILE_COLUMNS = 16;

export interface NamedTile {
  name: string;
  art: Canvas;
}

const tiles: NamedTile[] = [];

function add(name: string, draw: (c: Canvas) => void, fill: ColourName | null = null): void {
  const art = new Canvas(TILE, TILE, fill);
  draw(art);
  tiles.push({ name, art });
}

/** One picture several tiles big, cut into tiles; names run left to right, top to bottom. */
function addBig(names: string[][], draw: (c: Canvas) => void): void {
  const big = new Canvas(names[0]!.length * TILE, names.length * TILE);
  draw(big);
  names.forEach((row, j) => row.forEach((name, i) => tiles.push({ name, art: big.crop(i * TILE, j * TILE, TILE, TILE) })));
}

function speckle(c: Canvas, seed: number, colour: ColourName, count: number): void {
  const r = scatter(seed);
  for (let i = 0; i < count; i++) c.set(Math.floor(r() * c.w), Math.floor(r() * c.h), colour);
}

// ---------------------------------------------------------------- ground

function grass(c: Canvas, seed: number): void {
  c.rect(0, 0, 16, 16, 'grass');
  const r = scatter(seed);
  for (let i = 0; i < 6; i++) {
    const x = 1 + Math.floor(r() * 13);
    const y = 1 + Math.floor(r() * 13);
    const col: ColourName = i % 2 ? 'grassLight' : 'leaf';
    c.set(x, y, col);
    c.set(x + 1, y + 1, col);
    c.set(x + 2, y, col);
  }
}

add('grass', (c) => grass(c, 11));

add('grass_tuft', (c) => {
  grass(c, 23);
  for (const [x, y] of [[2, 5], [9, 10]] as const) {
    c.stamp(['..L...', 'L.Ld.L', 'dLdLLd', '.dddd.'], { L: 'grassLight', d: 'leaf' }, x, y);
  }
});

add('grass_flowers', (c) => {
  grass(c, 37);
  const flower = (x: number, y: number, petal: ColourName) =>
    c.stamp(['.p.', 'pyp', '.p.'], { p: petal, y: 'yellow' }, x, y);
  flower(2, 2, 'white');
  flower(10, 5, 'rose');
  flower(4, 10, 'rose');
  flower(11, 12, 'white');
});

function pavers(c: Canvas, base: ColourName, joint: ColourName, shine: ColourName): void {
  c.rect(0, 0, 16, 16, base);
  for (const y of [7, 15]) c.rect(0, y, 16, 1, joint);
  c.rect(7, 0, 1, 7, joint);
  c.rect(15, 0, 1, 7, joint);
  c.rect(3, 8, 1, 7, joint);
  c.rect(11, 8, 1, 7, joint);
  for (const [x, y] of [[0, 0], [8, 0], [4, 8], [12, 8]] as const) c.rect(x, y, 3, 1, shine);
}

add('pavement', (c) => pavers(c, 'paving', 'sand', 'cream'));
add('pavement_brick', (c) => pavers(c, 'peach', 'tan', 'cream'));

add('dirt', (c) => {
  c.rect(0, 0, 16, 16, 'sand');
  speckle(c, 5, 'tan', 16);
  speckle(c, 9, 'paving', 10);
});

function road(c: Canvas, seed: number): void {
  c.rect(0, 0, 16, 16, 'asphalt');
  speckle(c, seed, 'asphaltDark', 14);
  speckle(c, seed + 1, 'grey', 7);
}

add('road', (c) => road(c, 41));
add('road_line_h', (c) => {
  road(c, 43);
  c.rect(1, 7, 9, 2, 'white');
});
add('road_line_v', (c) => {
  road(c, 47);
  c.rect(7, 1, 2, 9, 'white');
});
add('road_edge_n', (c) => {
  road(c, 49);
  c.rect(0, 2, 16, 1, 'yellow');
  c.rect(0, 4, 16, 1, 'yellow');
});
add('road_edge_s', (c) => {
  road(c, 51);
  c.rect(0, 11, 16, 1, 'yellow');
  c.rect(0, 13, 16, 1, 'yellow');
});
/** Zebra crossing over a road that runs left to right. */
add('crossing', (c) => {
  road(c, 53);
  for (const y of [1, 9]) {
    c.rect(0, y, 16, 4, 'white');
    c.rect(0, y + 3, 16, 1, 'silver');
  }
});

/** Black-and-white painted kerb along one edge of a pavement tile. */
function kerb(c: Canvas, side: 'n' | 's' | 'e' | 'w'): void {
  pavers(c, 'paving', 'sand', 'cream');
  for (let i = 0; i < 16; i++) {
    const stripe: ColourName = i % 8 < 4 ? 'white' : 'slate';
    const lip: ColourName = i % 8 < 4 ? 'silver' : 'ink';
    const put = (depth: number, col: ColourName) => {
      if (side === 'n') c.set(i, depth, col);
      if (side === 's') c.set(i, 15 - depth, col);
      if (side === 'w') c.set(depth, i, col);
      if (side === 'e') c.set(15 - depth, i, col);
    };
    put(0, lip);
    put(1, stripe);
    put(2, stripe);
    put(3, 'grey');
  }
}
for (const side of ['n', 's', 'e', 'w'] as const) add(`kerb_${side}`, (c) => kerb(c, side));

/** Monsoon drain with a steel grating, running left to right through pavement. */
add('drain', (c) => {
  pavers(c, 'paving', 'sand', 'cream');
  c.rect(0, 4, 16, 8, 'grey');
  c.rect(0, 5, 16, 6, 'ink');
  for (let x = 1; x < 16; x += 3) c.rect(x, 5, 1, 6, 'silver');
  c.rect(0, 4, 16, 1, 'mist');
});

function marketGround(c: Canvas, seed: number): void {
  c.rect(0, 0, 16, 16, 'grey');
  speckle(c, seed, 'asphalt', 22);
  speckle(c, seed + 3, 'silver', 6);
}
add('market_ground', (c) => marketGround(c, 61));
add('market_ground_line', (c) => {
  marketGround(c, 67);
  c.rect(0, 0, 2, 16, 'mist');
});
add('market_ground_litter', (c) => {
  marketGround(c, 71);
  c.stamp(['ww.', '.ws'], { w: 'cream', s: 'silver' }, 3, 4);
  c.stamp(['gg', '.g'], { g: 'leaf' }, 11, 10);
  c.stamp(['t.', 'tt'], { t: 'tangerine' }, 7, 12);
});

/** Car park under the bulbs: a warm scatter that repeats seamlessly. */
add('market_ground_lit', (c) => {
  marketGround(c, 77);
  for (let y = 1; y < 16; y += 4) {
    for (let x = y % 8 === 1 ? 1 : 3; x < 16; x += 4) c.set(x, y, 'sand');
  }
});

add('bus_bay', (c) => {
  road(c, 73);
  for (let i = -16; i < 16; i += 8) c.line(i, 15, i + 15, 0, 'mustard');
});
add('bay_kerb', (c) => {
  road(c, 79);
  for (let x = 0; x < 16; x++) c.rect(x, 0, 1, 4, x % 8 < 4 ? 'yellow' : 'ink');
  c.rect(0, 4, 16, 1, 'asphaltDark');
});

add('corridor_floor', (c) => {
  c.rect(0, 0, 16, 16, 'mist');
  for (let y = 0; y < 16; y += 8) {
    for (let x = 0; x < 16; x += 8) {
      c.rect(x, y, 8, 8, (x + y) % 16 === 0 ? 'mist' : 'silver');
      c.rect(x, y, 8, 1, 'white');
      c.rect(x, y, 1, 8, 'white');
    }
  }
});

add('steps', (c) => {
  for (let y = 0; y < 16; y += 4) {
    c.rect(0, y, 16, 1, 'white');
    c.rect(0, y + 1, 16, 2, 'mist');
    c.rect(0, y + 3, 16, 1, 'grey');
  }
}, 'mist');

// ---------------------------------------------------------------- trees and plants

function foliage(c: Canvas, blobs: [number, number, number][], seed: number): void {
  for (const [x, y, r] of blobs) c.ellipse(x, y, r, r * 0.85, 'leaf');
  const r = scatter(seed);
  for (const [x, y, rad] of blobs) {
    c.where((px, py) => inEllipse(x - rad * 0.25, y - rad * 0.3, rad * 0.65, rad * 0.5)(px, py), 'grass');
    for (let i = 0; i < rad * 2; i++) {
      const px = Math.round(x - rad * 0.7 + r() * rad);
      const py = Math.round(y - rad * 0.7 + r() * rad * 0.8);
      if (c.get(px, py)) {
        c.set(px, py, 'grassLight');
        c.set(px + 1, py, 'grassLight');
      }
      const dx = Math.round(x - rad * 0.4 + r() * rad);
      const dy = Math.round(y + r() * rad * 0.6);
      if (c.get(dx, dy) === 'leaf') {
        c.set(dx, dy, 'leafDark');
        c.set(dx - 1, dy, 'leafDark');
      }
    }
  }
}

/** Spreading shade tree, two tiles square. */
addBig([['tree_nw', 'tree_ne'], ['tree_sw', 'tree_se']], (c) => {
  const trunk = new Canvas(32, 32);
  trunk.poly([[13, 18], [19, 18], [19, 27], [23, 31], [9, 31], [13, 27]], 'wood');
  trunk.rect(13, 20, 2, 9, 'woodDark');
  trunk.rect(17, 21, 1, 7, 'tan');
  trunk.outline();
  const crown = new Canvas(32, 32);
  foliage(crown, [[16, 8, 8], [8, 13, 7], [24, 13, 7], [12, 18, 6], [21, 18, 6], [16, 13, 8]], 101);
  crown.outline();
  c.blit(trunk).blit(crown);
});

/** Coconut palm, two tiles wide and three tall. */
addBig([['palm_nw', 'palm_ne'], ['palm_mw', 'palm_me'], ['palm_sw', 'palm_se']], (c) => {
  const trunk = new Canvas(32, 48);
  for (let y = 14; y < 46; y++) {
    const x = Math.round(14 + Math.sin(((y - 14) / 32) * Math.PI) * 3);
    trunk.rect(x, y, 4, 1, y % 4 === 0 ? 'woodDark' : 'tan');
    if (y % 4 !== 0) trunk.set(x + 3, y, 'wood');
  }
  trunk.rect(12, 45, 8, 2, 'wood');
  trunk.outline();
  c.blit(trunk);
  const frond = (points: [number, number][], light: ColourName, dark: ColourName) => {
    const f = new Canvas(32, 48);
    f.poly(points, light);
    const [a, , tip] = [points[0]!, points[1]!, points[Math.floor(points.length / 2)]!];
    f.line(Math.round(a[0]), Math.round(a[1]), Math.round(tip[0]), Math.round(tip[1]), dark);
    f.outline();
    c.blit(f);
  };
  frond([[16, 14], [8, 6], [2, 6], [1, 9], [6, 10], [9, 13]], 'leaf', 'leafDark');
  frond([[16, 14], [23, 5], [30, 6], [31, 10], [26, 10], [22, 13]], 'leaf', 'leafDark');
  frond([[16, 13], [13, 4], [9, 1], [16, 2], [19, 7]], 'grass', 'leaf');
  frond([[15, 14], [8, 13], [2, 18], [1, 25], [6, 20], [11, 18]], 'grass', 'leaf');
  frond([[17, 14], [24, 13], [30, 18], [31, 25], [26, 20], [21, 18]], 'grass', 'leaf');
  frond([[16, 13], [20, 6], [27, 1], [26, 5], [21, 12]], 'grassLight', 'grass');
  const nuts = new Canvas(32, 48);
  nuts.ellipse(14, 17, 2.5, 2.5, 'wood').ellipse(19, 17, 2.5, 2.5, 'wood').outline();
  nuts.set(13, 16, 'tan');
  nuts.set(18, 16, 'tan');
  c.blit(nuts);
});

add('bush', (c) => {
  const b = new Canvas(16, 16);
  foliage(b, [[5, 10, 4.5], [11, 10, 4.5], [8, 7, 5]], 107);
  c.blit(b.outline());
});

add('hibiscus', (c) => {
  const b = new Canvas(16, 16);
  foliage(b, [[5, 10, 4.5], [11, 10, 4.5], [8, 7, 5]], 109);
  for (const [x, y] of [[3, 6], [10, 4], [7, 10], [12, 10]] as const) {
    b.stamp(['.r.', 'ryr', '.r.'], { r: 'red', y: 'yellow' }, x, y);
  }
  c.blit(b.outline());
});

add('pot_plant', (c) => {
  const b = new Canvas(16, 16);
  b.poly([[4, 9], [12, 9], [11, 15], [5, 15]], 'orange');
  b.rect(4, 9, 8, 2, 'tangerine');
  b.outline();
  const l = new Canvas(16, 16);
  foliage(l, [[8, 5, 4.5]], 113);
  c.blit(b).blit(l.outline());
});

add('flower_bed', (c) => {
  c.box(0, 4, 16, 11, 'wood');
  c.rect(1, 5, 14, 2, 'woodDark');
  for (const [x, y, p] of [[1, 3, 'magenta'], [5, 6, 'yellow'], [9, 3, 'orange'], [12, 7, 'magenta'], [2, 9, 'orange'], [8, 9, 'magenta']] as const) {
    c.stamp(['.pp.', 'pwpp', 'lppl', '.ll.'], { p, w: 'glow', l: 'leaf' }, x, y);
  }
});

// ---------------------------------------------------------------- night market

type Awning = { name: string; main: ColourName; dark: ColourName; stripe: ColourName };
const AWNINGS: Awning[] = [
  { name: 'red', main: 'red', dark: 'maroon', stripe: 'cream' },
  { name: 'blue', main: 'blue', dark: 'navy', stripe: 'skyLight' },
  { name: 'green', main: 'leaf', dark: 'leafDark', stripe: 'lime' },
  { name: 'yellow', main: 'amber', dark: 'amberDark', stripe: 'glow' },
];

/** Striped canvas roof with a scalloped hem, three tiles wide. */
for (const a of AWNINGS) {
  addBig([[`awning_${a.name}_l`, `awning_${a.name}_m`, `awning_${a.name}_r`]], (c) => {
    const canvas = new Canvas(48, 16);
    canvas.poly([[5, 1], [43, 1], [48, 11], [0, 11]], a.main);
    for (let y = 1; y < 11; y++) {
      for (let x = 0; x < 48; x++) {
        if (!canvas.get(x, y)) continue;
        const slant = (x - 24) / (1 + (y - 1) * 0.024);
        if (Math.floor((slant + 240) / 6) % 2 === 0) canvas.set(x, y, a.stripe);
      }
    }
    canvas.rect(5, 1, 38, 1, 'white');
    canvas.rect(0, 10, 48, 1, a.dark);
    for (let x = 0; x < 48; x += 6) {
      const col = (x / 6) % 2 === 0 ? a.main : a.stripe;
      canvas.rect(x, 11, 6, 2, col);
      canvas.rect(x + 1, 13, 4, 1, col);
      canvas.rect(x + 5, 11, 1, 2, a.dark);
    }
    canvas.outline();
    c.blit(canvas);
    for (const x of [2, 44]) c.box(x, 13, 3, 3, 'silver');
  });
}

function pole(c: Canvas, x: number): void {
  c.box(x, 0, 3, 16, 'silver');
  c.rect(x + 1, 0, 1, 15, 'mist');
}

/** Stall table with a cloth front; the goods sit on rows 0 to 8. */
function counter(c: Canvas, cloth: ColourName, fold: ColourName): void {
  c.rect(0, 7, 16, 3, 'tan');
  c.rect(0, 7, 16, 1, 'ink');
  c.rect(0, 8, 16, 1, 'sand');
  c.rect(0, 10, 16, 6, cloth);
  c.rect(0, 10, 16, 1, 'ink');
  for (let x = 2; x < 16; x += 4) c.rect(x, 11, 1, 4, fold);
  c.rect(0, 15, 16, 1, 'ink');
}

add('stall_left', (c) => {
  counter(c, 'denim', 'denimDark');
  c.rect(0, 7, 1, 9, 'ink');
  pole(c, 2);
  c.stamp(['.kkkkk.', 'kwwwwwk', 'kmmmmmk', 'kwwwwwk', '.kkkkk.'], { k: 'ink', w: 'white', m: 'silver' }, 8, 4);
});

add('stall_right', (c) => {
  counter(c, 'denim', 'denimDark');
  c.rect(15, 7, 1, 9, 'ink');
  pole(c, 11);
  c.stamp(['..kk..', '.kyyk.', 'kyyyyk', 'kyaayk', 'kkkkkk'], { k: 'ink', y: 'yellow', a: 'amber' }, 2, 3);
});

add('counter_satay', (c) => {
  counter(c, 'denim', 'denimDark');
  c.box(1, 4, 14, 5, 'slate');
  for (let x = 2; x < 14; x += 2) c.set(x, 7, x % 4 === 2 ? 'orange' : 'yellow');
  for (let x = 3; x < 14; x += 3) {
    c.line(x - 1, 6, x + 1, 2, 'sand');
    c.rect(x - 1, 4, 2, 2, 'wood');
    c.set(x, 3, 'orange');
  }
  c.stamp(['.mm....', 'mmmm.mm', '.....mm'], { m: 'mist' }, 4, 0);
});

add('counter_drinks', (c) => {
  counter(c, 'denim', 'denimDark');
  const jar = (x: number, drink: ColourName) => {
    c.box(x, 1, 5, 8, drink);
    c.rect(x, 0, 5, 2, 'ink');
    c.rect(x + 1, 1, 3, 1, 'silver');
    c.rect(x + 1, 2, 1, 5, 'white');
    c.set(x + 3, 5, 'mist');
  };
  jar(0, 'rose');
  jar(5, 'tangerine');
  jar(11, 'lime');
});

add('counter_fruit', (c) => {
  counter(c, 'denim', 'denimDark');
  const fruit = new Canvas(16, 16);
  for (const [x, y, f] of [[3, 7, 'orange'], [6, 7, 'orange'], [4.5, 4.5, 'tangerine'], [11, 7, 'lime'], [13.5, 7, 'yellow']] as const) {
    fruit.ellipse(x, y, 1.8, 1.8, f);
  }
  fruit.ellipse(11.5, 3.5, 3.2, 2.2, 'magenta').outline();
  fruit.set(10, 2, 'lime');
  fruit.set(13, 3, 'lime');
  fruit.set(4, 4, 'glow');
  c.blit(fruit);
});

add('counter_kuih', (c) => {
  counter(c, 'denim', 'denimDark');
  const tray = (x: number, y: number, cake: ColourName, top: ColourName) => {
    c.box(x, y, 7, 5, 'wood');
    for (const i of [1, 4]) {
      c.rect(x + i, y + 1, 2, 1, top);
      c.rect(x + i, y + 2, 2, 2, cake);
    }
  };
  tray(1, 1, 'mint', 'white');
  tray(8, 1, 'rose', 'cream');
  tray(1, 5, 'amber', 'glow');
  tray(8, 5, 'leaf', 'cream');
});

add('counter_clothes', (c) => {
  counter(c, 'denim', 'denimDark');
  const folded = (x: number, y: number, col: ColourName) => {
    c.box(x, y, 7, 4, col);
    c.rect(x + 3, y + 1, 1, 1, 'white');
  };
  folded(0, 5, 'sky');
  folded(0, 2, 'rose');
  folded(8, 5, 'mustard');
  folded(8, 2, 'mint');
  folded(4, 0, 'lilac');
});

function bulbs(c: Canvas, colours: ColourName[], sag: number): void {
  const wire = (x: number) => Math.round(2 + Math.sin(((x + 0.5) / 16) * Math.PI) * sag);
  for (let x = 0; x < 16; x++) c.set(x, wire(x), 'ink');
  colours.forEach((col, i) => {
    const x = 1 + i * 5;
    const y = wire(x + 1);
    c.stamp(['.k.', 'kck', 'kck', '.k.'], { k: 'ink', c: col }, x, y + 1);
    c.set(x + 1, y + 2, col === 'glow' ? 'white' : col);
    for (const [dx, dy] of [[-1, 4], [3, 4], [1, 6]] as const) c.set(x + dx, y + dy, 'glow');
  });
}
add('lights_h', (c) => bulbs(c, ['glow', 'magenta', 'cyan'], 4));
add('lights_h_alt', (c) => bulbs(c, ['tangerine', 'glow', 'lime'], 4));

add('lights_pole_top', (c) => {
  c.box(6, 3, 4, 13, 'wood');
  c.rect(7, 4, 1, 12, 'tan');
  c.line(0, 2, 7, 4, 'ink');
  c.line(9, 4, 15, 2, 'ink');
  c.stamp(['.kkk.', 'kgwgk', 'kgggk', '.kkk.'], { k: 'ink', g: 'glow', w: 'white' }, 6, 0);
});
add('lights_pole_base', (c) => {
  c.box(6, -1, 4, 14, 'wood');
  c.rect(7, 0, 1, 12, 'tan');
  c.box(4, 12, 8, 4, 'silver');
});

function stool(c: Canvas, seat: ColourName, shade: ColourName): void {
  const s = new Canvas(16, 16);
  s.poly([[4, 8], [12, 8], [13, 15], [11, 15], [10, 11], [6, 11], [5, 15], [3, 15]], shade);
  s.ellipse(8, 7.5, 5, 3, seat);
  s.outline();
  s.rect(7, 7, 2, 1, shade);
  s.set(5, 6, 'white');
  c.blit(s);
}
add('stool_red', (c) => stool(c, 'red', 'maroon'));
add('stool_blue', (c) => stool(c, 'sky', 'blue'));

/** Folding table with a checked cloth and two glasses of tea. */
add('table', (c) => {
  for (const x of [2, 12]) c.box(x, 10, 3, 6, 'silver');
  c.box(0, 4, 16, 8, 'white');
  for (let y = 5; y < 11; y += 2) for (let x = 1; x < 15; x += 4) c.rect(x + (y % 4 === 1 ? 0 : 2), y, 2, 2, 'rose');
  c.rect(1, 10, 14, 1, 'silver');
  for (const x of [3, 9]) {
    c.box(x, 1, 4, 7, 'tan');
    c.rect(x + 1, 2, 2, 2, 'cream');
  }
});

add('icebox', (c) => {
  c.box(1, 6, 14, 10, 'sky');
  c.box(0, 4, 16, 4, 'mist');
  c.rect(1, 5, 14, 1, 'white');
  c.rect(2, 9, 12, 1, 'skyLight');
  c.rect(2, 13, 12, 2, 'blue');
  c.box(6, 7, 4, 3, 'silver');
});

add('gas_cylinder', (c) => {
  const g = new Canvas(16, 16);
  g.rect(4, 5, 8, 9, 'leaf').ellipse(8, 5.5, 4, 2.5, 'leaf').rect(6, 1, 4, 2, 'grey').rect(5, 14, 6, 1, 'grey');
  g.outline();
  g.rect(5, 5, 2, 8, 'grass');
  g.rect(10, 6, 2, 7, 'leafDark');
  c.blit(g);
});

add('crate', (c) => {
  c.box(1, 4, 14, 12, 'tan');
  c.rect(2, 5, 12, 1, 'sand');
  c.rect(2, 9, 12, 1, 'wood');
  c.rect(2, 12, 12, 1, 'wood');
  c.rect(4, 5, 1, 10, 'wood');
  c.rect(11, 5, 1, 10, 'wood');
});

add('bin', (c) => {
  c.box(3, 5, 10, 11, 'leaf');
  c.box(2, 2, 12, 4, 'leafDark');
  c.rect(6, 1, 4, 1, 'ink');
  c.rect(5, 7, 1, 7, 'grass');
  c.stamp(['.w.', 'w.w', 'www'], { w: 'white' }, 7, 9);
});

/** A parked underbone motorcycle, two tiles wide. */
addBig([['motorbike_l', 'motorbike_r']], (c) => {
  const wheels = new Canvas(32, 16);
  for (const x of [6.5, 25.5]) wheels.ellipse(x, 11, 4.5, 4.5, 'slate');
  wheels.outline();
  for (const x of [6.5, 25.5]) wheels.ellipse(x, 11, 2, 2, 'silver');
  const body = new Canvas(32, 16);
  body.poly([[5, 7], [13, 6], [17, 10], [21, 10], [22, 5], [25, 4], [26, 8], [23, 13], [13, 13], [10, 9], [5, 10]], 'red');
  body.rect(8, 4, 9, 2, 'hairBlack');
  body.rect(22, 2, 4, 3, 'red');
  body.rect(13, 11, 8, 2, 'grey');
  body.outline();
  body.rect(24, 1, 4, 1, 'ink');
  body.rect(26, 4, 2, 2, 'glow');
  body.rect(6, 8, 5, 1, 'rose');
  c.blit(wheels).blit(body);
});

/** Phone-repair kiosk, three tiles wide and two tall. */
addBig([['kiosk_sign_l', 'kiosk_sign_m', 'kiosk_sign_r'], ['kiosk_counter_l', 'kiosk_counter_m', 'kiosk_counter_r']], (c) => {
  c.box(0, 1, 48, 13, 'violet');
  c.rect(1, 2, 46, 1, 'lilac');
  c.rect(1, 12, 46, 1, 'navy');
  const handset = ['kkkkkkk', 'kwwwwwk', 'kccccck', 'kcgcccK', 'kccccck', 'kccccck', 'kccccck', 'kwwkwwk', 'kkkkkkk'];
  c.stamp(handset, { k: 'ink', K: 'ink', w: 'mist', c: 'cyan', g: 'white' }, 20, 3);
  // a spanner on one side, signal arcs on the other
  c.stamp(['.yy.....', 'y..y....', 'y..yy...', '.yyyyy..', '....yyy.', '.....yy.'], { y: 'yellow' }, 5, 4);
  c.stamp(['mmmmm...', '.....m..', 'mmm...m.', '...m..m.', 'm..m..m.', 'mm.m..m.'], { m: 'glow' }, 34, 4);
  // pegboard of spare covers behind the bench
  c.rect(1, 14, 46, 7, 'slate');
  c.rect(1, 14, 46, 1, 'ink');
  for (const [x, col] of [[4, 'sky'], [11, 'rose'], [18, 'mint'], [35, 'amber'], [41, 'lilac']] as const) {
    c.box(x, 15, 4, 6, col);
    c.set(x + 1, 16, 'white');
  }
  // a bench lamp
  c.stamp(['.kkk.', 'kgggk', '..k..', '..k..', '.kkk.'], { k: 'ink', g: 'glow' }, 26, 16);
  c.rect(0, 14, 1, 18, 'ink');
  c.rect(47, 14, 1, 18, 'ink');
  c.box(0, 20, 48, 4, 'sand');
  c.rect(1, 21, 46, 1, 'cream');
  // glass case with three phones laid out
  c.box(1, 23, 46, 9, 'skyLight');
  for (const [x, col] of [[5, 'navy'], [20, 'magenta'], [35, 'teal']] as const) {
    c.box(x, 24, 9, 6, col);
    c.rect(x + 2, 26, 4, 2, 'cyan');
    c.set(x + 7, 26, 'white');
  }
  c.line(2, 30, 4, 25, 'white');
  c.line(31, 30, 33, 25, 'white');
});

// ---------------------------------------------------------------- bus station

/** Platform shelter: a blue roof three tiles wide, over posts. */
addBig([['shelter_roof_l', 'shelter_roof_m', 'shelter_roof_r']], (c) => {
  const r = new Canvas(48, 16);
  r.poly([[4, 2], [44, 2], [48, 10], [0, 10]], 'blue');
  for (let x = 6; x < 44; x += 4) r.line(x, 2, Math.round(x + (x - 24) * 0.18), 9, 'sky');
  r.rect(4, 2, 40, 1, 'skyLight');
  r.rect(1, 10, 46, 4, 'mist');
  r.rect(1, 13, 46, 1, 'silver');
  r.outline();
  r.rect(1, 9, 46, 1, 'navy');
  c.blit(r);
  for (const x of [3, 42]) c.box(x, 14, 4, 2, 'silver');
});

for (const [name, x] of [['shelter_post_l', 3], ['shelter_post_r', 10]] as const) {
  add(name, (c) => {
    pole(c, x);
    c.box(x - 1, 13, 5, 3, 'grey');
  });
}

addBig([['bench_l', 'bench_r']], (c) => {
  for (const x of [3, 15, 27]) c.box(x, 9, 3, 7, 'slate');
  c.box(1, 2, 30, 4, 'tan');
  c.rect(2, 3, 28, 1, 'sand');
  c.box(1, 7, 30, 4, 'tan');
  c.rect(2, 8, 28, 1, 'sand');
  c.rect(5, 6, 2, 1, 'ink');
  c.rect(25, 6, 2, 1, 'ink');
});

/** Ticket counter with a window and shutter, two tiles wide and two tall. */
addBig([['ticket_roof_l', 'ticket_roof_r'], ['ticket_window_l', 'ticket_window_r']], (c) => {
  c.box(0, 3, 32, 9, 'teal');
  c.rect(1, 4, 30, 1, 'mint');
  // a ticket with a notched edge and a tear line
  c.stamp(['kkkkkkkkkkkk', 'kyyyyyyykyyk', '.kyyyyyyyyk.', '.kyyyyyykyk.', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk'], { k: 'ink', y: 'yellow' }, 10, 5);
  c.box(1, 11, 30, 21, 'cream');
  c.box(4, 14, 24, 11, 'navy');
  for (let y = 15; y < 18; y += 2) c.rect(5, y, 22, 1, 'blue');
  c.line(6, 23, 11, 18, 'sky');
  c.line(19, 23, 24, 18, 'sky');
  c.rect(15, 15, 2, 9, 'silver');
  c.box(2, 24, 28, 4, 'tan');
  c.rect(3, 25, 26, 1, 'sand');
  c.rect(2, 29, 28, 2, 'orange');
});

add('bus_stop_sign', (c) => {
  c.box(7, 11, 3, 5, 'silver');
  c.box(1, 0, 14, 12, 'blue');
  c.rect(2, 1, 12, 1, 'sky');
  c.stamp(['.kkkkkkk.', 'kwwwwwwwk', 'kwccwccwk', 'kwccwccwk', 'kwwwwwwwk', 'kywwwwwyk', 'kkkkkkkkk', '.kk...kk.'], { k: 'ink', w: 'white', c: 'sky', y: 'amber' }, 4, 2);
});

add('timetable', (c) => {
  c.box(3, 12, 2, 4, 'silver');
  c.box(11, 12, 2, 4, 'silver');
  c.box(1, 1, 14, 12, 'mist');
  c.rect(2, 2, 12, 2, 'teal');
  for (let y = 5; y < 12; y += 2) {
    c.rect(3, y, 4, 1, 'slate');
    c.rect(9, y, 2, 1, 'orange');
    c.rect(12, y, 1, 1, 'slate');
  }
});

/** Express bus seen from the side, five tiles long and three tall; the door is near the front (left). */
addBig(
  [0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((col) => `bus_${col}_${row}`)),
  (c) => {
    const body = new Canvas(80, 48);
    body.poly([[6, 5], [76, 5], [78, 8], [78, 39], [2, 39], [2, 14]], 'white');
    body.rect(12, 2, 50, 3, 'mist');
    body.outline();
    c.blit(body);
    c.rect(13, 3, 48, 1, 'white');
    // glass: driver's windscreen, door, then passenger windows
    c.poly([[4, 14], [7, 9], [14, 9], [14, 24], [4, 24]], 'sky');
    c.line(6, 20, 12, 12, 'skyLight');
    c.box(15, 9, 10, 30, 'teal');
    c.box(16, 11, 4, 18, 'sky');
    c.box(20, 11, 4, 18, 'sky');
    c.line(17, 20, 19, 15, 'skyLight');
    for (let x = 27; x < 74; x += 12) {
      c.box(x, 9, 11, 15, 'blue');
      c.rect(x + 1, 10, 9, 5, 'sky');
      c.line(x + 2, 21, x + 8, 12, 'skyLight');
      c.rect(x + 1, 10, 3, 9, x % 24 === 3 ? 'maroon' : 'violet');
    }
    // livery
    c.rect(25, 26, 53, 4, 'orange');
    c.rect(25, 30, 53, 2, 'amber');
    c.poly([[40, 32], [78, 32], [78, 36], [46, 36]], 'teal');
    c.rect(3, 26, 12, 4, 'orange');
    c.rect(3, 30, 12, 2, 'amber');
    c.rect(2, 36, 76, 3, 'silver');
    c.rect(2, 36, 13, 1, 'grey');
    c.box(2, 32, 3, 4, 'glow');
    c.box(74, 32, 4, 4, 'red');
    c.box(0, 12, 3, 6, 'slate');
    for (const x of [13, 63]) {
      const wheel = new Canvas(80, 48);
      wheel.ellipse(x, 39, 7, 7, 'slate').outline();
      wheel.ellipse(x, 39, 3.5, 3.5, 'silver');
      wheel.ellipse(x, 39, 1.5, 1.5, 'grey');
      c.blit(wheel);
    }
  },
);

// ---------------------------------------------------------------- campus

/** Terracotta tiled roof, three pieces. */
function roofTiles(c: Canvas): void {
  c.rect(0, 0, 16, 16, 'orange');
  for (let y = 0; y < 16; y += 4) {
    c.rect(0, y + 3, 16, 1, 'red');
    for (let x = (y % 8) / 2; x < 16; x += 4) {
      c.rect(x, y, 1, 3, 'red');
      c.set(x + 1, y, 'tangerine');
      c.set(x + 2, y, 'tangerine');
    }
  }
}
add('roof_l', (c) => {
  roofTiles(c);
  c.rect(0, 0, 1, 16, 'ink');
  c.rect(1, 0, 2, 16, 'tangerine');
});
add('roof_m', roofTiles);
add('roof_r', (c) => {
  roofTiles(c);
  c.rect(13, 0, 2, 16, 'maroon');
  c.rect(15, 0, 1, 16, 'ink');
});
add('roof_ridge', (c) => {
  roofTiles(c);
  c.rect(0, 0, 16, 1, 'ink');
  c.rect(0, 1, 16, 2, 'tangerine');
  c.rect(0, 3, 16, 1, 'maroon');
});
add('roof_eave', (c) => {
  roofTiles(c);
  c.rect(0, 10, 16, 1, 'maroon');
  c.rect(0, 11, 16, 3, 'cream');
  c.rect(0, 14, 16, 1, 'sand');
  c.rect(0, 15, 16, 1, 'ink');
});

function campusWall(c: Canvas): void {
  c.rect(0, 0, 16, 16, 'cream');
  c.rect(0, 0, 16, 1, 'sand');
  c.rect(0, 13, 16, 3, 'peach');
  c.rect(0, 13, 16, 1, 'tan');
}
add('lecture_wall', campusWall);
add('lecture_wall_l', (c) => {
  campusWall(c);
  c.rect(0, 0, 1, 16, 'ink');
  c.rect(1, 0, 3, 16, 'peach');
});
add('lecture_wall_r', (c) => {
  campusWall(c);
  c.rect(15, 0, 1, 16, 'ink');
  c.rect(12, 0, 3, 16, 'tan');
});

/** Glass louvre windows under a concrete sunshade. */
add('lecture_window', (c) => {
  campusWall(c);
  c.box(1, 1, 14, 4, 'mist');
  c.rect(2, 4, 12, 1, 'grey');
  c.box(2, 5, 12, 9, 'sky');
  for (let y = 7; y < 13; y += 2) c.rect(3, y, 10, 1, 'blue');
  for (let y = 6; y < 13; y += 2) c.rect(3, y, 4, 1, 'skyLight');
  c.rect(7, 6, 2, 7, 'mist');
});

add('lecture_column', (c) => {
  c.rect(0, 0, 16, 16, 'tan');
  c.rect(0, 0, 16, 3, 'wood');
  c.box(5, -1, 6, 18, 'cream');
  c.rect(6, 0, 1, 16, 'white');
  c.rect(9, 0, 1, 16, 'sand');
  c.box(3, 12, 10, 4, 'mist');
});

addBig([['lecture_door_l', 'lecture_door_r']], (c) => {
  c.rect(0, 0, 32, 16, 'cream');
  c.box(2, 0, 28, 17, 'teal');
  for (const x of [4, 17]) {
    c.box(x, 2, 11, 15, 'sky');
    c.rect(x + 1, 9, 9, 1, 'ink');
    c.line(x + 2, 8, x + 7, 3, 'skyLight');
  }
  c.rect(13, 9, 1, 3, 'yellow');
  c.rect(18, 9, 1, 3, 'yellow');
});

/** Hostel noticeboard on two legs, papered over. */
addBig([['noticeboard_l', 'noticeboard_r']], (c) => {
  c.box(4, 12, 3, 4, 'woodDark');
  c.box(25, 12, 3, 4, 'woodDark');
  c.box(0, 0, 32, 14, 'wood');
  c.box(2, 2, 28, 10, 'tan');
  const paper = (x: number, y: number, w: number, h: number, col: ColourName, pin: ColourName) => {
    c.box(x, y, w, h, col, 'woodDark');
    for (let j = y + 3; j < y + h - 1; j += 2) c.rect(x + 2, j, w - 4, 1, 'grey');
    c.rect(x + Math.floor(w / 2), y + 1, 1, 1, pin);
  };
  paper(3, 3, 7, 8, 'white', 'red');
  paper(11, 2, 8, 7, 'glow', 'blue');
  paper(20, 4, 6, 8, 'mint', 'red');
  paper(13, 8, 6, 5, 'rose', 'navy');
  paper(26, 2, 4, 6, 'skyLight', 'red');
});

/** Admissions office door, with a plaque above showing a folder. */
addBig([['admissions_sign_l', 'admissions_sign_r'], ['admissions_door_l', 'admissions_door_r']], (c) => {
  c.rect(0, 0, 32, 32, 'cream');
  c.box(3, 2, 26, 12, 'navy');
  c.rect(4, 3, 24, 1, 'blue');
  // an application form with a tick beside it
  c.stamp(['kkkkkkkk', 'kwwwwwwk', 'kwgggwwk', 'kwwwwwwk', 'kwggggwk', 'kwwwwwwk', 'kwgggwwk', 'kwwwwwwk', 'kkkkkkkk'], { k: 'ink', w: 'white', g: 'grey' }, 7, 4);
  c.stamp(['.......kk', '......kyk', 'kk...kyk.', 'kyk.kyk..', '.kykyk...', '..kyk....', '...k.....'], { k: 'ink', y: 'yellow' }, 17, 5);
  c.box(4, 15, 24, 18, 'wood');
  c.rect(5, 16, 22, 1, 'tan');
  c.box(7, 18, 8, 7, 'skyLight');
  c.box(17, 18, 8, 7, 'skyLight');
  c.line(8, 23, 12, 19, 'white');
  c.rect(15, 16, 2, 16, 'woodDark');
  c.box(12, 26, 3, 3, 'yellow');
  c.box(17, 26, 3, 3, 'yellow');
  c.rect(0, 29, 4, 3, 'peach');
  c.rect(28, 29, 4, 3, 'peach');
});

addBig([['campus_sign_l', 'campus_sign_r']], (c) => {
  c.box(0, 12, 32, 4, 'mist');
  c.box(2, 1, 28, 12, 'teal');
  c.rect(3, 2, 26, 1, 'mint');
  // an open book
  c.stamp(['kkkkk.kkkkk', 'kwwwwkwwwwk', 'kwggwkwggwk', 'kwwwwkwwwwk', 'kwggwkwggwk', 'kwwwwkwwwwk', '.kkkkkkkkk.'], { k: 'ink', w: 'white', g: 'grey' }, 11, 4);
  c.rect(5, 6, 4, 2, 'amber');
  c.rect(24, 6, 4, 2, 'amber');
});

add('fence', (c) => {
  for (let x = 1; x < 16; x += 4) {
    c.box(x, 4, 3, 12, 'mist');
    c.set(x + 1, 3, 'ink');
  }
  c.rect(0, 7, 16, 2, 'silver');
  c.rect(0, 12, 16, 2, 'silver');
});

/** Campus path lamp: a round lantern under a cap. */
add('lamp_top', (c) => {
  c.box(7, 10, 3, 6, 'slate');
  const l = new Canvas(16, 16);
  l.ellipse(8.5, 7, 4, 4, 'glow').outline();
  l.rect(6, 5, 2, 2, 'white');
  c.blit(l);
  c.box(4, 1, 9, 3, 'teal');
  c.rect(7, 0, 3, 1, 'ink');
});
add('lamp_base', (c) => {
  c.box(7, -1, 3, 15, 'slate');
  c.rect(8, 0, 1, 13, 'grey');
  c.box(5, 12, 7, 4, 'slate');
});

add('bicycle', (c) => {
  const w = new Canvas(16, 16);
  for (const x of [4, 12]) w.ellipse(x, 11, 3.6, 3.6, 'ink').ellipse(x, 11, 2.4, 2.4, null).set(x, 11, 'grey');
  c.blit(w);
  c.line(4, 11, 6, 6, 'red').line(6, 6, 11, 6, 'red').line(11, 6, 12, 11, 'red');
  c.line(4, 11, 8, 11, 'red').line(8, 11, 11, 6, 'red').line(8, 11, 6, 6, 'red');
  c.rect(4, 4, 4, 2, 'ink');
  c.rect(10, 3, 1, 3, 'ink').rect(10, 3, 4, 1, 'ink');
});

// ---------------------------------------------------------------- painted shopfronts

const SHOPS: [string, ColourName, ColourName, ColourName][] = [
  ['peach', 'peach', 'tan', 'teal'],
  ['mint', 'mint', 'sage', 'maroon'],
  ['lilac', 'lilac', 'violet', 'mustardDark'],
  ['rose', 'rose', 'maroon', 'navy'],
];

for (const [name, wall, shade, trim] of SHOPS) {
  /** Upper floor: a pair of wooden-slat shutters. */
  add(`shop_upper_${name}`, (c) => {
    c.rect(0, 0, 16, 16, wall);
    c.rect(0, 0, 16, 1, 'ink');
    c.rect(0, 1, 16, 2, 'white');
    c.rect(0, 3, 16, 1, shade);
    c.box(3, 5, 10, 10, trim);
    c.rect(7, 6, 2, 8, 'ink');
    for (let y = 7; y < 14; y += 2) {
      c.rect(4, y, 3, 1, 'cream');
      c.rect(9, y, 3, 1, 'cream');
    }
    c.rect(2, 15, 12, 1, shade);
    c.rect(15, 0, 1, 16, shade);
  });
  /** Ground floor: a roller shutter half open under a signboard. */
  add(`shop_lower_${name}`, (c) => {
    c.rect(0, 0, 16, 16, wall);
    c.box(0, 0, 16, 5, trim);
    for (let x = 2; x < 13; x += 3) c.rect(x, 2, 2, 1, 'cream');
    c.box(2, 5, 12, 11, 'slate');
    c.rect(3, 6, 10, 5, 'silver');
    c.rect(3, 7, 10, 1, 'grey');
    c.rect(3, 9, 10, 1, 'grey');
    c.rect(3, 11, 10, 1, 'ink');
    c.rect(4, 13, 3, 2, 'tan');
    c.rect(9, 12, 3, 3, 'amber');
    c.rect(15, 5, 1, 11, shade);
  });
}

export const TILES: readonly NamedTile[] = tiles;

export function tileSheet(): { sheet: Canvas; index: Record<string, number> } {
  const sheet = new Canvas(TILE_COLUMNS * TILE, Math.ceil(TILES.length / TILE_COLUMNS) * TILE);
  const index: Record<string, number> = {};
  TILES.forEach((t, i) => {
    sheet.blit(t.art, (i % TILE_COLUMNS) * TILE, Math.floor(i / TILE_COLUMNS) * TILE);
    index[t.name] = i;
  });
  return { sheet, index };
}
