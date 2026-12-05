// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { isLocked, takeAction, takeDir } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace, update } from '../../src/state/store.ts';
import { mountHud } from '../../src/ui/hud.ts';
import { $, choose, text } from './dom.ts';
import { voices } from './fixtures.ts';
import type { Story } from '../../src/content/types.ts';

let root: HTMLElement;
let stop = () => {};
beforeEach(() => {
  setLang('en');
  replace(newSave('en'));
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});
afterEach(() => stop());
const mount = (touch = false) => { stop = mountHud(root, { voices, touch }); };

describe('controls bar', () => {
  test('counts the voices held and keeps count after an interview', () => {
    mount();
    expect(text(root, '.notebook-button .count')).toBe('0');
    update({ held: ['solo', 'gone'] });
    window.dispatchEvent(new CustomEvent('os:interview-closed'));
    expect(text(root, '.notebook-button .count')).toBe('1');
  });

  test('opens the notebook and holds the player still while it is open', () => {
    mount();
    choose(root, '.notebook-button');
    expect(root.querySelector('.notebook')).not.toBeNull();
    expect(isLocked()).toBe(true);
    choose(root, '.notebook button.close');
    expect(isLocked()).toBe(false);
  });

  test('sound starts off and the choice is saved', () => {
    mount();
    expect($(root, '.sound').getAttribute('aria-pressed')).toBe('false');
    choose(root, '.sound');
    expect(current().sound).toBe(true);
    expect($(root, '.sound').getAttribute('aria-pressed')).toBe('true');
  });

  test('switches language and relabels itself', () => {
    mount();
    choose(root, '#hud button.lang');
    expect(text(root, '.notebook-button')).toContain('Buku nota');
  });

  test('a touch device gets a pad and an action button', () => {
    mount(true);
    takeDir(); takeAction();
    choose(root, 'button[data-dir="left"]');
    expect(takeDir()).toBe('left');
    choose(root, 'button.act');
    expect(takeAction()).toBe(true);
  });

  test('without touch there is no pad', () => {
    mount(false);
    expect(root.querySelector('[data-dir]')).toBeNull();
  });
});

test('the goal line follows the story', () => {
  const l = (s: string) => ({ en: s, ms: s });
  const story = { hints: { [voices[0]!.id]: l('first'), [voices[1]!.id]: l('second') } } as unknown as Story;
  stop = mountHud(root, { voices, touch: false, story });
  const goal = () => text(root, '#hud .hint');
  const after = (change: Parameters<typeof update>[0]) => {
    update(change);
    window.dispatchEvent(new CustomEvent('os:interview-closed'));
    return goal();
  };
  expect(goal()).toContain('contact');
  expect(after({ met: true })).toBe('first');
  expect(after({ held: [voices[0]!.id] })).toBe('second');
  expect(after({ finished: true })).toContain('Report written');
});

test('the briefing can be read again, but not while something else holds the player', () => {
  let asked = 0;
  stop = mountHud(root, { voices, touch: false, brief: () => { asked++; } });
  choose(root, '.read-briefing');
  expect(asked).toBe(1);
  choose(root, '.notebook-button');
  choose(root, '.read-briefing');
  expect(asked).toBe(1);
  choose(root, '.notebook button.close');
});
