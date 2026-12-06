import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { buildAssets } from '../../tools/art/build.ts';
import { PALETTE } from '../../tools/art/palette.ts';

const PNGS = ['tiles.png', 'sprites.png', 'portraits.png', 'ui.png', 'animals.png', 'bus.png', 'desk.png', 'postcard.png', 'rooftop.png'];
const GENERATED = [...PNGS, 'atlas.json'];
const PEOPLE = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `townsperson0${n}`),
  ...Array.from({ length: 14 }, (_, n) => `townsperson${n + 10}`),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => `player${n}`),
];
const ASSETS = join(import.meta.dirname, '../../public/assets');

interface Atlas {
  tiles: Record<string, number>;
  sprites: Record<string, { row: number }>;
  portraits: Record<string, number>;
  ui: Record<string, { x: number; y: number; w: number; h: number }>;
  animals: Record<string, { row: number }>;
}

let out = '';
let atlas: Atlas;
const images = new Map<string, PNG>();
const image = (name: string) => images.get(name)!;

beforeAll(() => {
  out = mkdtempSync(join(tmpdir(), 'os-art-'));
  buildAssets(out);
  for (const f of PNGS) images.set(f, PNG.sync.read(readFileSync(join(out, f))));
  atlas = JSON.parse(readFileSync(join(out, 'atlas.json'), 'utf8')) as Atlas;
}, 60_000); // drawing every sheet can pass the default 10 s on a busy machine
afterAll(() => rmSync(out, { recursive: true, force: true }));

/** RGBA bytes of a rectangle, as one string per pixel. */
function crop(png: PNG, x: number, y: number, w: number, h: number): string[] {
  expect(x + w).toBeLessThanOrEqual(png.width);
  expect(y + h).toBeLessThanOrEqual(png.height);
  const px: string[] = [];
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const o = (j * png.width + i) * 4;
      px.push(png.data[o + 3] === 0 ? '.' : png.data.subarray(o, o + 3).toString('hex'));
    }
  }
  return px;
}
const painted = (px: string[]) => px.filter((p) => p !== '.').length;

describe('palette', () => {
  test('has 48 to 64 distinct hex colours', () => {
    expect(PALETTE.length).toBeGreaterThanOrEqual(48);
    expect(PALETTE.length).toBeLessThanOrEqual(64);
    expect(new Set(PALETTE).size).toBe(PALETTE.length);
    for (const c of PALETTE) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });

  test.each(PNGS)('%s uses only palette colours or full transparency', (file) => {
    const allowed = new Set(PALETTE.map((c) => c.slice(1)));
    const { data } = image(file);
    const strays = new Set<string>();
    for (let o = 0; o < data.length; o += 4) {
      if (data[o + 3] === 0) continue;
      const hex = data.subarray(o, o + 3).toString('hex');
      if (data[o + 3] !== 255 || !allowed.has(hex)) strays.add(`${hex}/${data[o + 3]}`);
    }
    expect([...strays]).toEqual([]);
  });
});

describe('tiles', () => {
  const rect = (i: number) => {
    const cols = image('tiles.png').width / 16;
    return crop(image('tiles.png'), (i % cols) * 16, Math.floor(i / cols) * 16, 16, 16);
  };

  test('sheet is a whole number of 16-pixel tiles', () => {
    expect(image('tiles.png').width % 16).toBe(0);
    expect(image('tiles.png').height % 16).toBe(0);
  });

  test('every named tile has its own index and something drawn on it', () => {
    const indices = Object.values(atlas.tiles);
    expect(new Set(indices).size).toBe(indices.length);
    for (const [name, i] of Object.entries(atlas.tiles)) expect(painted(rect(i)), name).toBeGreaterThan(0);
  });

  test('has the ground of the slice as fully opaque tiles', () => {
    for (const name of ['grass', 'road', 'pavement', 'market_ground', 'kerb_n', 'kerb_s']) {
      expect(atlas.tiles, name).toHaveProperty(name);
      expect(painted(rect(atlas.tiles[name]!)), name).toBe(256);
    }
  });

  test('has stall awnings in four different colours', () => {
    const awnings = ['red', 'blue', 'green', 'yellow'].map((c) => rect(atlas.tiles[`awning_${c}_m`]!).join());
    expect(new Set(awnings).size).toBe(4);
  });

  test.each([
    'tree_nw', 'palm_nw', 'lights_h', 'kiosk_sign_l', 'bus_stop_sign', 'bus_0_0',
    'lecture_window', 'noticeboard_l', 'admissions_door_l', 'hostel_door_l', 'kopi_door', 'exit_mat',
  ])('includes %s', (name) => expect(atlas.tiles).toHaveProperty(name));
});

