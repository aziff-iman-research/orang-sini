// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import { newSave, SAVE_KEY } from '../../src/state/save.ts';
import { current, replace, storage } from '../../src/state/store.ts';

beforeEach(() => { storage.clear(); replace(newSave('en')); });

/** What another tab of this game does: writes the save, and the browser tells this tab. */
const elsewhere = (change: object, key = SAVE_KEY) => {
  storage.setItem(SAVE_KEY, JSON.stringify({ ...newSave('en'), ...change }));
  window.dispatchEvent(new StorageEvent('storage', { key, storageArea: storage }));
};

test('a save written in another tab is taken up here, not written over', () => {
  elsewhere({ held: ['ch-wrong-logo'] });
  expect(current().held).toEqual(['ch-wrong-logo']);
});

test('news of anything else in storage is ignored', () => {
  elsewhere({ held: ['ch-wrong-logo'] }, 'something-else');
  expect(current().held).toEqual([]);
});

test('a save that cannot be read leaves this tab as it was', () => {
  storage.setItem(SAVE_KEY, 'not json');
  window.dispatchEvent(new StorageEvent('storage', { key: SAVE_KEY, storageArea: storage }));
  expect(current().name).toBe('Fieldworker');
});
