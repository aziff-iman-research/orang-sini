// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { isLocked, takeAction, takeDir } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace, update } from '../../src/state/store.ts';
import { mountHud } from '../../src/ui/hud.ts';
import { $, choose, text } from './dom.ts';
import { voices } from './fixtures.ts';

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
