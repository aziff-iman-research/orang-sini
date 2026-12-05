/**
 * Tiles for the town's three open doors, the readable objects out in the town, and the insides of
 * the kopitiam, the hostel lobby and the admissions office. Appended after the town's own tiles.
 * No lettering anywhere: signs say what they are with pictures.
 */
import { Canvas } from './canvas.ts';
import type { ColourName } from './palette.ts';

export interface TileKit {
  add(name: string, draw: (c: Canvas) => void, fill?: ColourName | null): void;
  addBig(names: string[][], draw: (c: Canvas) => void): void;
}

const CUP = [
  '....s..s.....',
  '...s..s......',
  '....s..s.....',
  '.kkkkkkkkk...',
  '.kbbbbbbbkkk.',
  '.kwwwwwwwk.k.',
  '.kwwwwwwwk.k.',
  '.kwwwwwwwkkk.',
  '..kwwwwwk....',
  'kkkkkkkkkkk..',
  '.kkkkkkkkk...',
];

/** An open doorway: both leaves swung inward, a lit passage between them, a mat on the sill. */
export function openDoor(c: Canvas, x: number, y: number, w: number, frame: ColourName, leaf: ColourName): void {
  c.box(x, y, w, 17, frame);
  const left = x + 2, right = x + w - 3, leafW = Math.floor(w / 4);
  c.rect(left, y + 2, w - 4, 14, 'ink');
  // the passage: dim at the far end, light falling on the floor
  c.rect(left + leafW, y + 3, w - 4 - leafW * 2, 7, 'woodDark');
  c.rect(left + leafW, y + 10, w - 4 - leafW * 2, 6, 'amber');
  c.rect(left + leafW + 1, y + 11, w - 6 - leafW * 2, 5, 'glow');
  // each leaf narrows away from the viewer
  for (let i = 0; i < leafW; i++) {
    const inset = Math.floor((i * 3) / leafW);
    for (const lx of [left + i, right - i]) {
      c.rect(lx, y + 2 + inset, 1, 14 - inset, leaf);
      if (i > 0 && i < leafW - 1) c.rect(lx, y + 4 + inset, 1, 5 - inset, 'skyLight');
    }
  }
  for (const lx of [left + leafW - 1, right - leafW + 1]) {
    c.rect(lx, y + 4, 1, 12, 'ink');
    c.set(lx === left + leafW - 1 ? lx - 1 : lx + 1, y + 11, 'yellow');
  }
  // the mat
  c.rect(x + 3, y + 14, w - 6, 2, 'maroon');
  for (let i = x + 4; i < x + w - 4; i += 3) c.set(i, y + 14, 'rose');
}

