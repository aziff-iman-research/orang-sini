// @vitest-environment jsdom
import { beforeAll, beforeEach, expect, test } from 'vitest';
import { isLocked, listenToKeyboard, takeDir, unlock } from '../../src/game/control.ts';

beforeAll(() => listenToKeyboard());
beforeEach(() => { unlock('x'); takeDir(); });
const key = (type: 'keydown' | 'keyup', init: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init }));

test('an arrow held walks until it is let go', () => {
  key('keydown', { key: 'ArrowUp' });
  expect(takeDir()).toBe('up');
  expect(takeDir()).toBe('up');
  key('keyup', { key: 'ArrowUp' });
  expect(takeDir()).toBeNull();
  expect(isLocked()).toBe(false);
});

// macOS sends no key-up for a key let go while Cmd is down, so the arrow would be held for good.
test('pressing Cmd (or any modifier) lets go of every key held', () => {
  for (const modifier of ['Meta', 'Control', 'Alt']) {
    key('keydown', { key: 'ArrowLeft' });
    key('keydown', { key: modifier, metaKey: modifier === 'Meta', ctrlKey: modifier === 'Control', altKey: modifier === 'Alt' });
    expect(takeDir(), modifier).toBeNull();
  }
});

test('a key let go while Cmd is down is not left held either', () => {
  key('keydown', { key: 'ArrowRight' });
  key('keyup', { key: 'ArrowRight', metaKey: true });
  expect(takeDir()).toBeNull();
});
