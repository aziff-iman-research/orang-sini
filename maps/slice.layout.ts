/**
 * The slice's town, 40 by 30 tiles. College campus in the north, one road, bus station (south-west)
 * and night market (south-east). The ground is a character grid; things standing on it are stamps.
 * Anything stamped blocks the way, except the rows above `solidRows`, which hang overhead.
 * Doorways are the gaps left in the buildings that can be walked into.
 */
import type { Dir } from '../src/game/grid.ts';

export interface Stamp { x: number; y: number; rows: (string | null)[][]; solidRows?: number }
/** A walkable tile with its own picture, drawn with the ground so that a person stands in front of it. */
export interface Doorway { x: number; y: number; tile: string }
export interface Layout {
  ground: string[];
  legend: Record<string, string>;
  objects: Stamp[];
  /** Ways in and out. Nothing may be stamped on them. Where they lead is in content/world.json. */
  doorways?: Doorway[];
  spawn: { x: number; y: number; facing: Dir };
}

const legend: Record<string, string> = {
  '.': 'grass', ',': 'grass_tuft', '*': 'grass_flowers',
  p: 'pavement', b: 'pavement_brick', d: 'dirt', c: 'corridor_floor', s: 'steps', D: 'drain',
  r: 'road', '-': 'road_line_h', '^': 'road_edge_n', v: 'road_edge_s', X: 'crossing',
  n: 'kerb_n', u: 'kerb_s',
  m: 'market_ground', l: 'market_ground_line', j: 'market_ground_litter', o: 'market_ground_lit',
  B: 'bus_bay', K: 'bay_kerb',
};

const ground = [
  '..,......*........,.......,.........*...',
  '....*........,........*..........,......',
  '.,.....,.................,....*.........',
  '..................,.*.................,.',
  '....................*...................',
  '..................,...........,.........',
  '........................................',
  '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
  '.ppppppppppppppppppppppppppppppppppppp*.',
  '.,..*.....,.......pppp....*....,........',
  '..*....,......*...pppp.......*......,...',
  '.......*..........pppp..,............*..',
  '..,...............pppp..................',
  'uuuuuuuuuuuuuuuuuuuppuuuuuuuuuuuuuuuuuuu',
  '^^^^^^^^^^^^^^^^^^^XX^^^^^^^^^^^^^^^^^^^',
  '-------------------XX-------------------',
  'vvvvvvvvvvvvvvvvvvvXXvvvvvvvvvvvvvvvvvvv',
  'nnnnnnnnnnnnnnnnnnnppnnnnnnnnnnnnnnnnnnn',
  'ppppppppppppppppppppppDDDDDDDDDDDDDDDDDp',
  'ppppppppppppppmmmmmmmmmmmmmmmmmmmmmmmmmp',
  'bbbbbbbbbbbbbbmmljmmmmmmjmmmmmmmmmmjmmmp',
  'bbbbbbbbbbbbbbmooooooooooooooooooooooomp',
  'pppppppppppppbmoooooooooooooooooooooojmp',
  'pppppppppppppbmooooooooooooooooooooooomp',
  'pppppppppppppbmmmmmmmjmmmmmmmmmmmmmmmmmp',
  'KKKKKKKKKKKKpbmoooooooooooooooooooooooop',
  'BBBBBBBBBBBBpbmoooooooooooojooooooooooop',
  'BBBBBBBBBBBBpbmooooojoooooooooooooooooop',
  'BBBBBBBBBBBBpbmmmmmmmmmmmmmmmjmmmmmmmmmp',
  '..,...*....,..,....*.....,....*....,..*.',
];

// ---------------------------------------------------------------- stamp builders

const one = (name: string, x: number, y: number): Stamp => ({ x, y, rows: [[name]] });
const row = (x: number, y: number, ...names: (string | null)[]): Stamp => ({ x, y, rows: [names] });

const tree = (x: number, y: number): Stamp =>
  ({ x, y, solidRows: 1, rows: [['tree_nw', 'tree_ne'], ['tree_sw', 'tree_se']] });
const palm = (x: number, y: number): Stamp =>
  ({ x, y, solidRows: 1, rows: [['palm_nw', 'palm_ne'], ['palm_mw', 'palm_me'], ['palm_sw', 'palm_se']] });
