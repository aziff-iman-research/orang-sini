// How the town is lit. The night market sits in its own evening from the start; once the report is in, night
// has fallen outside, with lamps and lit panes shining and the market still the brightest place out of doors.
// Indoors the lights are on, except in the office, which has shut for the day.
import type { MapId } from './places.ts';

export const WHITE = 0xffffff;
const MARKET = { x0: 14, y0: 19, x1: 39, y1: 28 };
const DUSK = 0xb4a4de, DUSK_EDGE = 0xd8cfee;
const NIGHT = 0x6f6cab, NIGHT_SPRITE = 0xaaa6da;
const INDOORS = 0xfff0da;
/** The office's front on the campus. */
const OFFICE = { x0: 10, y0: 3, x1: 16, y1: 6 };
/** A pane that showed daylight now shows the sky outside. */
const PANE = 0x4a4688;
const LIT = ['lamp_top', 'lecture_window', 'ticket_window', 'desk_window'];

export const inMarket = (map: MapId, x: number, y: number): boolean =>
  map === 'slice' && x >= MARKET.x0 && x <= MARKET.x1 && y >= MARKET.y0 && y <= MARKET.y1;

const marketEdge = (x: number, y: number): boolean => x === MARKET.x0 || y === MARKET.y0;

/** Tiles that give light after dark. */
export const isLamp = (name: string | undefined): boolean => !!name && LIT.some((l) => name.startsWith(l));

/** Where no light is left on after dark. */
export const unlit = (map: MapId, x: number, y: number): boolean =>
  map === 'admissions' || (map === 'slice' && x >= OFFICE.x0 && x <= OFFICE.x1 && y >= OFFICE.y0 && y <= OFFICE.y1);

export function tileTint(map: MapId, x: number, y: number, night: boolean, name?: string): number {
  if (night && isLamp(name) && !unlit(map, x, y)) return WHITE;
  if (night && name?.startsWith('window_')) return PANE;
  if (inMarket(map, x, y)) return marketEdge(x, y) ? DUSK_EDGE : DUSK;
  if (!night) return WHITE;
  return map === 'slice' || unlit(map, x, y) ? NIGHT : INDOORS;
}

/** People and animals are kept a step lighter than the ground, so they stay easy to find. */
export function spriteTint(map: MapId, x: number, y: number, night: boolean): number {
  if (inMarket(map, x, y)) return DUSK_EDGE;
  if (!night) return WHITE;
  return map === 'slice' || unlit(map, x, y) ? NIGHT_SPRITE : WHITE;
}
