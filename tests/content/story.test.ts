import { describe, expect, it } from 'vitest';
import { validateContent } from '../../src/content/validate.ts';
import type { Story, World, Townsfolk, Voice } from '../../src/content/types.ts';

const w = { en: 'a', ms: 'b' };
const screen = { title: w, body: [w], sources: [] };
const story = (over: Partial<Story> = {}): Story => ({
  advert: { ...screen, apply: w },
  hiring: { opening: w, questions: [{ ask: w, replies: [{ says: w, answer: w }, { says: w, answer: w }] }], closing: w },
  bus: screen,
  lead: { name: w, portrait: 'x' },
  contact: { name: w, portrait: 'x', arrival: [w], waiting: w, ready: w, after: w },
  hints: {},
  messages: [{ after: 1, body: [w], sources: [] }],
  themes: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: w })),
  writeup: { ...screen, pick: w, filed: w },
  report: { title: w, intro: w, shared: w, apart: w },
  ending: { lines: [w] },
  ...over,
});
const check = (s: Story, voices: Voice[] = [], world?: World, townsfolk?: Townsfolk) =>
  validateContent({ voices, interviews: [], town: { name: w, npcs: [] }, bible: [], story: s, world, townsfolk })
    .filter((p) => /story|person|stall/.test(p));

describe('story content', () => {
  it('passes when every line is in both languages', () => expect(check(story())).toEqual([]));
  it('fails on a missing translation', () =>
    expect(check(story({ ending: { lines: [{ en: 'a', ms: '' }] } }))).toEqual(['story ending: lines[0].ms is empty']));
  it('needs a hint for every voice and no others', () => {
    const voice = { id: 'v1', character: { name: 'N', place: w, blurb: w }, framing: w } as unknown as Voice;
    expect(check(story({ hints: { zz: w } }), [voice])).toEqual(
      expect.arrayContaining(['story hints: v1.en is empty', 'story hints: zz names no voice']));
  });
  it('lets the contact stand without townsfolk words, but no finding behind a counter', () => {
    const at = { map: 'slice', x: 1, y: 1, facing: 'down' as const, sprite: 's' };
    const world: World = { doors: [], things: [], animals: [], people: [{ id: 'p-contact', ...at }, { id: 'v-1', ...at, behind: true }] };
    const townsfolk: Townsfolk = { things: {}, animals: {}, people: { 'v-1': { name: w, lines: [{ text: w, cite: 'q' }] } } };
    expect(check(story(), [], world, townsfolk)).toEqual(
      expect.arrayContaining(['person v-1: a stall holder carries no study finding']));
    expect(check(story(), [], world, townsfolk).join()).not.toContain('p-contact');
  });
});
