/**
 * Interface pieces. The teal and amber are stand-ins for the brand accents.
 * Frames are nine-slice: corners stay, edges and centre stretch.
 * Each bar has its own pattern so it can be told apart without colour:
 * guarded is diagonal hatching, rapport is a lattice of dots, patience is separate blocks.
 */
import { Canvas } from './canvas.ts';
import type { ColourName } from './palette.ts';

export interface Rect { x: number; y: number; w: number; h: number }

export const FRAME_SLICE = 8;
export const BAR = { w: 52, h: 10, inset: 2 } as const;

/** A rounded frame: ink edge, coloured band with its own highlight, ink inner line, flat centre. */
function frame(w: number, h: number, band: ColourName, shine: ColourName, fill: ColourName, stud: ColourName): Canvas {
  const c = new Canvas(w, h);
  const rounded = (inset: number, radius: number, col: ColourName) => {
    c.where((x, y) => {
      const dx = Math.max(inset + radius - x, 0, x - (w - inset - radius));
      const dy = Math.max(inset + radius - y, 0, y - (h - inset - radius));
      return x >= inset && y >= inset && x <= w - inset && y <= h - inset && dx * dx + dy * dy <= radius * radius;
    }, col);
  };
  rounded(0, 6, 'ink');
  rounded(1, 5, shine);
  rounded(2, 4.5, band);
  rounded(4, 3, 'ink');
  rounded(5, 2, fill);
  // a square stud pinned on each corner
  for (const x of [1, w - 6]) {
    for (const y of [1, h - 6]) {
      c.box(x, y, 5, 5, stud);
      c.set(x + 1, y + 1, 'glow');
    }
  }
  return c;
}

function barFrame(): Canvas {
  const c = new Canvas(BAR.w, BAR.h);
  c.rect(1, 0, BAR.w - 2, BAR.h, 'ink').rect(0, 1, BAR.w, BAR.h - 2, 'ink');
  c.rect(1, 1, BAR.w - 2, BAR.h - 2, 'silver');
  c.rect(1, 1, BAR.w - 2, 1, 'white');
  c.rect(BAR.inset, BAR.inset, BAR.w - 2 * BAR.inset, BAR.h - 2 * BAR.inset, 'slate');
  return c;
}

/** 8x6 fills; they repeat sideways. */
const FILLS: Record<'guard' | 'rapport' | 'patience', Canvas> = {
  guard: new Canvas(8, 6).stamp(
    ['dd..dd..', 'd..dd..d', '..dd..dd', '.dd..dd.', 'dd..dd..', 'd..dd..d'].map((r) => r.replace(/\./g, 'm')),
    { d: 'maroon', m: 'rose' },
  ),
  rapport: new Canvas(8, 6).stamp(
    ['tttttttt', 'tmmttttt', 'tmmttttt', 'tttttttt', 'tttttmmt', 'tttttmmt'],
    { t: 'teal', m: 'mint' },
  ),
  patience: new Canvas(8, 6).stamp(
    ['yyyyyykk', 'aaaaaakk', 'aaaaaakk', 'aaaaaakk', 'aaaaaakk', 'ddddddkk'],
    { y: 'glow', a: 'amber', d: 'amberDark', k: 'ink' },
  ),
};

function filledBar(fill: Canvas): Canvas {
  const inner = new Canvas(BAR.w - 2 * BAR.inset, BAR.h - 2 * BAR.inset);
  for (let x = 0; x < inner.w; x += fill.w) inner.blit(fill, x, 0);
  return barFrame().blit(inner, BAR.inset, BAR.inset);
}

const icon = (rows: string[]): Canvas =>
  new Canvas(rows[0]!.length, rows.length).stamp(rows, {
    k: 'ink', w: 'white', a: 'amber', A: 'amberDark', t: 'teal', T: 'tealDark', c: 'cream', s: 'silver', r: 'red', g: 'glow',
  });

const SPEAKER = [
  '................', '................', '.......kk.......', '......kwk.......', '.....kwwk.......', '.kkkkwwwk.......',
  '.kwwkwwsk.......', '.kwwkwwsk.......', '.kwwkwwsk.......', '.kssksssk.......', '.kkkksssk.......', '.....kssk.......',
  '......ksk.......', '.......kk.......', '................', '................',
];

function speaker(mark: string[]): Canvas {
  return icon(SPEAKER).blit(icon(mark), 10, 3);
}

function pieces(): [string, Canvas][] {
  return [
    ['textbox', frame(24, 24, 'teal', 'cyan', 'cream', 'amber')],
    ['textbox_dark', frame(24, 24, 'teal', 'cyan', 'tealDark', 'amber')],
    ['namebox', frame(24, 24, 'amber', 'glow', 'cream', 'teal')],
    ['bar_frame', barFrame()],
    ['bar_guard', filledBar(FILLS.guard)],
    ['bar_rapport', filledBar(FILLS.rapport)],
    ['bar_patience', filledBar(FILLS.patience)],
    ['fill_guard', FILLS.guard],
    ['fill_rapport', FILLS.rapport],
    ['fill_patience', FILLS.patience],
    ['cursor', icon(['kk......', 'kgkk....', 'kaagkk..', 'kaaaagkk', 'kaaaaAkk', 'kaaAkk..', 'kAkk....', 'kk......'])],
    ['more', icon(['kkkkkkkk', 'kgaaaaAk', '.kaaaAk.', '..kaAk..', '...kk...'])],
    ['speaker_on', speaker(['.kk...', 'ktk.k.', '.k.ktk', 'kk..tk', 'ktk.tk', 'kk..tk', '.k.ktk', 'ktk.k.', '.kk...'])],
    ['speaker_off', speaker(['......', '......', 'kk..kk', 'krkkrk', '.krrk.', '.krrk.', 'krkkrk', 'kk..kk', '......'])],
    ['notebook', icon([
      '................', '...kkkkkkkkkk...', '..kTtttttttttk..', '.sksTttttttttk..', '..kTtccccccttk..', '.sksTtkkkkkttk..',
      '..kTtccccccttk..', '.sksTtttttttak..', '..kTttttttttak..', '.sksTtttttttak..', '..kTtttttttttk..', '.sksTtttttttkk..',
      '..kTTTTTTTTTTk..', '...kkkkkkkaak...', '..........aa....', '................',
    ])],
    // two speech marks facing each other: there is another side to this
    ['other_side', icon([
      '................', '.kkkkkkkk.......', 'kaaaaaaaak......', 'kakkakkaak......', 'kaaaaaaaak......', '.kkakkkkk.......',
      '..kak...........', '..kk..kkkkkkkk..', '.....kttttttttk.', '.....ktwwtwwttk.', '.....kttttttttk.', '......kkkkktkk..',
      '..........ktk...', '...........kk...', '................', '................',
    ])],
  ];
}

export function uiSheet(): { sheet: Canvas; index: Record<string, Rect> } {
  const WIDTH = 128;
  const index: Record<string, Rect> = {};
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  const placed = pieces().map(([name, art]) => {
    if (x + art.w > WIDTH) {
      x = 0;
      y += rowHeight + 2;
      rowHeight = 0;
    }
    index[name] = { x, y, w: art.w, h: art.h };
    x += art.w + 2;
    rowHeight = Math.max(rowHeight, art.h);
    return { art, at: index[name] };
  });
  const sheet = new Canvas(WIDTH, y + rowHeight);
  for (const { art, at } of placed) sheet.blit(art, at.x, at.y);
  return { sheet, index };
}
