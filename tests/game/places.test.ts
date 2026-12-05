import { describe, expect, test } from 'vitest';
import { bounds, doorAt, route, targetBeside, type Target } from '../../src/game/places.ts';

const open = Array.from({ length: 3 }, () => [false, false, false]);
const door = { map: 'slice', x: 1, y: 1, to: { map: 'in', x: 0, y: 0, facing: 'up' as const } };

describe('doors', () => {
  test('are found where they stand', () => {
    expect(doorAt([door], { x: 1, y: 1 })).toBe(door);
    expect(doorAt([door], { x: 0, y: 1 })).toBeUndefined();
  });
  test('are walked into only on purpose', () => {
    const past = route(open, [], [door], { x: 0, y: 1 }, { x: 2, y: 1 })!;
    expect(past.some((p) => p.x === 1 && p.y === 1)).toBe(false);
    expect(route(open, [], [door], { x: 0, y: 1 }, { x: 1, y: 1 })).toEqual([{ x: 1, y: 1 }]);
  });
});

describe('the action button', () => {
  const t = (kind: Target['kind'], x: number, y: number): Target => ({ kind, id: kind, x, y });
  const all = [t('animal', 1, 0), t('thing', 2, 1), t('person', 0, 1)];
  test('means what is faced', () => expect(targetBeside(all, { x: 1, y: 1 }, 'right')?.kind).toBe('thing'));
  test('an animal that has wandered into view does not take the turn from a person beside', () =>
    expect(targetBeside(all, { x: 1, y: 1 }, 'up')?.kind).toBe('person'));
  test('an animal alone is still met', () => expect(targetBeside([all[0]!], { x: 1, y: 1 }, 'down')?.kind).toBe('animal'));
  test('otherwise someone beside, before something', () => expect(targetBeside(all, { x: 1, y: 1 }, 'down')?.kind).toBe('person'));
  test('means nothing with nothing near', () => expect(targetBeside(all, { x: 9, y: 9 }, 'down')).toBeUndefined());
});

test('a room smaller than the window is centred; a larger one is not moved', () => {
  expect(bounds(240, 160)).toEqual({ start: 0, size: 240 });
  expect(bounds(240, 240)).toEqual({ start: 0, size: 240 });
  expect(bounds(160, 194)).toEqual({ start: -17, size: 194 });
});
