// The content that ships, checked as a whole: the other validator tests use made-up fixtures.
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { validateRoot } from '../../src/content/validate.ts';
import { SAVE_KEY } from '../../src/state/save.ts';

test('the content in this repository is valid', async () => {
  expect(await validateRoot(fileURLToPath(new URL('../..', import.meta.url)))).toEqual([]);
});

// Renaming it would orphan every save already on a player's device.
test('the save is kept under the name players already have', () => expect(SAVE_KEY).toBe('orang-sini-save'));
