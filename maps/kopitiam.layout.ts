/** The kopitiam: a drinks counter under the menu board, marble tables and wooden stools. */
import { one, room, row, tall, window } from './room.ts';
import type { Layout, Stamp } from './slice.layout.ts';

/** A round table with a stool on each side that is asked for. */
const table = (x: number, y: number, top: string, stools: 'both' | 'right' = 'both'): Stamp[] =>
  [one(top, x, y), one('wood_stool', x + 1, y), ...(stools === 'both' ? [one('wood_stool', x - 1, y)] : [])];

export const layout: Layout = room({
  theme: 'kopi',
  floor: 'floor_kopi',
  wall: [
    { x: 1, rows: [['cupshelf_top'], ['cupshelf_bottom']] },
    { x: 2, rows: [['menu_nw', 'menu_n', 'menu_ne'], ['menu_sw', 'menu_s', 'menu_se']] },
    { x: 5, rows: [['cupshelf_top'], ['cupshelf_bottom']] },
    { x: 7, rows: [['clock_top'], ['clock_bottom']] },
    window('kopi', 9),
    { x: 12, rows: [['festival_top'], ['festival_bottom']] },
  ],
  exits: [7],
  spawnX: 7,
  furniture: [
    // the drinks counter, with room behind it
    row(1, 3, 'bar_urn', 'bar_cups', 'bar_plain', 'bar_jars', 'bar_end'),
    tall(13, 2, 'cooler_top', 'cooler_bottom'),
    one('bottle_crate', 13, 4),
    ...table(10, 4, 'marble_table_cups'),
    ...table(7, 8, 'marble_table'),
    one('pot_plant', 8, 2),
    ...table(3, 6, 'marble_table_paper'),
    ...table(11, 7, 'marble_table_cups'),
    // the quiet table, away in the corner
    ...table(2, 9, 'marble_table_note', 'right'),
    one('pot_plant', 13, 10),
  ],
});
