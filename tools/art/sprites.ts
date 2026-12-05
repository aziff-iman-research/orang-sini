/**
 * Overworld people, 16x24. One row of the sheet per person, twelve columns:
 * down, left, right, up, each as standing, first step, second step. Right is left mirrored.
 *
 * Templates are character grids. Front and back rows give the left half and are mirrored.
 * o outline · s skin · S skin shade · h hair · H hair shine · c cloth · C cloth shade
 * t top · T top shade · a forearm · p trousers or skirt · P their shade · k shoe
 */
import { Canvas, type Legend } from './canvas.ts';
import { PEOPLE, type Garment, type Hair, type Person } from './people.ts';

export const FRAME_W = 16;
export const FRAME_H = 24;
export const DIRECTIONS = ['down', 'left', 'right', 'up'] as const;
export type Direction = (typeof DIRECTIONS)[number];

const mirror = (half: string[]) => half.map((r) => r + [...r].reverse().join(''));

// ---------------------------------------------------------------- heads (first row of each is y = 1)

const HEAD_FRONT = mirror([
  '........', '.....ooo', '...oosss', '..osssss', '..osssss', '..osssss',
  '..osssss', '..osssss', '..osssss', '...ossss', '....osss', '.....ooo',
]);

const HEAD_SIDE = [
  '................', '......oooo......', '....oossssoo....', '...osssssssso...', '...ossssssssso..', '...ossssssssso..',
  '...ossssssssso..', '..osssssssssso..', '...ossssssssso..', '...osssssssso...', '....oossssoo....', '......oooo......',
];

interface HairArt {
  down: string[];
  up: string[];
  left: string[];
}

const SHORT_SIDE = [
  '................', '......oooo......', '....oohhhhoo....', '...ohhHHhhhho...', '...ohhhhhhhhho..', '...oh...hhhhho..',
  '........hhhhho..', '.........h.hho..', '............ho..', '...........oo...',
];
const SHORT_BACK = mirror([
  '........', '.....ooo', '...oohhh', '..ohhHHh', '..ohhhhh', '..ohhhhh',
  '..ohhhhh', '..ohhhhh', '..oshhhh', '...oshhh', '....osss',
]);

