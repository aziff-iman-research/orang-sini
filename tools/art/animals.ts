/**
 * The town's animals, 16x16, facing left. One row of the sheet per animal, four columns:
 * idle A, idle B, walk A, walk B. Feet sit on row 14; a one-pixel outline is added around each.
 *
 * b body · s shade · l light · e eye · p nose or inner ear · r comb or collar · y beak and legs · w patch
 */
import { Canvas, type Legend } from './canvas.ts';

export const ANIMAL = 16;
export const ANIMAL_FRAMES = 4;

type Frames = [string[], string[], string[], string[]];

/** Rows are given from the top of the animal and dropped so the last one stands on row 14. */
function frame(rows: string[], legend: Legend, edge: 'ink' | 'hairBlack' = 'ink'): Canvas {
  const c = new Canvas(ANIMAL, ANIMAL);
  c.stamp(rows, legend, 0, 15 - rows.length);
  return c.outline(edge);
}

const CAT: Frames = [
  [
    '..b...b.........',
    '..bp.pb.........',
    '..bbbbb.........',
    '..bebeb.........',
    '..bbpbb.........',
    '...lll..........',
    '...bllbbb.......',
    '...bllbbbb...bb.',
    '...bllbbbbb...b.',
    '...bsbbbbsss..b.',
    '...bsbbsbbbs.bb.',
    '...lsllslllsbb..',
  ],
  [
    '..b...b.........',
    '..bp.pb.........',
    '..bbbbb.........',
    '..bsbsb.........',
    '..bbpbb.........',
    '...lll..........',
    '...bllbbb.......',
    '...bllbbbb......',
    '...bllbbbbb.....',
    '...bsbbbbsss....',
    '...bsbbsbbbs....',
    '...lsllslllsbbbb',
  ],
  [
    '.b..b...........',
    '.bppb.......bb..',
    '.bbbb........b..',
    '.ebeb........b..',
    '.bpbbbbbbbbbbb..',
    '..llbbbbbbbbbs..',
    '....bbbbbbbbbs..',
    '....lbsssssbbs..',
    '...bs.s....bs...',
    '..ll..l...ll.l..',
  ],
  [
    '.b..b........bb.',
    '.bppb.........b.',
    '.bbbb.........b.',
    '.ebeb.......bb..',
    '.bpbbbbbbbbbbb..',
    '..llbbbbbbbbbs..',
    '....bbbbbbbbbs..',
    '....bbsssssbbs..',
    '.....bs.....bs..',
    '.....ll....ll...',
  ],
];

const DOG: Frames = [
  // asleep: curled on the ground, chin on its paws, tail round to the front
  [
    '................',
    '........bbbbb...',
    '..bbbb.bbbbbbbb.',
    '.bbbssbbbbbbbbb.',
    '.bbbssbbbbbsbbb.',
    'bkkbssbbbbsbbbb.',
    'kbbbbssbbbsbbbs.',
    'lllbbbsssssssss.',
    '.llllbllsbbbbbs.',
  ],
  [
    '........bbbbb...',
    '......bbbbbbbbb.',
    '..bbbbbbbbbbbbb.',
    '.bbbssbbbbbbbbb.',
    '.bbbssbbbbbsbbb.',
    'bkkbssbbbbsbbbb.',
    'kbbbbssbbbsbbbs.',
    'lllbbbsssssssss.',
    '.llllbllsbbbbbs.',
  ],
  [
    '..bbb...........',
    '.bbbss.......b..',
    '.bebss.......b..',
    'ebbbss......bb..',
    '.lllbbbbbbbbbb..',
    '...rbbbbbbbbbs..',
    '....bbbbbbbbbs..',
    '....bbllllbbbs..',
    '...bs.s....bs...',
    '..ll..l...ll.l..',
  ],
  [
    '..bbb...........',
    '.bbbss........b.',
    '.bebss.......b..',
    'ebbbss......bb..',
    '.lllbbbbbbbbbb..',
    '...rbbbbbbbbbs..',
    '....bbbbbbbbbs..',
    '....bbllllbbbs..',
    '.....bs.....bs..',
    '.....ll....ll...',
  ],
];

