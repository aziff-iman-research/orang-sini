// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test } from 'vitest';
import { unlock } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { replace, update } from '../../src/state/store.ts';
import { mountChatter } from '../../src/ui/chatter.ts';
import { openEnd } from '../../src/ui/story/end.ts';
import { mountExtras } from '../../src/ui/story/extras.ts';
import { $, choose, text } from './dom.ts';
import { extras } from './extrasFixture.ts';
import { story } from './storyFixture.ts';

const l = (s: string) => ({ en: s, ms: `${s} ms` });
const animals = ['a-cat-x', 'a-dog'];
const townsfolk = { people: {}, things: {}, animals: { 'a-cat-x': { line: l('purr') }, 'a-dog': { line: l('woof') } } };

let root: HTMLElement;
const stops: (() => void)[] = [];
beforeEach(() => {
  setLang('en');
  replace(newSave('en'));
  for (const reason of ['friend', 'meet', 'end']) unlock(reason);
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
  stops.push(mountExtras(root, { extras, townsfolk, animals }));
  stops.push(mountChatter(root, { townsfolk, citations: [], thoughts: extras.thoughts, animals }));
});
afterEach(() => {
  for (let i = 0; i < 4; i++) root.querySelector<HTMLButtonElement>('.dialog .close')?.click();
  for (const stop of stops.splice(0)) stop();
});
const pat = (id: string) => window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: 'animal', id } }));
const hint = () => root.querySelector('.chatter.animal .friend-hint')?.textContent ?? null;

test('each animal says how many have been patted and what patting them all brings', () => {
  pat('a-cat-x');
  expect(hint()).toContain('1 of 2');
  expect(hint()).toContain('orange cat');
  expect(hint()).toContain('report');
  choose(root, '.dialog .close');
  pat('a-dog');
  expect(hint()).toContain('All 2');
  expect(hint()).toContain('report');
});

test('after the report the count goes on, and there is nothing left to hint once all are patted', () => {
  update({ finished: true, petted: ['told'] });
  pat('a-cat-x');
  expect(hint()).toContain('1 of 2');
  choose(root, '.dialog .close');
  pat('a-dog');
  expect(hint()).toBeNull();
});

const open = () => openEnd(root, story, extras, { town: () => {}, title: () => {} }, animals);

test('the end screen says what is still to find: the night, the roof and the cat', () => {
  update({ finished: true, petted: ['a-dog', 'told'] });
  open();
  const still = text(root, '.the-end .still');
  expect(still).toContain('Night');
  expect(still).toContain('roof');
  expect(still).toContain('1 of 2');
});

test('with every animal patted, the end screen says the cat is coming', () => {
  setLang('ms');
  update({ finished: true, petted: [...animals] });
  open();
  expect(text(root, '.the-end .still')).toContain('Anda sudah usap kesemua 2 haiwan');
});