const HAIR: Record<Hair, HairArt> = {
  short: {
    down: mirror(['........', '.....ooo', '...oohhh', '..ohhHHh', '..ohhhhh', '..ohh...', '..oh....', '..o.....']),
    up: SHORT_BACK,
    left: SHORT_SIDE,
  },
  crop: {
    down: mirror(['........', '.....ooo', '...oohhh', '..ohhhhh', '..oh....', '..o.....']),
    up: mirror(['........', '.....ooo', '...oohhh', '..ohhhhh', '..ohhhhh', '..ohhhhh', '..ohhhhh', '..oshhhh', '..osssss', '...ossss', '....osss']),
    left: ['................', '......oooo......', '....oohhhhoo....', '...ohhhhhhhho...', '...o....hhhhho..', '.........hhhho..', '............ho..'],
  },
  parted: {
    down: [
      '......oooo......', '....oohhhhoo....', '...ohHHhhhhhoo..', '..ohHHhhhhhhhho.', '..ohhhhhhh.hhho.', '..ohhhh......ho.',
      '..oh.........o..',
    ],
    up: SHORT_BACK,
    left: [
      '.......oooo.....', '....oooohhhoo...', '..oohhhHHhhhho..', '..ohhHHhhhhhhho.', '..ohhhhhhhhhhho.', '...oo..hhhhhhho.',
      '........hhhhho..', '.........h.hho..', '............ho..', '...........oo...',
    ],
  },
  wavy: {
    down: mirror(['....oo.o', '...ohhoh', '..ohhHhh', '.ohHhhhH', '.ohhhhhh', '.ohhho.o', '..ohh...', '..oo....']),
    up: mirror(['....oo.o', '...ohhoh', '..ohhHhh', '.ohHhhhH', '.ohhhhhh', '.ohhHhhh', '..ohhhHh', '.ohhhhhh', '..oshhhh', '...oohhh', '....osss']),
    left: [
      '......oo.oo.....', '....oohhohhoo...', '...ohhHhhhHhho..', '..ohHhhhHhhhhho.', '...ohhhhhhhhhho.', '...oo...hhhHhho.',
      '........hhhhhho.', '.........h.hhho.', '..........ohhho.', '...........ooo..',
    ],
  },
  cap: {
    down: mirror(['........', '.....ooo', '...ooccc', '..oCcccc', '.oCCCCCC', '..oooooo', '..oh....', '..o.....']),
    up: mirror(['........', '.....ooo', '...ooccc', '..occccc', '..oCcccc', '..oCCCCC', '..ohhhCC', '..ohhhhh', '..oshhhh', '...oshhh', '....osss']),
    left: [
      '................', '......oooo......', '....ooccccoo....', '...occccccccco..', '.oooCCCCCccccco.', '.oCCCCooooCCCo..',
      '..ooo...ohhhho..', '.........hhhho..', '............ho..', '...........oo...',
    ],
  },
  tudung: {
    down: mirror([
      '.....ooo', '...ooccc', '..occccc', '.occcccc', '.occcooo', '.occo...', '.oco....', '.oco....',
      '.oco....', '.ocCo...', '.occCoo.', '.occcCCC', 'occccccc', 'occccccc', '.ooCcccc', '...oooCc', '......oo',
    ]),
    up: mirror([
      '.....ooo', '...ooccc', '..occccc', '.occcccc', '.occcccc', '.occcccc', '.occcccc', '.occcccc',
      '.occcccc', '.ocCcccc', '.occCCcc', '.occccCC', 'occccccc', 'occccccc', '.oCccccc', '..ooCCcc', '....ooCC',
    ]),
    left: [
      '......ooooo.....', '....ooccccco....', '...occcccccccco.', '..occccccccccco.', '..occooooccccco.', '..ooo...occccco.',
      '........occccco.', '........occccco.', '........occccco.', '...o...occccCco.', '...oCooCcccCcco.', '...ocCCcccCcco..',
      '...occcccccccco.', '....occcccccco..', '.....oCcccCCo...', '......oooooo....',
    ],
  },
  bob: {
    down: mirror(['........', '.....ooo', '...oohhh', '..ohhHHh', '.ohhhhhh', '.ohhhh..', '.ohh....', '.ohh....', '.ohh....', '.ohhh...', '..ooo...']),
    up: mirror(['........', '.....ooo', '...oohhh', '..ohhHHh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '..oooooo']),
    left: [
      '................', '......oooo......', '....oohhhhoo....', '...ohhHHhhhho...', '..ohhhhhhhhhhho.', '..ohhh..hhhhhho.',
      '...oo...hhhhhho.', '........hhhhhho.', '........hhhhhho.', '.......ohhhhhho.', '........ooooooo.',
    ],
  },
  long: {
    down: mirror([
      '........', '.....ooo', '...oohhh', '..ohhHHh', '.ohhhhhh', '.ohhhh..', '.ohh....', '.ohh....',
      '.ohh....', '.ohhh...', '.ohhho..', '.ohhho..', '.ohhho..', '..ooo...',
    ]),
    up: mirror([
      '........', '.....ooo', '...oohhh', '..ohhHHh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh',
      '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '..ohhhhh', '..ooohhh', '.....ooo',
    ]),
    left: [
      '................', '......oooo......', '....oohhhhoo....', '...ohhHHhhhho...', '..ohhhhhhhhhhho.', '..ohhh..hhhhhho.',
      '...oo...hhhhhho.', '........hhhhhho.', '........hhhhhho.', '.......ohhhhhho.', '.......ohhhhhho.', '.......ohhhhhho.',
      '........ohhhho..', '.........oooo...',
    ],
  },
  ponytail: {
    down: [
      '................', '.....oooooo.....', '...oohhhhhhoo...', '..ohhHHhhhhhho..', '..ohhhhhhhhhhho.', '..ohhh.....hhhho',
      '..oh........ohho', '..o.........ohho', '............ohho', '............ohho', '............ohho', '............ohho',
      '.............oo.',
    ],
    up: mirror(['........', '.....ooo', '...oohhh', '..ohhHHh', '..ohhhhh', '..ohhhhh', '..ohhhoc', '..ohhohh', '..oshohh', '...osohh', '....oohh', '.....ohh', '.....ohh', '......oo']),
    left: [
      '................', '......oooo......', '....oohhhhoo....', '...ohhHHhhhho...', '...ohhhhhhhhhoo.', '...oh...hhhhhohh',
      '........hhhhohho', '.........h.hohho', '............ohho', '...........oohho', '............ohho', '............ohho',
      '.............oo.',
    ],
  },
  bun: {
    down: mirror(['......oh', '.....ohh', '...oohhh', '..ohhHHh', '..ohhhhh', '..ohhh..', '..oh....', '..o.....']),
    up: mirror(['......oo', '.....ohH', '...oohhh', '..ohhooo', '..ohohhh', '..ohohhh', '..ohhooo', '..ohhhhh', '..oshhhh', '...oshhh', '....osss']),
    left: [
      '................', '......oooo......', '....oohhhhoooo..', '...ohhHHhhhohho.', '...ohhhhhhohHhho', '...oh...hhohhhho',
      '........hhhoooo.', '.........h.hho..', '............ho..', '...........oo...',
    ],
  },
};

// ---------------------------------------------------------------- bodies

/** Torso rows from y = 12, left half. */
const TORSO_FRONT = ['.....oSS', '...oottt', '..otTttt', '..oaTttt', '..osoTTT', '...ooppp'];
const TORSO_FRONT_SWING = ['.....oSS', '...oottt', '..oaTttt', '..osTttt', '...ooTTT', '....oppp'];

/** Legs, left half, bottom-aligned to the frame. */
const LEG_PLANTED = ['....oppp', '....oppo', '....oppo', '....oPPo', '...okkko', '...ooooo'];
const LEG_LIFTED = ['....oppp', '....oppo', '....oPPo', '...okkko', '...ooooo', '........'];

const SKIRT = ['...opppp', '...opppp', '...opppP', '...opppp', '...opppP'];
const SKIRT_FOOT = ['...ookko', '...okkko', '...ooooo']; // standing, stepping, trailing

const TORSO_SIDE = [
  ['......oSSo......', '.....otttto.....', '....ottTTtto....', '....ottTaTto....', '....ottTsTto....', '.....oppppo.....'],
  ['......oSSo......', '.....otttto.....', '....otttTTto....', '....otttTaaTo...', '....ottttTsso...', '.....oppppo.....'],
  ['......oSSo......', '.....otttto.....', '....oTTtttto....', '...oaaTtttto....', '..ossoTtttto....', '.....oppppo.....'],
];

const LEGS_SIDE = [
  ['......oppo......', '......oppo......', '......oppo......', '......oPPo......', '.....okkko......', '.....ooooo......'],
  ['.....oppppo.....', '....oppooPPo....', '....opo..oPPo...', '...oppo...oPo...', '..okkko...okko..', '..ooooo...oooo..'],
  ['.....oPPppo.....', '....oPPooppo....', '....oPo..oppo...', '...oPPo...opo...', '..okkko...okko..', '..ooooo...oooo..'],
];

const SKIRT_SIDE = ['.....oppppo.....', '....opppppo.....', '....oppppPpo....', '....opppppppo...', '....oppPppppo...'];
const SKIRT_SIDE_FOOT = ['.....ookkoo.....', '...okkooooooo...', '....oooooookko..'];

const LONG_SLEEVES: Garment[] = ['kurung', 'kurta', 'kurtaTop', 'overshirt', 'blouse', 'hoodie', 'longsleeve'];
const LONG_TOPS: Garment[] = ['kurung', 'kurta', 'kurtaTop'];

function legend(p: Person): Legend {
  const [cloth, clothShade] = p.cloth ?? p.top;
  return {
    o: 'ink', e: 'ink',
    s: p.skin.base, S: p.skin.shade,
    h: p.hairColour, H: p.hairShine,
    c: cloth, C: clothShade,
    t: p.top[0], T: p.top[1],
    a: LONG_SLEEVES.includes(p.garment) ? p.top[0] : p.skin.base,
    p: p.bottom[0], P: p.bottom[1],
    k: p.shoes,
  };
}

/** Narrows or widens a left-half row by one pixel. */
function shapeHalf(row: string, build: Person['build']): string {
  if (build === -1) return '.' + row.slice(0, 5) + row.slice(6);
  if (build === 1) return row.slice(1, 6) + row[5]! + row.slice(6);
  return row;
}

function shapeSide(row: string, build: Person['build']): string {
  if (build === 1) return row.slice(1, 8) + row[7]! + row.slice(8);
  if (build === -1) return '.' + row.slice(0, 7) + row.slice(8);
  return row;
}

function stretch(rows: string[], height: Person['height']): string[] {
  if (height === 1) return [rows[0]!, rows[1]!, ...rows.slice(1)];
  if (height === -1) return [rows[0]!, ...rows.slice(2)];
  return rows;
}

/** frame: 0 standing, 1 and 2 the two steps. */
function legs(p: Person, dir: 'down' | 'up' | 'left', frame: number): string[] {
  const long = p.garment === 'kurung';
  if (dir === 'left') {
    const rows = long
      ? [...SKIRT_SIDE, SKIRT_SIDE_FOOT[frame]!]
      : LEGS_SIDE[frame]!;
    // Slim figures keep full-width legs: a pixel less and they vanish.
    return stretch(rows, p.height).map((r) => (p.build === 1 && (frame === 0 || long) ? shapeSide(r, p.build) : r));
  }
  const half = (side: 'left' | 'right'): string[] => {
    // On the first step the right-hand leg lifts, on the second the left-hand one.
    const lifted = frame !== 0 && (frame === 1) === (side === 'right');
    if (long) return [...SKIRT, SKIRT_FOOT[frame === 0 ? 0 : lifted ? 2 : 1]!];
    return lifted ? LEG_LIFTED : LEG_PLANTED;
  };
  const build = p.build === 1 || long ? p.build : 0;
  const l = stretch(half('left'), p.height).map((r) => shapeHalf(r, build));
  const r = stretch(half('right'), p.height).map((r) => shapeHalf(r, build));
  return l.map((row, i) => row + [...r[i]!].reverse().join(''));
}

function torso(p: Person, dir: 'down' | 'up' | 'left', frame: number): string[] {
  let rows: string[];
  if (dir === 'left') {
    rows = TORSO_SIDE[frame]!.map((r) => shapeSide(r, p.build));
    if (LONG_TOPS.includes(p.garment)) {
      rows = [...rows.slice(0, 5), shapeSide('.....otttto.....', p.build), shapeSide('.....otttto.....', p.build), shapeSide('.....oTTTTo.....', p.build)];
    }
    return rows;
  }
  const half = (side: 'left' | 'right') => {
    const swing = frame !== 0 && (frame === 1) === (side === 'left');
    let h = swing ? TORSO_FRONT_SWING : TORSO_FRONT;
    if (LONG_TOPS.includes(p.garment)) h = [...h.slice(0, 5), '...otttt', '...otttt', '...oTTTT'];
    return h.map((r) => shapeHalf(r, p.build));
  };
  const l = half('left');
  const r = half('right');
  return l.map((row, i) => row + [...r[i]!].reverse().join(''));
}

/** Collars, plackets, lanyards and bags, in the coordinates of a standing figure. */
function details(c: Canvas, p: Person, dir: 'down' | 'up' | 'left', dy: number): void {
  const dot = (x: number, y: number, col: Parameters<Canvas['set']>[2]) => c.set(x, y + dy, col);
  const trim = p.trim;
  if (dir === 'down') {
    if (p.garment === 'tee') { dot(7, 13, p.skin.shade); dot(8, 13, p.skin.shade); }
    if (p.garment === 'kurung') { dot(7, 17, trim); dot(7, 18, trim); }
    if (p.garment === 'kurta' || p.garment === 'kurtaTop') {
      dot(6, 13, trim); dot(9, 13, trim);
      for (const y of [14, 15, 16]) dot(7, y, trim);
    }
    if (p.garment === 'polo' || p.garment === 'blouse') {
      dot(6, 13, trim); dot(9, 13, trim); dot(7, 14, p.top[1]);
      dot(7, 16, p.top[1]);
    }
    if (p.garment === 'overshirt') {
      for (const y of [13, 14, 15, 16]) { dot(7, y, trim); dot(8, y, trim); dot(6, y, p.top[1]); dot(9, y, p.top[1]); }
    }
    if (p.garment === 'hoodie') {
      dot(6, 13, p.top[1]); dot(9, 13, p.top[1]);
      dot(6, 14, trim); dot(9, 14, trim);
      for (let x = 6; x <= 9; x++) dot(x, 16, 'slate');
    }
    if (p.garment === 'longsleeve') { dot(7, 13, p.top[1]); dot(8, 13, p.top[1]); dot(8, 15, p.top[1]); }
    if (p.badge) { dot(9, 15, 'white'); dot(10, 15, 'white'); }
    if (p.backpack && p.garment !== 'overshirt') for (const y of [13, 14, 15]) { dot(5, y, p.backpack); dot(10, y, p.backpack); }
    if (p.lanyard) {
      dot(6, 13, p.lanyard); dot(9, 13, p.lanyard); dot(7, 14, p.lanyard); dot(8, 14, p.lanyard);
      dot(7, 15, 'white'); dot(8, 15, 'white'); dot(7, 16, 'mist'); dot(8, 16, 'mist');
    }
    if (p.satchel) {
      dot(11, 13, p.satchel); dot(10, 14, p.satchel); dot(9, 14, p.satchel); dot(8, 15, p.satchel); dot(7, 15, p.satchel); dot(6, 16, p.satchel);
      c.blit(bag(p.satchel, 5, 4), 1, 15 + dy);
    }
  } else if (dir === 'up') {
    if (p.garment === 'hoodie') c.blit(bag(p.top[1], 6, 4), 5, 12 + dy);
    if (p.satchel) {
      dot(4, 13, p.satchel); dot(5, 14, p.satchel); dot(6, 14, p.satchel); dot(7, 15, p.satchel); dot(8, 15, p.satchel); dot(9, 16, p.satchel);
      c.blit(bag(p.satchel, 5, 4), 10, 15 + dy);
    }
    if (p.backpack) {
      c.blit(bag(p.backpack, 8, 6), 4, 13 + dy);
      for (let x = 6; x <= 9; x++) dot(x, 16, 'amberDark');
    }
  } else {
    if (p.garment === 'kurta' || p.garment === 'kurtaTop') { dot(6, 13, trim); dot(6, 14, trim); }
    if (p.garment === 'polo' || p.garment === 'blouse') { dot(6, 13, trim); dot(7, 13, trim); }
    if (p.garment === 'overshirt') for (const y of [13, 14, 15]) dot(5, y, trim);
    if (p.garment === 'hoodie') { dot(9, 12, p.top[1]); dot(10, 12, p.top[1]); dot(10, 13, p.top[1]); }
    if (p.lanyard) { dot(6, 13, p.lanyard); dot(6, 14, p.lanyard); dot(5, 15, 'white'); dot(6, 15, 'white'); }
    if (p.backpack) c.blit(bag(p.backpack, 4, 6), 10, 13 + dy);
    if (p.satchel) { dot(7, 13, p.satchel); dot(8, 14, p.satchel); c.blit(bag(p.satchel, 5, 4), 8, 15 + dy); }
  }
}

function bag(colour: Parameters<Canvas['set']>[2], w: number, h: number): Canvas {
  return new Canvas(w, h).box(0, 0, w, h, colour);
}

function face(c: Canvas, p: Person, dir: 'down' | 'left', dy: number): void {
  const dot = (x: number, y: number, col: Parameters<Canvas['set']>[2]) => c.set(x, y + dy, col);
  if (dir === 'down') {
    // a lighter pixel either side keeps the eyes readable on every skin tone
    for (const x of [4, 6, 9, 11]) dot(x, 8, p.skin.base === 'skin6' && (x === 4 || x === 11) ? 'white' : p.skin.light);
    for (const x of [5, 10]) { dot(x, 7, 'ink'); dot(x, 8, 'ink'); }
    dot(7, 10, p.skin.shade); dot(8, 10, p.skin.shade);
    for (const y of [7, 8, 9]) if (c.get(12, y + dy) === p.skin.base) dot(12, y, p.skin.shade);
    if (p.beard) {
      for (const [x, y] of [[4, 10], [11, 10], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11]] as const) dot(x, y, p.hairColour);
    }
    if (p.glasses) {
      for (const x of [4, 7, 8, 11]) dot(x, 8, 'slate');
    }
  } else {
    dot(6, 8, p.skin.light);
    dot(5, 7, 'ink'); dot(5, 8, 'ink');
    dot(4, 10, p.skin.shade);
    if (p.beard) for (const [x, y] of [[5, 11], [6, 11], [7, 11], [7, 10], [4, 10]] as const) dot(x, y, p.hairColour);
    if (p.glasses) for (const x of [4, 7, 8]) dot(x, 8, 'slate');
  }
}

export function drawFrame(p: Person, direction: Direction, frame: number): Canvas {
  if (direction === 'right') return new Canvas(FRAME_W, FRAME_H).blit(drawFrame(p, 'left', frame), 0, 0, true);
  const c = new Canvas(FRAME_W, FRAME_H);
  const colours = legend(p);
  const dy = (frame === 0 ? 0 : 1) - p.height;
  const lower = legs(p, direction, frame);
  c.stamp(lower, colours, 0, FRAME_H - lower.length);
  c.stamp(torso(p, direction, frame), colours, 0, 12 + dy);

  const hair = HAIR[p.hair];
  if (direction !== 'up') {
    c.stamp(direction === 'down' ? HEAD_FRONT : HEAD_SIDE, colours, 0, 1 + dy);
    face(c, p, direction, dy);
  } else {
    c.stamp(HEAD_FRONT, colours, 0, 1 + dy);
  }
  c.stamp(hair[direction], colours, 0, 1 + dy);
  details(c, p, direction, dy);
  return c;
}

export function spriteSheet(): { sheet: Canvas; index: Record<string, { row: number }> } {
  const sheet = new Canvas(DIRECTIONS.length * 3 * FRAME_W, PEOPLE.length * FRAME_H);
  const index: Record<string, { row: number }> = {};
  PEOPLE.forEach((p, row) => {
    DIRECTIONS.forEach((dir, d) => {
      for (let f = 0; f < 3; f++) sheet.blit(drawFrame(p, dir, f), (d * 3 + f) * FRAME_W, row * FRAME_H);
    });
    index[p.key] = { row };
  });
  return { sheet, index };
}
