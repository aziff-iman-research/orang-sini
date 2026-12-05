/** The hostel lobby: noticeboard, stairs up to the rooms, a sofa corner and the canteen tables. */
import { one, room, row, tall, window } from './room.ts';
import type { Layout, Stamp } from './slice.layout.ts';

/** A long table with a bench along each side. */
const canteen = (x: number, y: number): Stamp[] => [
  row(x, y - 1, 'form_l', 'form_m', 'form_r'),
  row(x, y, 'long_table_l', 'long_table_m', 'long_table_r'),
  row(x, y + 1, 'form_l', 'form_m', 'form_r'),
];

export const layout: Layout = room({
  theme: 'hostel',
  floor: 'floor_hostel',
  wall: [
    window('hostel', 2),
    { x: 5, rows: [['lobby_board_top'], ['lobby_board_bottom']] },
    window('hostel', 7),
    { x: 11, rows: [['stairs_nw', 'stairs_ne'], ['stairs_w', 'stairs_e']] },
  ],
  exits: [6, 7],
  spawnX: 7,
  furniture: [
    row(11, 2, 'stairs_sw', 'stairs_se'),
    // the sofa corner
    row(1, 3, 'sofa_l', 'sofa_m', 'sofa_r'),
    one('low_table', 2, 5),
    one('pot_plant', 4, 2),
    ...canteen(2, 8),
    ...canteen(9, 7),
    tall(13, 4, 'snack_top', 'snack_bottom'),
    one('pot_plant', 13, 10),
    one('bin', 13, 6),
  ],
});