const lamp = (x: number, y: number): Stamp => ({ x, y, solidRows: 1, rows: [['lamp_top'], ['lamp_base']] });

const across = (width: number, left: string, middle: string, right: string): string[] =>
  [left, ...Array<string>(width - 2).fill(middle), right];

/** A campus block: two rows of tiled roof over two storeys of louvred windows. */
function block(x: number, y: number, ground: (string | null)[], upper?: string[]): Stamp {
  const width = ground.length;
  return {
    x, y,
    rows: [
      across(width, 'roof_l', 'roof_ridge', 'roof_r'),
      across(width, 'roof_l', 'roof_eave', 'roof_r'),
      upper ?? across(width, 'lecture_wall_l', 'lecture_window', 'lecture_wall_r'),
      ground,
    ],
  };
}

/** A night-market stall: an awning over a three-tile counter. */
const stall = (x: number, y: number, colour: 'red' | 'blue' | 'green' | 'yellow', goods: string): Stamp => ({
  x, y,
  rows: [
    [`awning_${colour}_l`, `awning_${colour}_m`, `awning_${colour}_r`],
    ['stall_left', `counter_${goods}`, 'stall_right'],
  ],
});

/** Strings of bulbs from pole to pole, high enough to walk under. */
function lights(y: number, poles: number[]): Stamp {
  const from = poles[0]!;
  const width = poles.at(-1)! - from + 1;
  const top = Array.from({ length: width }, (_, i) =>
    poles.includes(from + i) ? 'lights_pole_top' : i % 2 ? 'lights_h' : 'lights_h_alt');
  const base = top.map((name) => (name === 'lights_pole_top' ? 'lights_pole_base' : null));
  return { x: from, y, solidRows: 1, rows: [top, base] };
}

const shop = (x: number, y: number, colour: 'peach' | 'mint' | 'lilac' | 'rose'): Stamp => ({
  x, y, rows: [[`shop_upper_${colour}`, `shop_upper_${colour}`], [`shop_lower_${colour}`, `shop_lower_${colour}`]],
});

const bus = (x: number, y: number): Stamp => ({
  x, y, rows: [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `bus_${c}_${r}`)),
});

// ---------------------------------------------------------------- the campus

const campus: Stamp[] = [
  // lecture block, west: an open walkway of columns with a door in the middle
  block(2, 3, ['lecture_column', 'lecture_window', 'lecture_column', 'lecture_door_l', 'lecture_door_r', 'lecture_window', 'lecture_column']),
  // admissions office: sign over the open door
  block(
    10, 3,
    ['lecture_wall_l', 'lecture_window', null, null, 'lecture_window', 'lecture_window', 'lecture_wall_r'],
    ['lecture_wall_l', 'lecture_window', 'admissions_sign_l', 'admissions_sign_r', 'lecture_window', 'lecture_window', 'lecture_wall_r'],
  ),
  // hostel: a bed on the plaque over the open door
  block(
    23, 3,
    ['lecture_wall_l', 'lecture_window', 'lecture_window', 'lecture_window', 'lecture_window', 'lecture_window', 'lecture_window', null, null, 'lecture_window', 'lecture_wall_r'],
    ['lecture_wall_l', 'lecture_window', 'lecture_window', 'lecture_window', 'lecture_window', 'lecture_window', 'lecture_window', 'hostel_sign_l', 'hostel_sign_r', 'lecture_window', 'lecture_wall_r'],
  ),
  row(25, 7, 'noticeboard_l', 'noticeboard_r'),
  one('pot_plant', 11, 7), one('pot_plant', 16, 7), one('bush', 9, 6),
  row(32, 7, 'bicycle', 'bicycle'),
  one('bin', 35, 7), one('bench_l', 4, 10), one('bench_r', 5, 10), one('bench_l', 29, 10), one('bench_r', 30, 10),
  row(15, 12, 'campus_sign_l', 'campus_sign_r'),
  row(1, 12, ...Array<string>(14).fill('fence')),
  row(24, 12, ...Array<string>(15).fill('fence')),
  // a community hall's board by the west block; a sign-up sheet and a ball on the east lawn
  one('hall_board', 3, 9), one('court_signup', 36, 9), one('ball', 37, 10),
  lamp(17, 11), lamp(22, 11), lamp(17, 5), lamp(22, 5),
  row(9, 11, 'flower_bed', 'flower_bed', 'flower_bed'), row(26, 11, 'flower_bed', 'flower_bed', 'flower_bed'),
  tree(1, 0), tree(4, 0), tree(8, 0), tree(18, 0), tree(34, 0), tree(37, 1),
  tree(0, 4), tree(0, 8), tree(36, 4), tree(38, 8), tree(35, 10), tree(12, 9), tree(24, 9),
  palm(20, 2), palm(7, 9), palm(33, 9),
  tree(11, 0), tree(14, 0), tree(25, 0), tree(29, 0), tree(31, 0),
];