describe('people', () => {
  test('atlas lists exactly the thirty-one characters for sprites and portraits', () => {
    expect(Object.keys(atlas.sprites).sort()).toEqual([...PEOPLE].sort());
    expect(Object.keys(atlas.portraits).sort()).toEqual([...PEOPLE].sort());
  });

  test('sprite sheet is 12 frames of 16x24 per character', () => {
    expect(image('sprites.png').width).toBe(12 * 16);
    expect(image('sprites.png').height).toBe(PEOPLE.length * 24);
    expect(new Set(Object.values(atlas.sprites).map((s) => s.row)).size).toBe(PEOPLE.length);
  });

  test.each(PEOPLE)('%s walks in four directions with three distinct frames each', (key) => {
    const { row } = atlas.sprites[key]!;
    const frames = Array.from({ length: 12 }, (_, c) => crop(image('sprites.png'), c * 16, row * 24, 16, 24));
    for (const f of frames) expect(painted(f)).toBeGreaterThan(100);
    for (let d = 0; d < 4; d++) {
      expect(new Set(frames.slice(d * 3, d * 3 + 3).map((f) => f.join())).size).toBe(3);
    }
    expect(new Set([0, 3, 6, 9].map((c) => frames[c]!.join())).size).toBe(4);
  });

  test('no two characters share a sprite or a portrait', () => {
    const cols = image('portraits.png').width / 48;
    const sprites = PEOPLE.map((k) => crop(image('sprites.png'), 0, atlas.sprites[k]!.row * 24, 16, 24).join());
    const portraits = PEOPLE.map((k) => {
      const i = atlas.portraits[k]!;
      const px = crop(image('portraits.png'), (i % cols) * 48, Math.floor(i / cols) * 48, 48, 48);
      expect(painted(px), k).toBeGreaterThan(700);
      return px.join();
    });
    expect(new Set(sprites).size).toBe(PEOPLE.length);
    expect(new Set(portraits).size).toBe(PEOPLE.length);
  });
});

describe('bus ride', () => {
  test('is a fully painted 240x96 picture', () => {
    expect([image('bus.png').width, image('bus.png').height]).toEqual([240, 96]);
    expect(painted(crop(image('bus.png'), 0, 0, 240, 96))).toBe(240 * 96);
  });
});

describe('story pictures', () => {
  test.each([['desk.png', 240, 96], ['postcard.png', 240, 144], ['rooftop.png', 240, 144]] as const)(
    '%s is a fully painted %ix%i picture',
    (file, w, h) => {
      expect([image(file).width, image(file).height]).toEqual([w, h]);
      expect(painted(crop(image(file), 0, 0, w, h))).toBe(w * h);
    },
  );
});

describe('animals', () => {
  const NAMES = ['cat_orange', 'cat_black', 'cat_white', 'dog', 'chicken', 'mynah'];

  test('sheet is 4 frames of 16x16 per animal, one row each', () => {
    expect(Object.keys(atlas.animals)).toEqual(NAMES);
    expect(Object.values(atlas.animals).map((a) => a.row)).toEqual(NAMES.map((_, i) => i));
    expect([image('animals.png').width, image('animals.png').height]).toEqual([4 * 16, NAMES.length * 16]);
  });

  test.each(NAMES)('%s has two idle and two walking frames, each drawn and distinct', (name) => {
    const { row } = atlas.animals[name]!;
    const frames = [0, 1, 2, 3].map((c) => crop(image('animals.png'), c * 16, row * 16, 16, 16));
    for (const f of frames) expect(painted(f)).toBeGreaterThan(50);
    expect(new Set(frames.map((f) => f.join())).size).toBe(4);
  });
});

describe('interface pieces', () => {
  const piece = (name: string) => {
    const r = atlas.ui[name]!;
    return crop(image('ui.png'), r.x, r.y, r.w, r.h);
  };
  /** The shape of a fill with its colours renamed in order of appearance: what is left without colour. */
  const pattern = (px: string[]) => {
    const seen: string[] = [];
    return px.map((p) => (seen.includes(p) ? seen.indexOf(p) : seen.push(p) - 1)).join();
  };

  test.each(['textbox', 'bar_frame', 'cursor', 'speaker_on', 'speaker_off'])('includes %s', (name) => {
    expect(painted(piece(name))).toBeGreaterThan(0);
  });

  test('each bar fill has its own pattern, readable without colour', () => {
    const fills = ['fill_guard', 'fill_rapport', 'fill_patience'].map((n) => pattern(piece(n)));
    for (const f of fills) expect(new Set(f.split(',')).size).toBeGreaterThan(1);
    expect(new Set(fills).size).toBe(3);
  });
});

describe('committed assets', () => {
  test('LICENSES.md states there are no third-party files and lists every drawn sheet', () => {
    const text = readFileSync(join(ASSETS, 'LICENSES.md'), 'utf8');
    expect(text).toMatch(/no third-party files/i);
    for (const f of GENERATED) expect(text).toContain(f);
  });

  test('the files in public/assets are what the art build writes today', () => {
    for (const f of GENERATED) {
      expect(existsSync(join(ASSETS, f)), `${f} missing: run npm run art`).toBe(true);
      expect(readFileSync(join(ASSETS, f)).equals(readFileSync(join(out, f))), `${f} is stale`).toBe(true);
    }
    expect(readdirSync(ASSETS).filter((f) => !f.startsWith('.')).sort()).toEqual([...GENERATED, 'LICENSES.md'].sort());
  });
});
