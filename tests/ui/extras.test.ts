// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test } from 'vitest';
import { isLocked, unlock } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace, update } from '../../src/state/store.ts';
import { mountChatter } from '../../src/ui/chatter.ts';
import { mountHud } from '../../src/ui/hud.ts';
import { mountInterviews } from '../../src/ui/interviewPanel.ts';
import { mountExtras } from '../../src/ui/story/extras.ts';
import { $, choose, flush, text } from './dom.ts';
import { extras } from './extrasFixture.ts';
import { voices } from './fixtures.ts';

const l = (s: string) => ({ en: s, ms: `${s} ms` });
const person = (name: string) => ({ name: l(name), lines: [{ text: l(`${name} chats`) }] });
const townsfolk = { people: { g: person('Seller'), a: person('Ana'), b: person('Bee') }, things: {}, animals: { x: { line: l('purr') }, y: { line: l('woof') } } };

let root: HTMLElement;
const stops: (() => void)[] = [];
beforeEach(() => {
  setLang('en');
  replace(newSave('en'));
  for (const reason of ['friend', 'meet', 'end']) unlock(reason);
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
  stops.push(mountExtras(root, { extras, townsfolk, animals: ['x', 'y'] }));
  stops.push(mountChatter(root, { townsfolk, citations: [], thoughts: extras.thoughts }));
});
afterEach(() => {
  for (let i = 0; i < 4; i++) root.querySelector<HTMLButtonElement>('.dialog .close, .story .down')?.click();
  for (const stop of stops.splice(0)) stop();
});
const look = (kind: string, id: string) => window.dispatchEvent(new CustomEvent('os:look', { detail: { kind, id } }));
const close = () => choose(root, '.dialog .close');

test('an everyday thing gets a thought, and the stairs wait for the report', () => {
  look('thought', 'o-bus');
  expect(text(root, '.chatter.thought .thinking')).toBe('a bus');
  close();
  look('thought', 'o-stairs');
  expect(text(root, '.chatter.thought')).toContain('later');
  close();
  update({ finished: true });
  look('thought', 'o-stairs');
  expect(text(root, '.rooftop')).toContain('lights below');
  expect(root.querySelector('.chatter')).toBeNull();
});

test('the satay errand runs from asking to thanks, only after the report', () => {
  look('person', 'g');
  expect(text(root, '.chatter')).toContain('Seller chats');
  close();
  update({ finished: true });
  look('person', 'a');
  expect(text(root, '.chatter')).toContain('Ana chats');
  close();
  look('person', 'g');
  choose(root, '.errand .accept');
  look('person', 'g');
  expect(text(root, '.errand')).toContain('Ana, Bee');
  close();
  for (const [id, line] of [['a', 'mine, thanks'], ['b', 'at last']]) {
    look('person', id!);
    expect(text(root, '.errand')).toContain(line!);
    close();
  }
  look('person', 'g');
  expect(text(root, '.errand')).toContain('thank you');
  close();
  look('person', 'g');
  expect(text(root, '.errand')).toContain('anytime');
});

test('patting every animal earns a friend, announced once, after the report', () => {
  look('animal', 'x');
  close();
  look('animal', 'y');
  close();
  expect(current().petted).toEqual(['x', 'y']);
  expect(root.querySelector('.friend')).toBeNull();
  update({ finished: true });
  window.dispatchEvent(new CustomEvent('os:interview-closed'));
  expect(text(root, '.friend')).toContain('a cat follows');
  expect(isLocked()).toBe(true);
  close();
  window.dispatchEvent(new CustomEvent('os:interview-closed'));
  expect(root.querySelector('.friend')).toBeNull();
});

test('after the report someone already heard says goodbye before their card', async () => {
  stops.push(mountInterviews(root, { voices, scripts: [{ voiceId: 'solo' } as never], goodbyes: extras.goodbyes }));
  update({ held: ['solo'] });
  const meet = () => window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: 'solo' } }));
  meet();
  expect(root.querySelector('.goodbye')).toBeNull();
  close();
  await flush();
  update({ finished: true });
  meet();
  expect(text(root, '.goodbye')).toBe('bye now');
});

test('once the story is over the controls offer a way to end it', () => {
  let ended = 0;
  stops.push(mountHud(root, { voices, touch: false, brief: () => {}, end: () => { ended++; }, farewell: extras.farewell }));
  expect($(root, '.end-game').hidden).toBe(true);
  update({ finished: true });
  window.dispatchEvent(new CustomEvent('os:interview-closed'));
  expect($(root, '.end-game').hidden).toBe(false);
  expect($(root, '.read-briefing').hidden).toBe(true);
  expect(text(root, '#hud .hint')).toBe('say goodbye');
  choose(root, '.end-game');
  expect(ended).toBe(1);
});
