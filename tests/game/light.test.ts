import { expect, test } from 'vitest';
import { isLamp, spriteTint, tileTint, unlit, WHITE } from '../../src/game/light.ts';

const lum = (c: number) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;

test('before the report only the night market sits in its evening', () => {
  expect(tileTint('slice', 4, 4, false)).toBe(WHITE);
  expect(tileTint('kopitiam', 4, 4, false)).toBe(WHITE);
  expect(tileTint('slice', 20, 23, false)).not.toBe(WHITE);
  expect(spriteTint('slice', 4, 4, false)).toBe(WHITE);
});

test('after it, night falls outside, and the market stays the brightest place out of doors', () => {
  expect(lum(tileTint('slice', 4, 12, true))).toBeLessThan(lum(WHITE) * 0.6);
  expect(lum(spriteTint('slice', 4, 12, true))).toBeGreaterThan(lum(tileTint('slice', 4, 12, true)));
  expect(lum(tileTint('slice', 20, 23, true))).toBeGreaterThan(lum(tileTint('slice', 4, 12, true)));
});

test('the kopitiam and the hostel have their lights on', () => {
  for (const map of ['kopitiam', 'hostel'] as const) {
    expect(lum(tileTint(map, 4, 4, true))).toBeGreaterThan(lum(WHITE) * 0.9);
    expect(spriteTint(map, 4, 4, true)).toBe(WHITE);
    expect(unlit(map, 4, 4)).toBe(false);
  }
});

test('the office has shut for the night, inside and out', () => {
  expect(lum(tileTint('admissions', 4, 4, true))).toBeLessThan(lum(WHITE) * 0.6);
  expect(lum(spriteTint('admissions', 4, 4, true))).toBeGreaterThan(lum(tileTint('admissions', 4, 4, true)));
  expect(tileTint('admissions', 6, 3, true, 'desk_window')).not.toBe(WHITE);
  // Its front on the campus, and its door.
  expect(unlit('slice', 11, 5)).toBe(true);
  expect(unlit('slice', 12, 6)).toBe(true);
  expect(tileTint('slice', 11, 5, true, 'lecture_window')).not.toBe(WHITE);
  // The hostel front and the west block keep their lights.
  expect(unlit('slice', 30, 6)).toBe(false);
  expect(tileTint('slice', 3, 5, true, 'lecture_window')).toBe(WHITE);
  expect(tileTint('admissions', 4, 4, false)).toBe(WHITE);
});

test('an indoor window shows a dark sky, while lamps and lit panes keep shining', () => {
  expect(lum(tileTint('kopitiam', 3, 1, true, 'window_kopi_nw'))).toBeLessThan(lum(tileTint('kopitiam', 3, 1, true)) * 0.6);
  expect(tileTint('kopitiam', 3, 1, false, 'window_kopi_nw')).toBe(WHITE);
  for (const name of ['lamp_top', 'lecture_window', 'ticket_window_l', 'desk_window']) {
    expect(tileTint('slice', 4, 12, true, name)).toBe(WHITE);
    expect(isLamp(name)).toBe(true);
  }
  expect(isLamp('window_hostel_sw')).toBe(false);
  expect(isLamp(undefined)).toBe(false);
});
