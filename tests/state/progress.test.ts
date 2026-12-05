import { expect, test } from 'vitest';
import type { Voice } from '../../src/content/types.ts';
import { addVoice, isResting, pairComplete, showsAlone } from '../../src/state/progress.ts';

const voice = (hard: boolean, pairId: string | null) => ({ id: 'a', hard, pairId }) as Voice;

test('addVoice appends in order without duplicates and without mutating', () => {
  const held = Object.freeze(['a']) as string[];
  expect(addVoice(held, 'b')).toEqual(['a', 'b']);
  expect(addVoice(['b', 'a'], 'b')).toEqual(['b', 'a']);
  expect(held).toEqual(['a']);
});

test('a pair is complete once the paired voice is held', () => {
  expect(pairComplete(['a'], voice(true, 'b'))).toBe(false);
  expect(pairComplete(['a', 'b'], voice(true, 'b'))).toBe(true);
  expect(pairComplete(['a', 'b'], voice(false, null))).toBe(false);
});

test('a hard voice shows alone only until its pair is held', () => {
  expect(showsAlone(['a'], voice(true, 'b'))).toBe(true);
  expect(showsAlone(['a', 'b'], voice(true, 'b'))).toBe(false);
  expect(showsAlone(['a'], voice(false, 'b'))).toBe(false);
});

const ALL = ['a', 'b', 'c'];

test('a voice that answered politely rests until another voice is held', () => {
  expect(isResting('b', ['a'], { b: 1 }, ALL)).toBe(true);
  expect(isResting('b', ['a', 'c'], { b: 1 }, ALL)).toBe(false);
  expect(isResting('c', ['a'], { b: 1 }, ALL)).toBe(false);
});

test('nobody rests when that would leave no one to talk to', () => {
  expect(isResting('b', ['a'], { b: 1, c: 1 }, ALL)).toBe(false);
  expect(isResting('c', ['a'], { b: 1, c: 1 }, ALL)).toBe(false);
  expect(isResting('c', ['a', 'b'], { c: 2 }, ALL)).toBe(false);
  expect(isResting('a', [], { a: 0, b: 0, c: 0 }, ALL)).toBe(false);
});
