import { expect, test } from 'vitest';
import { isLamp, spriteTint, tileTint, WHITE } from '../../src/game/light.ts';

const lum = (c: number) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;

test('before the report only the night market sits in its evening', () => {
  expect(tileTint('slice', 4, 4, false)).toBe(WHITE);
  expect(tileTint('kopitiam', 4, 4, false)).toBe(WHITE);
  expect(tileTint('slice', 20, 23, false)).not.toBe(WHITE);
  expect(spriteTint('slice', 4, 4, false)).toBe(WHITE);
});

test('after it, night falls everywhere, and the market stays the brighter place', () => {
  for (const [map, x, y] of [['slice', 4, 4], ['kopitiam', 4, 4], ['hostel', 4, 4], ['admissions', 4, 4]] as const) {
    expect(lum(tileTint(map, x, y, true))).toBeLessThan(lum(WHITE));
    expect(lum(spriteTint(map, x, y, true))).toBeLessThan(lum(WHITE));
    // People stay easier to see than the ground they stand on.
    expect(lum(spriteTint(map, x, y, true))).toBeGreaterThan(lum(tileTint(map, x, y, true)));
  }
  expect(lum(tileTint('slice', 20, 23, true))).toBeGreaterThan(lum(tileTint('slice', 4, 4, true)));
  // Indoors there are lights on.
  expect(lum(tileTint('kopitiam', 4, 4, true))).toBeGreaterThan(lum(tileTint('slice', 4, 4, true)));
});

test('an indoor window shows a dark sky, while lamps and lit panes keep shining', () => {
  expect(lum(tileTint('kopitiam', 3, 1, true, 'window_kopi_nw'))).toBeLessThan(lum(tileTint('kopitiam', 3, 1, true)));
  expect(tileTint('kopitiam', 3, 1, false, 'window_kopi_nw')).toBe(WHITE);
  for (const name of ['lamp_top', 'lecture_window', 'ticket_window_l', 'desk_window']) {
    expect(tileTint('slice', 4, 4, true, name)).toBe(WHITE);
    expect(isLamp(name)).toBe(true);
  }
  expect(isLamp('window_hostel_sw')).toBe(false);
  expect(isLamp(undefined)).toBe(false);
});
