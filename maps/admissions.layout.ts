/** The admissions office: a long counter with one open window, queue chairs and a leaflet rack. */
import { one, room, row, window } from './room.ts';
import type { Layout } from './slice.layout.ts';

export const layout: Layout = room({
  theme: 'office',
  floor: 'floor_office',
  wall: [
    { x: 1, rows: [['wall_office_top'], ['cabinet_top']] },
    window('office', 2),
    { x: 6, rows: [['hatch_nw', 'hatch_n', 'hatch_ne'], ['hatch_sw', 'hatch_s', 'hatch_se']] },
    { x: 4, rows: [['board_office_top'], ['board_office_bottom']] },
    window('office', 10),
    { x: 13, rows: [['wall_office_top'], ['cabinet_top']] },
  ],
  exits: [6, 7],
  spawnX: 7,
  furniture: [
    // behind the counter
    one('cabinet_bottom', 1, 2), one('cabinet_bottom', 13, 2),
    row(1, 3, 'desk', 'desk_files', 'desk', 'desk_screen', 'desk', 'desk', 'desk_window', 'desk', 'desk', 'desk_screen', 'desk', 'desk_files', 'desk'),
    // the queue
    one('queue_post', 5, 5), one('queue_post', 9, 5), one('queue_post', 5, 7), one('queue_post', 9, 7),
    row(2, 6, 'queue_chair', 'queue_chair', 'queue_chair'),
    row(2, 8, 'queue_chair', 'queue_chair', 'queue_chair'),
    row(10, 8, 'queue_chair', 'queue_chair'),
    one('pamphlet_rack', 13, 6),
    one('number_machine', 10, 5),
    one('pot_plant', 1, 4), one('pot_plant', 1, 10), one('pot_plant', 13, 10),
  ],
});