const CHICKEN: Frames = [
  [
    '...rr...........',
    '...bbr......ss..',
    '..bebb.....sbs..',
    '.yybbb....sbbs..',
    '...rbbbbbbbbbs..',
    '...bbbbbbbbbb...',
    '...bbbsssssbb...',
    '....bbbsssbb....',
    '.....bbbbbb.....',
    '......y..y......',
    '.....yy.yy......',
  ],
  // pecking
  [
    '............ss..',
    '...........sbs..',
    '......bbbbsbbs..',
    '....bbbbbbbbbs..',
    '...bbbbbbbbbb...',
    '..bbbbsssssbb...',
    '.rbbbbbsssbb....',
    'rbebb.bbbbbb....',
    '.bbr..y..y......',
    'yy...yy.yy......',
  ],
  [
    '...rr...........',
    '...bbr......ss..',
    '..bebb.....sbs..',
    '.yybbb....sbbs..',
    '...rbbbbbbbbbs..',
    '...bbbbbbbbbb...',
    '...bbbsssssbb...',
    '....bbbsssbb....',
    '.....bbbbbb.....',
    '....y.....y.....',
    '...yy....yy.....',
  ],
  [
    '..rr............',
    '..bbr.......ss..',
    '.bebb......sbs..',
    'yybbb.....sbbs..',
    '..rbbbbbbbbbbs..',
    '...bbbbbbbbbb...',
    '...bbbsssssbb...',
    '....bbbsssbb....',
    '.....bbbbbb.....',
    '.......yy.......',
    '......yy........',
  ],
];

const MYNAH: Frames = [
  [
    '....kkk.........',
    '...kkkkk........',
    '..kyekkk........',
    '.yykkkkbb.......',
    '....kbbbbbb.....',
    '....bbbsssbb....',
    '....bbbswssskk..',
    '.....bbbbss.kkw.',
    '......bbb.....ww',
    '......y.y.......',
    '.....yy.yy......',
  ],
  [
    '................',
    '....kkk.........',
    '...kkkkk........',
    '..kyekkkb.......',
    '.yykkkbbbbb.....',
    '....kbbsssbb..ww',
    '....bbbswssskkw.',
    '.....bbbbsskk...',
    '......bbb.......',
    '......y.y.......',
    '.....yy.yy......',
  ],
  [
    '....kkk.........',
    '...kkkkk........',
    '..kyekkk........',
    '.yykkkkbb.......',
    '....kbbbbbb.....',
    '....bbbsssbb....',
    '....bbbswssskk..',
    '.....bbbbss.kkw.',
    '......bbb.....ww',
    '....yy....y.....',
    '...yy....yy.....',
  ],
  // a hop, wings lifted
  [
    '....kkk...ss....',
    '...kkkkk.sws....',
    '..kyekkkssw.....',
    '.yykkkkbssw.....',
    '....kbbbssbb....',
    '....bbbbbbbbkk..',
    '.....bbbbbb.kkw.',
    '......bbb.....ww',
    '......yy.yy.....',
    '................',
    '................',
  ],
];

interface Animal { name: string; frames: Frames; legend: Legend; edge?: 'ink' | 'hairBlack' }

export const ANIMALS: readonly Animal[] = [
  { name: 'cat_orange', frames: CAT, legend: { b: 'tangerine', s: 'orange', l: 'cream', e: 'ink', p: 'rose' } },
  { name: 'cat_black', frames: CAT, legend: { b: 'hairBlack', s: 'slate', l: 'slate', e: 'yellow', p: 'rose' } },
  { name: 'cat_white', frames: CAT, legend: { b: 'white', s: 'silver', l: 'mist', e: 'blue', p: 'rose' } },
  { name: 'dog', frames: DOG, legend: { b: 'tan', s: 'wood', l: 'sand', e: 'ink', k: 'ink', r: 'red' } },
  { name: 'chicken', frames: CHICKEN, legend: { b: 'cream', s: 'sand', e: 'ink', r: 'red', y: 'amber' } },
  { name: 'mynah', frames: MYNAH, legend: { b: 'hairBrown', s: 'woodDark', k: 'hairBlack', e: 'ink', w: 'white', y: 'yellow' } },
];

export function animalSheet(): { sheet: Canvas; index: Record<string, { row: number }> } {
  const sheet = new Canvas(ANIMAL_FRAMES * ANIMAL, ANIMALS.length * ANIMAL);
  const index: Record<string, { row: number }> = {};
  ANIMALS.forEach((a, row) => {
    a.frames.forEach((rows, i) => sheet.blit(frame(rows, a.legend, a.edge), i * ANIMAL, row * ANIMAL));
    index[a.name] = { row };
  });
  return { sheet, index };
}