export function drawRooms({ add, addBig }: TileKit): void {
  // -------------------------------------------------------------- doors in the town

  /** The kopitiam's upper floor: a signboard with a steaming cup, between two shutters. */
  addBig([['kopi_sign_l', 'kopi_sign_r']], (c) => {
    c.rect(0, 0, 32, 16, 'cream');
    c.rect(0, 0, 32, 1, 'ink');
    c.rect(0, 1, 32, 1, 'white');
    c.box(3, 2, 26, 14, 'leafDark');
    c.box(4, 3, 24, 12, 'leaf', 'yellow');
    c.stamp(CUP, { k: 'ink', w: 'white', b: 'wood', s: 'white' }, 10, 3);
    c.rect(0, 0, 1, 16, 'tan');
    c.rect(31, 0, 1, 16, 'tan');
  });

  const kopiWall = (c: Canvas) => {
    c.rect(0, 0, 16, 16, 'cream');
    // a short striped awning across the whole front
    for (let x = 0; x < 16; x++) {
      const col: ColourName = x % 8 < 4 ? 'leaf' : 'white';
      c.rect(x, 0, 1, 4, col);
      if (x % 4 === 1 || x % 4 === 2) c.set(x, 4, col);
    }
    c.rect(0, 0, 16, 1, 'ink');
  };
  /** Front window of the kopitiam, with a marble table and cups to be seen. */
  add('kopi_front', (c) => {
    kopiWall(c);
    c.box(1, 6, 14, 10, 'wood');
    c.rect(2, 7, 12, 8, 'amber');
    c.rect(2, 7, 12, 2, 'mustardDark');
    c.rect(4, 11, 8, 1, 'white');
    c.rect(4, 12, 8, 1, 'silver');
    c.rect(7, 13, 2, 2, 'woodDark');
    for (const x of [5, 9]) {
      c.rect(x, 9, 2, 2, 'white');
      c.set(x, 9, 'wood');
    }
    c.rect(0, 5, 1, 11, 'tan');
  });
  add('kopi_door', (c) => {
    kopiWall(c);
    openDoor(c, 1, 5, 14, 'wood', 'leaf');
    c.rect(4, 13, 8, 3, 'maroon');
    c.rect(5, 14, 6, 1, 'rose');
  });

  /** Plaque over the hostel door: a bed under a roof. */
  addBig([['hostel_sign_l', 'hostel_sign_r']], (c) => {
    c.rect(0, 0, 32, 16, 'cream');
    c.rect(0, 0, 32, 1, 'sand');
    c.box(3, 2, 26, 13, 'violet');
    c.rect(4, 3, 24, 1, 'lilac');
    c.stamp([
      'kk..............',
      'kk..............',
      'kk.www..........',
      'kkwwwwkkkkkkkkkk',
      'kkyyyyyyyyyyyykk',
      'kkyyyyyyyyyyyykk',
      'kkkkkkkkkkkkkkkk',
      'kk............kk',
    ], { k: 'ink', w: 'white', y: 'yellow' }, 8, 5);
  });
  addBig([['hostel_door_l', 'hostel_door_r']], (c) => {
    c.rect(0, 0, 32, 16, 'cream');
    c.rect(0, 13, 32, 3, 'peach');
    openDoor(c, 2, 0, 28, 'violet', 'lilac');
  });

  // -------------------------------------------------------------- readable things out of doors

  /** A community hall's notice board: papers behind glass, and a padlock. */
  add('hall_board', (c) => {
    c.box(2, 11, 3, 5, 'woodDark');
    c.box(11, 11, 3, 5, 'woodDark');
    c.box(0, 1, 16, 11, 'wood');
    c.rect(1, 2, 14, 1, 'tan');
    c.box(2, 3, 12, 7, 'skyLight');
    c.rect(3, 4, 4, 5, 'white');
    c.rect(8, 4, 5, 4, 'glow');
    for (const y of [5, 7]) c.rect(4, y, 2, 1, 'grey');
    c.rect(9, 5, 3, 1, 'grey');
    c.stamp(['.kkk.', '.k.k.', 'kkkkk', 'kyyyk', 'kykyk', 'kkkkk'], { k: 'ink', y: 'amber' }, 8, 8);
  });

  /** A big display phone on a stand outside the repair kiosk, playing a video. */
  add('kiosk_screen', (c) => {
    c.box(6, 12, 4, 3, 'silver');
    c.box(3, 13, 10, 3, 'grey');
    c.box(3, 0, 10, 13, 'slate');
    c.rect(4, 2, 8, 9, 'cyan');
    c.rect(4, 10, 8, 1, 'blue');
    c.rect(4, 10, 5, 1, 'red');
    c.rect(6, 1, 4, 1, 'ink');
    c.stamp(['k...', 'kkk.', 'kkkk', 'kkk.', 'k...'], { k: 'white' }, 6, 4);
    c.stamp(['r.r', 'rrr', '.r.'], { r: 'magenta' }, 12, 1);
  });

  /** A folding board by a stall: lanterns and a bowl, no words. */
  add('stall_sign', (c) => {
    c.box(2, 12, 3, 4, 'wood');
    c.box(11, 12, 3, 4, 'wood');
    c.box(1, 1, 14, 12, 'wood');
    c.rect(3, 3, 10, 8, 'cream');
    c.stamp(['.k.', 'rrr', 'ryr', 'rrr', '.y.'], { k: 'ink', r: 'red', y: 'yellow' }, 3, 3);
    c.stamp(['.k.', 'ggg', 'gyg', 'ggg', '.y.'], { k: 'ink', g: 'leaf', y: 'yellow' }, 10, 3);
    c.stamp(['.ss.', 's..s', 'bbbb', '.bb.'], { s: 'grey', b: 'blue' }, 6, 6);
  });

  /** A sign-up sheet clipped to a stand, a shuttlecock drawn at the top. */
  add('court_signup', (c) => {
    c.box(7, 11, 3, 5, 'silver');
    c.box(4, 14, 9, 2, 'grey');
    c.box(2, 0, 12, 13, 'tan');
    c.rect(4, 2, 8, 10, 'white');
    c.box(6, 0, 4, 3, 'silver');
    c.stamp(['g.g.g', '.ggg.', '..r..'], { g: 'grey', r: 'red' }, 5, 3);
    for (const y of [7, 9, 11]) {
      c.rect(5, y, 1, 1, 'blue');
      c.rect(7, y, 4, 1, 'slate');
    }
  });

  add('ball', (c) => {
    const b = new Canvas(16, 16);
    b.ellipse(8, 10, 4.5, 4.5, 'white').outline();
    b.stamp(['.kk.', 'kkkk', '.kk.'], { k: 'slate' }, 6, 8);
    b.set(5, 8, 'slate');
    b.set(11, 12, 'slate');
    c.blit(b);
  });

  // -------------------------------------------------------------- floors and mats

  add('floor_kopi', (c) => {
    c.rect(0, 0, 16, 16, 'cream');
    for (const [x, y] of [[0, 0], [8, 8]] as const) c.rect(x, y, 8, 8, 'paving');
    for (const [x, y] of [[7, 7], [15, 15]] as const) c.stamp(['.g.', 'ggg', '.g.'], { g: 'sage' }, x - 1, y - 1);
    c.set(0, 0, 'sage');
  });
  add('floor_hostel', (c) => {
    c.rect(0, 0, 16, 16, 'sand');
    c.rect(0, 0, 16, 1, 'paving');
    c.rect(0, 0, 1, 16, 'paving');
    c.rect(0, 8, 16, 1, 'tan');
    c.rect(5, 1, 1, 7, 'tan');
    c.rect(12, 9, 1, 7, 'tan');
  });
  add('floor_office', (c) => {
    c.rect(0, 0, 16, 16, 'mist');
    c.rect(0, 0, 16, 1, 'white');
    c.rect(0, 0, 1, 16, 'white');
    c.rect(0, 15, 16, 1, 'silver');
    c.rect(15, 0, 1, 16, 'silver');
    c.set(5, 6, 'silver');
    c.set(11, 11, 'silver');
  });

  /** The way out: a mat in the gap of the bottom wall, with an arrow pointing out. */
  const mat = (c: Canvas) => {
    c.rect(0, 0, 16, 16, 'ink');
    c.box(1, 1, 14, 13, 'maroon');
    c.box(2, 2, 12, 11, 'red', 'tangerine');
    c.stamp(['..yy..', '..yy..', 'yyyyyy', '.yyyy.', '..yy..'], { y: 'glow' }, 5, 5);
    c.rect(0, 14, 16, 2, 'skyLight');
  };
  add('exit_mat', mat);

  // -------------------------------------------------------------- walls

  add('wall_w', (c) => {
    c.rect(0, 0, 16, 16, 'ink');
    c.rect(9, 0, 6, 16, 'slate');
    c.rect(13, 0, 2, 16, 'grey');
  });
  add('wall_e', (c) => {
    c.rect(0, 0, 16, 16, 'ink');
    c.rect(1, 0, 6, 16, 'slate');
    c.rect(1, 0, 2, 16, 'grey');
  });
  add('wall_s', (c) => {
    c.rect(0, 0, 16, 16, 'ink');
    c.rect(0, 1, 16, 6, 'slate');
    c.rect(0, 1, 16, 2, 'grey');
  });
  add('wall_sw', (c) => {
    c.rect(0, 0, 16, 16, 'ink');
    c.rect(9, 0, 6, 7, 'slate');
    c.rect(9, 1, 7, 6, 'slate');
    c.rect(13, 0, 2, 3, 'grey');
    c.rect(13, 1, 3, 2, 'grey');
  });
  add('wall_se', (c) => {
    c.rect(0, 0, 16, 16, 'ink');
    c.rect(1, 0, 6, 7, 'slate');
    c.rect(0, 1, 7, 6, 'slate');
    c.rect(1, 0, 2, 3, 'grey');
    c.rect(0, 1, 3, 2, 'grey');
  });

  type Theme = 'kopi' | 'hostel' | 'office';
  /** A back wall two tiles tall, one tile wide. */
  const backWall = (c: Canvas, theme: Theme) => {
    const w = c.w;
    const [paint, lower, line]: [ColourName, ColourName, ColourName] =
      theme === 'kopi' ? ['cream', 'sage', 'sageDark'] : theme === 'hostel' ? ['peach', 'tan', 'wood'] : ['skyLight', 'denim', 'denimDark'];
    c.rect(0, 0, w, 32, paint);
    c.rect(0, 0, w, 3, 'slate');
    c.rect(0, 3, w, 1, 'ink');
    c.rect(0, 22, w, 8, lower);
    c.rect(0, 22, w, 1, line);
    if (theme === 'kopi') {
      for (let x = 0; x < w; x += 4) c.rect(x, 23, 1, 7, 'mint');
      c.rect(0, 26, w, 1, 'mint');
    }
    c.rect(0, 30, w, 1, line);
    c.rect(0, 31, w, 1, 'ink');
  };
  /** A piece of back wall with something on it; names run [top], [bottom]. */
  const onWall = (theme: Theme, names: string[][], draw: (c: Canvas) => void) =>
    addBig(names, (c) => {
      backWall(c, theme);
      draw(c);
    });
  for (const t of ['kopi', 'hostel', 'office'] as const) onWall(t, [[`wall_${t}_top`], [`wall_${t}`]], () => {});

  const window = (theme: Theme, frame: ColourName) =>
    onWall(theme, [[`window_${theme}_nw`, `window_${theme}_ne`], [`window_${theme}_sw`, `window_${theme}_se`]], (c) => {
      c.box(2, 6, 28, 15, frame);
      c.rect(4, 8, 11, 11, 'sky');
      c.rect(17, 8, 11, 11, 'sky');
      for (const x of [4, 17]) {
        c.rect(x, 15, 11, 4, 'grass');
        c.rect(x + 2, 13, 4, 2, 'leaf');
        c.line(x + 2, 13, x + 6, 9, 'white');
      }
      c.rect(1, 21, 30, 2, 'white');
    });
  window('kopi', 'wood');
  window('hostel', 'violet');
  window('office', 'mist');

  // -------------------------------------------------------------- kopitiam

  /** The menu board: pictures of drinks and plates beside rows of price strokes. */
  onWall('kopi', [['menu_nw', 'menu_n', 'menu_ne'], ['menu_sw', 'menu_s', 'menu_se']], (c) => {
    c.box(2, 5, 44, 22, 'wood');
    c.rect(4, 7, 40, 18, 'leafDark');
    const cup = (x: number, y: number, drink: ColourName) =>
      c.stamp(['wwwww..', 'wdddwww', 'wdddw.w', '.wwwww.'], { w: 'white', d: drink }, x, y);
    cup(6, 9, 'wood');
    cup(6, 15, 'tan');
    cup(26, 9, 'tangerine');
    c.stamp(['..yyy..', '.yoooy.', 'wwwwwww', '.wwwww.'], { y: 'yellow', o: 'orange', w: 'white' }, 26, 15);
    for (const x of [15, 35]) {
      for (const y of [11, 17]) {
        c.rect(x, y, 3, 1, 'silver');
        c.rect(x + 5, y, 3, 1, 'yellow');
      }
    }
    c.rect(6, 22, 36, 1, 'sage');
  });

  onWall('kopi', [['clock_top'], ['clock_bottom']], (c) => {
    const k = new Canvas(16, 32);
    k.ellipse(8, 12, 6, 6, 'white').outline('woodDark');
    k.line(8, 12, 8, 8, 'ink').line(8, 12, 11, 13, 'ink');
    c.blit(k);
  });

  /** Festival poster: a full moon, two lanterns and mooncakes. */
  onWall('kopi', [['festival_top'], ['festival_bottom']], (c) => {
    c.box(1, 5, 14, 25, 'navy', 'yellow');
    const moon = new Canvas(16, 32);
    moon.ellipse(8, 12, 4.5, 4.5, 'glow');
    moon.set(7, 11, 'yellow');
    moon.set(9, 13, 'yellow');
    c.blit(moon);
    for (const x of [2, 10]) c.stamp(['.kk.', 'rrrr', 'ryyr', 'rrrr', '.yy.', '.y..'], { k: 'yellow', r: 'red', y: 'yellow' }, x, 17);
    c.stamp(['.tttt.', 'tsssst', 'tttttt'], { t: 'amberDark', s: 'amber' }, 5, 25);
    c.set(3, 8, 'white');
    c.set(12, 9, 'white');
  });

  onWall('kopi', [['cupshelf_top'], ['cupshelf_bottom']], (c) => {
    for (const y of [12, 20]) {
      c.rect(1, y, 14, 2, 'wood');
      c.rect(1, y + 2, 14, 1, 'woodDark');
      for (const x of [2, 7, 12]) c.stamp(['www', 'www', '.w.'], { w: 'white' }, x, y - 3);
    }
  });

  const counterBase = (c: Canvas) => {
    c.rect(0, 5, 16, 11, 'wood');
    for (let x = 3; x < 16; x += 5) c.rect(x, 9, 1, 6, 'woodDark');
    c.rect(0, 4, 16, 1, 'ink');
    c.rect(0, 5, 16, 3, 'white');
    c.rect(0, 8, 16, 1, 'silver');
    c.rect(0, 15, 16, 1, 'ink');
  };
  add('bar_urn', (c) => {
    counterBase(c);
    c.box(4, 0, 8, 7, 'silver');
    c.rect(5, 1, 2, 5, 'white');
    c.box(6, -1, 4, 2, 'slate');
    c.rect(12, 3, 2, 1, 'ink');
  });
  add('bar_cups', (c) => {
    counterBase(c);
    for (const x of [1, 6, 11]) c.stamp(['kkkk.', 'kbbkk', 'kwwkk', '.kk..'], { k: 'ink', w: 'white', b: 'wood' }, x, 2);
  });
  add('bar_jars', (c) => {
    counterBase(c);
    for (const [x, col] of [[2, 'amber'], [9, 'tan']] as const) {
      c.box(x, 0, 5, 7, col);
      c.rect(x, 0, 5, 2, 'red');
      c.set(x + 1, 3, 'white');
    }
  });
  add('bar_plain', (c) => {
    counterBase(c);
    c.box(4, 2, 9, 4, 'tangerine');
    c.rect(5, 3, 7, 1, 'glow');
  });
  add('bar_end', (c) => {
    counterBase(c);
    c.rect(15, 4, 1, 12, 'ink');
    c.rect(13, 9, 2, 6, 'woodDark');
  });

  /** Round marble-topped table on a thin iron pedestal. */
  const marble = (c: Canvas) => {
    const t = new Canvas(16, 16);
    t.rect(7, 9, 2, 5, 'slate').rect(4, 13, 8, 2, 'slate');
    t.ellipse(8, 7.5, 7.5, 4, 'wood').ellipse(8, 6.5, 7.5, 4, 'mist');
    t.outline();
    t.ellipse(7, 5.5, 4.5, 2, 'white');
    t.line(3, 8, 6, 7, 'silver').line(6, 7, 8, 9, 'silver').line(10, 5, 13, 6, 'silver');
    c.blit(t);
  };
  add('marble_table', marble);
  add('marble_table_cups', (c) => {
    marble(c);
    // a glass of tea at one side, an empty saucer and spoon at the other
    c.stamp(['kkkk', 'kttk', 'kook', '.kk.'], { k: 'ink', t: 'tan', o: 'amberDark' }, 3, 2);
    c.stamp(['.ggg.', 'gwwwg', '.ggg.'], { g: 'grey', w: 'white' }, 8, 6);
  });
  add('marble_table_paper', (c) => {
    marble(c);
    c.box(2, 3, 12, 8, 'cream');
    c.rect(4, 4, 8, 1, 'ink');
    c.rect(4, 6, 3, 3, 'grey');
    for (const y of [6, 8]) c.rect(9, y, 4, 1, 'slate');
    c.rect(8, 3, 1, 8, 'silver');
  });
  add('marble_table_note', (c) => {
    marble(c);
    c.poly([[4, 5], [11, 4], [12, 9], [5, 10]], 'glow');
    c.line(4, 5, 8, 7, 'amberDark').line(8, 7, 11, 4, 'amberDark').line(5, 10, 12, 9, 'amberDark');
    // the saucer that holds it down
    c.stamp(['.kkkk.', 'kwwwwk', 'kwbbwk', '.kkkk.'], { k: 'ink', w: 'white', b: 'wood' }, 9, 2);
  });
  add('wood_stool', (c) => {
    const s = new Canvas(16, 16);
    for (const x of [4, 10]) s.rect(x, 9, 2, 6, 'woodDark');
    s.rect(5, 12, 6, 1, 'woodDark');
    s.ellipse(8, 9, 5, 3, 'wood').ellipse(8, 8, 5, 3, 'tan');
    s.outline();
    s.ellipse(8, 8, 2.5, 1.2, 'sand');
    c.blit(s);
  });
  addBig([['cooler_top'], ['cooler_bottom']], (c) => {
    c.box(1, 1, 14, 31, 'mist');
    c.box(3, 5, 10, 21, 'skyLight');
    for (const y of [11, 18, 24]) {
      c.rect(4, y, 8, 1, 'grey');
      for (const [x, col] of [[4, 'red'], [7, 'leaf'], [10, 'orange']] as const) {
        c.rect(x, y - 4, 2, 4, col);
        c.set(x, y - 5, 'white');
      }
    }
    c.line(4, 15, 9, 6, 'white');
    c.rect(13, 13, 1, 6, 'slate');
    c.rect(3, 28, 10, 2, 'silver');
  });
  add('bottle_crate', (c) => {
    for (const x of [3, 7, 11]) {
      c.box(x - 1, 1, 4, 7, 'leaf');
      c.rect(x, 0, 2, 2, 'red');
    }
    c.box(1, 6, 14, 10, 'red');
    c.rect(2, 7, 12, 1, 'rose');
    c.rect(3, 10, 4, 3, 'maroon');
    c.rect(9, 10, 4, 3, 'maroon');
  });

  // -------------------------------------------------------------- hostel lobby

  /** The lobby noticeboard: cork, a coloured header and pinned papers. */
  onWall('hostel', [['lobby_board_top'], ['lobby_board_bottom']], (c) => {
    c.box(0, 5, 16, 24, 'woodDark');
    c.rect(1, 6, 14, 22, 'tan');
    c.rect(1, 6, 14, 3, 'teal');
    const paper = (x: number, y: number, w: number, h: number, col: ColourName, pin: ColourName) => {
      c.rect(x, y, w, h, col);
      for (let j = y + 3; j < y + h - 1; j += 2) c.rect(x + 1, j, w - 2, 1, 'grey');
      c.set(x + Math.floor(w / 2), y + 1, pin);
    };
    paper(2, 10, 6, 8, 'white', 'red');
    paper(9, 11, 5, 7, 'glow', 'blue');
    paper(2, 20, 5, 7, 'mint', 'navy');
    paper(8, 19, 6, 8, 'rose', 'white');
  });

  /** Stairs up to the rooms, three tiles tall, with a rail on each side. */
  addBig([['stairs_nw', 'stairs_ne'], ['stairs_w', 'stairs_e'], ['stairs_sw', 'stairs_se']], (c) => {
    c.rect(0, 0, 32, 48, 'slate');
    c.rect(0, 0, 32, 3, 'ink');
    for (let i = 0; i < 9; i++) {
      const y = 3 + i * 5;
      const tread: ColourName = i < 2 ? 'woodDark' : i < 5 ? 'wood' : 'tan';
      c.rect(4, y, 24, 5, tread);
      c.rect(4, y, 24, 1, i < 2 ? 'wood' : i < 5 ? 'tan' : 'paving');
      c.rect(4, y + 3, 24, 1, i < 2 ? 'ink' : 'woodDark');
      c.rect(4, y + 4, 24, 1, 'ink');
    }
    for (const x of [1, 28]) {
      c.box(x, 2, 3, 45, 'violet');
      c.rect(x + 1, 3, 1, 43, 'lilac');
      c.box(x - 1, 41, 5, 7, 'violet');
    }
    c.rect(0, 47, 32, 1, 'ink');
  });

  addBig([['sofa_l', 'sofa_m', 'sofa_r']], (c) => {
    const s = new Canvas(48, 16);
    s.rect(3, 1, 42, 9, 'teal').rect(1, 5, 7, 9, 'teal').rect(40, 5, 7, 9, 'teal').rect(7, 8, 34, 6, 'teal');
    s.outline();
    s.rect(4, 2, 40, 1, 'cyan');
    s.rect(8, 9, 32, 1, 'mint');
    for (const x of [18, 29]) s.rect(x, 2, 1, 12, 'tealDark');
    s.rect(7, 6, 1, 8, 'tealDark').rect(40, 6, 1, 8, 'tealDark');
    s.box(9, 4, 6, 5, 'amber');
    s.box(33, 4, 6, 5, 'rose');
    for (const x of [3, 43]) s.rect(x, 14, 3, 2, 'woodDark');
    c.blit(s);
  });

  add('low_table', (c) => {
    for (const x of [2, 12]) c.box(x, 10, 3, 5, 'woodDark');
    c.box(0, 5, 16, 7, 'tan');
    c.rect(1, 6, 14, 1, 'sand');
    c.box(3, 3, 6, 5, 'sky');
    c.rect(4, 4, 4, 1, 'white');
    c.stamp(['kkk.', 'kwkk', 'kkk.'], { k: 'ink', w: 'white' }, 10, 4);
  });

  addBig([['long_table_l', 'long_table_m', 'long_table_r']], (c) => {
    for (const x of [3, 23, 42]) c.box(x, 10, 3, 6, 'slate');
    c.box(0, 2, 48, 10, 'mint');
    c.rect(1, 3, 46, 1, 'white');
    c.rect(1, 9, 46, 2, 'sage');
    for (const [x, food] of [[5, 'orange'], [31, 'leaf']] as const) {
      const p = new Canvas(48, 16);
      p.ellipse(x + 4, 6, 4.5, 2.8, 'white').outline('grey');
      p.rect(x + 2, 5, 4, 2, food);
      c.blit(p);
    }
    c.stamp(['kkkk', 'kttk', 'kttk', 'kttk', 'kkkk'], { k: 'ink', t: 'tangerine' }, 20, 3);
    c.stamp(['kkkk', 'kssk', 'kssk', 'kkkk'], { k: 'ink', s: 'sky' }, 41, 4);
  });

  /** A low bench with no back, drawn to sit along a long table. */
  addBig([['form_l', 'form_m', 'form_r']], (c) => {
    for (const x of [3, 23, 42]) c.box(x, 9, 3, 6, 'woodDark');
    c.box(1, 6, 46, 5, 'tan');
    c.rect(2, 7, 44, 1, 'sand');
  });

  /** Snack shelf with a glass front and a coin slot, two tiles tall. */
  addBig([['snack_top'], ['snack_bottom']], (c) => {
    c.box(0, 1, 16, 31, 'red');
    c.rect(1, 2, 14, 2, 'rose');
    c.box(2, 5, 10, 21, 'navy');
    for (const y of [11, 17, 23]) {
      c.rect(3, y, 8, 1, 'silver');
      for (const [x, col] of [[3, 'yellow'], [6, 'lime'], [9, 'tangerine']] as const) c.rect(x, y - 4, 2, 4, y === 17 ? 'cyan' : col);
    }
    c.rect(13, 8, 2, 6, 'mist');
    c.rect(13, 10, 1, 2, 'ink');
    c.rect(13, 17, 2, 2, 'yellow');
    c.box(3, 27, 9, 4, 'ink');
  });

  // -------------------------------------------------------------- admissions office

  /** The hatch above the counter: a lit window with a round speaking hole and a form drawn over it. */
  onWall('office', [['hatch_nw', 'hatch_n', 'hatch_ne'], ['hatch_sw', 'hatch_s', 'hatch_se']], (c) => {
    c.box(2, 5, 44, 25, 'navy');
    c.rect(4, 7, 40, 21, 'cream');
    for (const x of [17, 30]) c.rect(x, 7, 1, 21, 'navy');
    c.stamp(['kkkkkkk', 'kwwwwwk', 'kwgggwk', 'kwwwwwk', 'kwgggwk', 'kwwwwwk', 'kkkkkkk'], { k: 'ink', w: 'white', g: 'grey' }, 7, 11);
    c.box(21, 20, 6, 5, 'silver');
    for (const x of [22, 24]) c.rect(x, 21, 1, 3, 'slate');
    c.box(34, 10, 8, 10, 'amber');
    c.rect(35, 11, 6, 2, 'glow');
    c.line(5, 20, 12, 8, 'white');
  });
  onWall('office', [['board_office_top'], ['board_office_bottom']], (c) => {
    c.box(1, 6, 14, 18, 'wood');
    c.rect(3, 8, 10, 14, 'white');
    for (let y = 10; y < 21; y += 3) {
      c.rect(4, y, 2, 2, 'teal');
      c.rect(7, y, 5, 1, 'grey');
    }
  });

  const desk = (c: Canvas) => {
    c.rect(0, 5, 16, 11, 'denim');
    c.rect(0, 4, 16, 1, 'ink');
    c.rect(0, 5, 16, 3, 'sand');
    c.rect(0, 8, 16, 1, 'wood');
    c.rect(2, 10, 12, 4, 'denimDark');
    c.rect(0, 15, 16, 1, 'ink');
  };
  add('desk', desk);
  add('desk_files', (c) => {
    desk(c);
    c.box(2, 1, 6, 6, 'amber');
    c.rect(3, 2, 4, 1, 'white');
    c.box(8, 3, 6, 4, 'mint');
  });
  add('desk_screen', (c) => {
    desk(c);
    c.box(3, -1, 10, 7, 'slate');
    c.rect(5, 1, 6, 3, 'sky');
    c.rect(7, 6, 2, 1, 'ink');
  });
  /** Where one is served: a glass screen with a gap underneath, a bell and a form. */
  add('desk_window', (c) => {
    desk(c);
    c.box(0, 0, 3, 6, 'mist');
    c.box(13, 0, 3, 6, 'mist');
    c.rect(3, 0, 10, 1, 'mist');
    c.line(4, 3, 6, 1, 'white');
    c.box(4, 4, 5, 4, 'white');
    c.stamp(['.yy.', 'yyyy', 'kkkk'], { y: 'yellow', k: 'ink' }, 10, 4);
    c.rect(2, 10, 12, 4, 'amber');
    c.stamp(['..k..', '.kkk.', 'kkkkk'], { k: 'ink' }, 6, 10);
  });

  /** A waiting chair facing the counter, so it is seen from behind. */
  add('queue_chair', (c) => {
    for (const x of [3, 11]) c.box(x, 12, 2, 4, 'silver');
    c.box(2, 8, 12, 5, 'navy');
    c.box(3, 2, 10, 9, 'blue');
    c.rect(4, 3, 8, 1, 'skyLight');
    c.rect(5, 6, 6, 1, 'navy');
  });
  add('queue_post', (c) => {
    c.box(6, 3, 4, 11, 'silver');
    c.rect(7, 4, 1, 9, 'white');
    c.box(4, 13, 8, 3, 'grey');
    c.box(5, 1, 6, 3, 'amber');
    c.rect(0, 5, 6, 2, 'red');
    c.rect(10, 5, 6, 2, 'red');
  });
  /** A wire rack of folded leaflets. */
  add('pamphlet_rack', (c) => {
    c.box(1, 0, 14, 15, 'slate');
    for (const [y, cols] of [[1, ['sky', 'yellow', 'rose']], [6, ['mint', 'tangerine', 'lilac']], [11, ['white', 'cyan', 'amber']]] as const) {
      cols.forEach((col, i) => {
        c.rect(3 + i * 4, y, 3, 4, col);
        c.set(4 + i * 4, y + 1, 'ink');
      });
      c.rect(2, y + 3, 12, 1, 'silver');
    }
    c.rect(2, 15, 3, 1, 'ink');
    c.rect(11, 15, 3, 1, 'ink');
  });
  /** A post that hands out queue numbers: a slot with a slip hanging from it. */
  add('number_machine', (c) => {
    c.box(6, 8, 4, 7, 'silver');
    c.box(3, 13, 10, 3, 'grey');
    c.box(3, 1, 10, 8, 'mist');
    c.rect(4, 2, 8, 2, 'teal');
    c.rect(5, 5, 6, 1, 'ink');
    c.box(6, 5, 4, 6, 'white');
    c.rect(7, 8, 2, 1, 'slate');
  });
  addBig([['cabinet_top'], ['cabinet_bottom']], (c) => {
    c.box(1, 2, 14, 30, 'silver');
    c.rect(2, 3, 12, 1, 'white');
    for (const y of [5, 14, 23]) {
      c.box(3, y, 10, 8, 'mist');
      c.rect(6, y + 3, 4, 1, 'slate');
    }
  });
}