// ---------------------------------------------------------------- the south half

const busStation: Stamp[] = [
  shop(1, 18, 'peach'), shop(3, 18, 'mint'), shop(7, 18, 'rose'), shop(9, 18, 'peach'),
  // the kopitiam: a cup on the sign, a window, and its door left open
  { x: 5, y: 18, rows: [['kopi_sign_l', 'kopi_sign_r'], ['kopi_front', null]] },
  { x: 2, y: 21, rows: [['ticket_roof_l', 'ticket_roof_r'], ['ticket_window_l', 'ticket_window_r']] },
  {
    x: 5, y: 22,
    rows: [
      ['shelter_roof_l', 'shelter_roof_m', 'shelter_roof_m', 'shelter_roof_r'],
      ['shelter_post_l', 'bench_l', 'bench_r', 'shelter_post_r'],
    ],
  },
  one('timetable', 4, 23), one('bus_stop_sign', 12, 23), one('bin', 9, 20), one('pot_plant', 11, 20),
  bus(5, 25),
  palm(0, 21), lamp(12, 20),
];

const nightMarket: Stamp[] = [
  stall(16, 19, 'red', 'satay'), stall(22, 19, 'blue', 'drinks'), stall(27, 19, 'green', 'fruit'), stall(33, 19, 'yellow', 'kuih'),
  stall(17, 24, 'yellow', 'clothes'), stall(22, 24, 'green', 'kuih'), stall(27, 24, 'red', 'drinks'),
  one('stall_sign', 24, 22), one('kiosk_screen', 32, 24),
  // phone-repair kiosk
  { x: 33, y: 23, rows: [['kiosk_sign_l', 'kiosk_sign_m', 'kiosk_sign_r'], ['kiosk_counter_l', 'kiosk_counter_m', 'kiosk_counter_r']] },
  lights(21, [15, 21, 26, 32, 38]),
  lights(26, [15, 21, 26, 31, 37]),
  one('gas_cylinder', 15, 20), one('crate', 19, 20), one('icebox', 25, 20), one('crate', 30, 20), one('bin', 36, 20),
  one('icebox', 20, 25), one('crate', 26, 25), one('crate', 30, 25),
  row(36, 24, 'motorbike_l', 'motorbike_r'),
  one('stool_red', 22, 27), one('table', 23, 27), one('stool_blue', 24, 27),
  one('stool_blue', 32, 28), one('table', 33, 28), one('stool_red', 34, 28),
  row(17, 28, 'motorbike_l', 'motorbike_r'),
];

const edges: Stamp[] = [
  one('bush', 0, 29), one('hibiscus', 2, 29), one('bush', 4, 29), one('bush', 6, 29), one('hibiscus', 9, 29),
  one('bush', 13, 29), one('bush', 15, 29), one('hibiscus', 18, 29), one('bush', 21, 29), one('bush', 26, 29),
  one('hibiscus', 28, 29), one('bush', 31, 29), one('bush', 36, 29), one('hibiscus', 38, 29),
];

export const layout: Layout = {
  ground,
  legend,
  objects: [...campus, ...busStation, ...nightMarket, ...edges],
  doorways: [
    { x: 12, y: 6, tile: 'admissions_door_l' }, { x: 13, y: 6, tile: 'admissions_door_r' },
    { x: 30, y: 6, tile: 'hostel_door_l' }, { x: 31, y: 6, tile: 'hostel_door_r' },
    { x: 6, y: 19, tile: 'kopi_door' },
  ],
  spawn: { x: 11, y: 24, facing: 'left' },
};
