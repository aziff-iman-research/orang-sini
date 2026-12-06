import { beforeEach, describe, expect, it, test } from 'vitest';
import { clear, load, newSave, sanitiseName, save, SAVE_KEY } from '../../src/state/save.ts';

// A plain in-memory Storage: Node 25's own localStorage global shadows jsdom's and does not work.
function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => { items.set(k, String(v)); },
    removeItem: (k) => { items.delete(k); },
    clear: () => items.clear(),
  };
}

let storage: Storage;
beforeEach(() => { storage = memoryStorage(); });

const good = () => ({
  ...newSave('en'), name: 'Ali', held: ['v1'], attempted: { v2: 1 }, pos: { map: 'slice', x: 3, y: 4 },
});

test('a new save is silent and empty', () => {
  expect(newSave('ms')).toMatchObject({
    version: 1, name: 'Penyelidik', look: 0, lang: 'ms', sound: false, held: [], attempted: {},
  });
});

test('save then load round-trips', () => {
  for (const data of [newSave('ms'), good()]) {
    save(storage, data);
    expect(load(storage)).toEqual(data);
  }
});

test('load returns null when nothing is stored', () => {
  expect(load(storage)).toBeNull();
});

test.each([
  ['not JSON', 'not json'],
  ['an empty object', '{}'],
  ['null', 'null'],
  ['a list', '[]'],
  ['another version', JSON.stringify({ ...good(), version: 99 })],
  ['held not a list', JSON.stringify({ ...good(), held: 'v1' })],
  ['held not all text', JSON.stringify({ ...good(), held: [1] })],
  ['a missing name', JSON.stringify({ ...good(), name: undefined })],
  ['an unknown language', JSON.stringify({ ...good(), lang: 'fr' })],
  ['a look that is not a number', JSON.stringify({ ...good(), look: 'x' })],
  ['sound not true or false', JSON.stringify({ ...good(), sound: 'yes' })],
  ['attempted as a list', JSON.stringify({ ...good(), attempted: [] })],
  ['attempted not numbers', JSON.stringify({ ...good(), attempted: { v: 'x' } })],
  ['no position', JSON.stringify({ ...good(), pos: null })],
  ['a broken position', JSON.stringify({ ...good(), pos: { map: 'slice', x: null, y: 1 } })],
])('load returns null for %s', (_label, raw) => {
  storage.setItem(SAVE_KEY, raw);
  expect(load(storage)).toBeNull();
});

test('storage that refuses access never throws', () => {
  const refuse = () => { throw new Error('denied'); };
  const refusing = { getItem: refuse, setItem: refuse, removeItem: refuse } as unknown as Storage;
  expect(load(refusing)).toBeNull();
  expect(() => save(refusing, good())).not.toThrow();
  expect(() => clear(refusing)).not.toThrow();
});

test('clear removes only the save', () => {
  storage.setItem('other', '1');
  save(storage, good());
  clear(storage);
  expect(load(storage)).toBeNull();
  expect(storage.getItem('other')).toBe('1');
});

test('an empty name falls back to the default', () => {
  expect(sanitiseName('  ', 'en')).toBe('Fieldworker');
  expect(sanitiseName('', 'ms')).toBe('Penyelidik');
  expect(sanitiseName('<>', 'en')).toBe('Fieldworker');
  expect(sanitiseName('​‮', 'en')).toBe('Fieldworker');
});

test('a long name is cut to 12 characters and trimmed', () => {
  expect(sanitiseName('Abdullah bin Ahmad', 'en')).toBe('Abdullah bin');
  expect(sanitiseName('  Siti Aminah x', 'en')).toBe('Siti Aminah');
});

test('angle brackets and control characters are removed', () => {
  expect(sanitiseName('<b>Ali</b>', 'en')).toBe('bAli/b');
  expect(sanitiseName('Ali\n\u0000Bo', 'en')).toBe('Ali Bo');
});

test('emoji are counted as whole code points', () => {
  const name = sanitiseName('😀'.repeat(20), 'en');
  expect(Array.from(name)).toHaveLength(12);
  expect(name).toBe('😀'.repeat(12));
});

test('a save from before the briefing and coaching still loads', () => {
  const old = JSON.stringify({ version: 1, name: 'A', look: 0, lang: 'en', sound: false, held: ['x'], attempted: {}, pos: { map: 'slice', x: 1, y: 1 } });
  expect(load({ getItem: () => old } as unknown as Storage)?.held).toEqual(['x']);
});

test.each(['briefed', 'coached', 'voiceTaught'])('%s, when present, must be true or false', (key) => {
  const good = JSON.stringify({ ...newSave('en'), [key]: true });
  const bad = JSON.stringify({ ...newSave('en'), [key]: 'yes' });
  expect(load({ getItem: () => good } as unknown as Storage)).not.toBeNull();
  expect(load({ getItem: () => bad } as unknown as Storage)).toBeNull();
});

describe('story fields', () => {
  const kept = (extra: object) => {
    const storage = { getItem: () => JSON.stringify({ ...newSave('en'), ...extra }) } as unknown as Storage;
    return load(storage);
  };
  it('loads a save with and without them', () => {
    expect(kept({})).not.toBeNull();
    expect(kept({ met: true, finished: false, read: 2, themes: { a: ['work'] } })).not.toBeNull();
  });
  it('rejects broken themes', () => expect(kept({ themes: { a: 'work' } })).toBeNull());
});

test('a save loaded for play has no voice twice and a name that can be shown', () => {
  storage.setItem(SAVE_KEY, JSON.stringify({ ...good(), held: ['a', 'b', 'a', 'a'], name: `<b>${'x'.repeat(5000)}` }));
  const loaded = load(storage)!;
  expect(loaded.held).toEqual(['a', 'b']);
  expect(loaded.name).toBe('bxxxxxxxxxxx');
  storage.setItem(SAVE_KEY, JSON.stringify({ ...good(), lang: 'ms', name: '<>' }));
  expect(load(storage)!.name).toBe('Penyelidik');
});
