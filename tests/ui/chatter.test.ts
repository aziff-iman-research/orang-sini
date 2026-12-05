// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Citation, Townsfolk } from '../../src/content/types.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { mountChatter } from '../../src/ui/chatter.ts';
import { $, choose, text } from './dom.ts';

const l = (s: string) => ({ en: `${s} en`, ms: `${s} ms` });
const townsfolk: Townsfolk = {
  people: { p: { name: l('someone'), lines: [{ text: l('hello') }, { text: l('<b>finding</b>'), cite: 'c' }] } },
  things: { t: { title: l('notice'), body: [{ text: l('read me') }] } },
  animals: { a: { line: l('meow') } },
};
const citations: Citation[] = [{ id: 'c', report: 'orang-kita', section: 'S', printedPage: 42, pdfPage: 43, hard: false }];

let root: HTMLElement;
let stop = () => {};
let closed = 0;
const count = () => { closed++; };
beforeEach(() => {
  setLang('en');
  closed = 0;
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
  window.addEventListener('os:interview-closed', count);
  stop = mountChatter(root, { townsfolk, citations });
});
afterEach(() => { stop(); window.removeEventListener('os:interview-closed', count); });
const look = (kind: string, id: string) => window.dispatchEvent(new CustomEvent('os:look', { detail: { kind, id } }));

test('a passer-by speaks, and only the finding shows a source, as text', () => {
  look('person', 'p');
  expect(text(root, '.chatter h2')).toBe('someone en');
  expect(root.querySelectorAll('.said')).toHaveLength(2);
  expect(root.querySelectorAll('.said .source')).toHaveLength(1);
  expect(text(root, '.said.cited .source')).toContain('Orang Kita: Politics of Acknowledgement and Resentment, p. 42');
  expect(root.querySelector('b')).toBeNull();
  setLang('ms');
  expect(text(root, '.chatter h2')).toBe('someone ms');
  choose(root, '.chatter button.close');
  expect(closed).toBe(1);
});

test('things and animals can be looked at, one at a time', () => {
  look('thing', 't');
  look('animal', 'a');
  expect(root.querySelectorAll('.chatter')).toHaveLength(1);
  choose(root, '.chatter button.close');
  look('animal', 'a');
  expect(text(root, '.chatter')).toContain('meow en');
});

test('something with nothing to say does not hold the player', () => {
  look('thing', 'missing');
  expect(root.querySelector('.chatter')).toBeNull();
  expect(closed).toBe(1);
});

test('an animal is titled by its kind', () => {
  stop();
  stop = mountChatter(root, { townsfolk: { ...townsfolk, animals: { 'a-cat-x': { line: l('purr') } } }, citations });
  look('animal', 'a-cat-x');
  expect(text(root, '.chatter h2')).toBe('A cat');
});
