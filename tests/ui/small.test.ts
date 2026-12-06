// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { replace } from '../../src/state/store.ts';
import { openDialog, langToggle } from '../../src/ui/dialog.ts';
import { holdFocus } from '../../src/ui/focus.ts';
import { openInterview } from '../../src/ui/interviewPanel.ts';
import { mountHud } from '../../src/ui/hud.ts';
import { openSheet } from '../../src/ui/story/sheet.ts';
import { armSound } from '../../src/ui/sound.ts';
import { button } from '../../src/ui/dom.ts';
import { $, choose } from './dom.ts';
import { script, solo, voices } from './fixtures.ts';

let root: HTMLElement;
beforeEach(() => {
  setLang('en');
  replace(newSave('en'));
  document.body.innerHTML = '<button id="before">before</button><div id="overlay"></div>';
  root = $(document, '#overlay');
});
const tab = (el: Element, shiftKey = false) => {
  const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e.defaultPrevented;
};
/** Focus as the keyboard puts it (jsdom, like a browser, calls focus after a key press keyboard focus). */
const focusByKey = (el: HTMLElement) => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' })); el.focus(); };
const focusByMouse = (el: HTMLElement) => { window.dispatchEvent(new MouseEvent('mousedown')); el.focus(); };
const space = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));

describe('Space', () => {
  test('closes only the sheet on top when two are up', () => {
    const closed: string[] = [];
    openDialog(root, { className: 'one', title: () => 'one', body: () => [], onClose: () => closed.push('one') });
    openDialog(root, { className: 'two', title: () => 'two', body: () => [], onClose: () => closed.push('two') });
    space();
    expect(closed).toEqual(['two']);
    space();
    expect(closed).toEqual(['two', 'one']);
  });
});

describe('focus inside a sheet', () => {
  test('goes round the sheet instead of out of it', () => {
    openDialog(root, { className: 'x', title: () => 'x', body: () => [button('mid', 'mid', () => {})] });
    const dialog = $(root, '.dialog');
    const buttons = [...dialog.querySelectorAll<HTMLElement>('button')];
    buttons.at(-1)!.focus();
    expect(tab(buttons.at(-1)!)).toBe(true);
    expect(document.activeElement).toBe(buttons[0]);
    expect(tab(buttons[0]!, true)).toBe(true);
    expect(document.activeElement).toBe(buttons.at(-1));
    buttons[1]!.focus();
    expect(tab(buttons[1]!)).toBe(false);
  });

  test('goes back to where it was when the sheet is put away', () => {
    focusByKey($(document, '#before'));
    openDialog(root, { className: 'x', title: () => 'x', body: () => [] });
    expect(document.activeElement).not.toBe($(document, '#before'));
    choose(root, '.dialog button.close');
    expect(document.activeElement).toBe($(document, '#before'));
  });

  test('is not given back to a button that was clicked with a mouse: Space would press it again', () => {
    focusByMouse($(document, '#before'));
    openDialog(root, { className: 'x', title: () => 'x', body: () => [] });
    choose(root, '.dialog button.close');
    expect(document.activeElement).not.toBe($(document, '#before'));
  });

  test('is held on a story sheet too, and given back on closing it', () => {
    focusByKey($(document, '#before'));
    const sheet = openSheet(root, 'x', () => ({ title: 't', body: [], buttons: [button('a', 'a', () => {}), button('b', 'b', () => {})] }));
    const last = $<HTMLElement>(root, 'footer button:last-child');
    last.focus();
    expect(tab(last)).toBe(true);
    sheet.close();
    expect(document.activeElement).toBe($(document, '#before'));
  });

  test('is held on the interview, and given back when it ends', async () => {
    focusByKey($(document, '#before'));
    const done = openInterview(root, solo, script('solo'), [], voices);
    const panel = $(root, '.interview');
    const last = [...panel.querySelectorAll<HTMLElement>('button:not([disabled])')].at(-1)!;
    last.focus();
    expect(tab(last)).toBe(true);
    choose(root, 'button.leave');
    await done;
    expect(document.activeElement).toBe($(document, '#before'));
  });

  test('holdFocus lets go of a sheet that is no longer there, and of a hidden button', () => {
    const el = document.createElement('div');
    el.innerHTML = '<button id="a">a</button><button id="b" hidden>b</button>';
    root.append(el);
    const release = holdFocus(el);
    $<HTMLElement>(el, '#a').focus();
    expect(tab($(el, '#a'))).toBe(true);
    expect(document.activeElement).toBe($(el, '#a'));
    el.remove();
    release();
    expect(document.activeElement).not.toBeNull();
  });
});

describe('names read aloud begin with what is written on the button', () => {
  test('the language switch', () => {
    const label = langToggle().getAttribute('aria-label')!;
    expect(label.startsWith('BM | EN')).toBe(true);
    expect(label).toContain('Tukar ke Bahasa Malaysia');
    setLang('ms');
    const ms = langToggle().getAttribute('aria-label')!;
    expect(ms.startsWith('BM | EN')).toBe(true);
    expect(ms).toContain('Switch to English');
  });

  test('Leave on an interview', () => {
    void openInterview(root, solo, script('solo'), [], voices);
    expect($(root, 'button.leave').getAttribute('aria-label')).toBe('Leave: thank them and go');
    setLang('ms');
    expect($(root, 'button.leave').getAttribute('aria-label')!.startsWith('Beredar')).toBe(true);
  });

  test('the talk, the sheet text and the controls have names', () => {
    void openInterview(root, solo, script('solo'), [], voices);
    expect($(root, '.chat').getAttribute('role')).toBe('log');
    expect($(root, '.chat').getAttribute('aria-label')).toBe('Name solo');
    document.body.innerHTML = '<div id="overlay"></div>';
    root = $(document, '#overlay');
    openDialog(root, { className: 'x', title: () => 'A title', body: () => [] });
    expect($(root, '.dialog-body').getAttribute('aria-label')).toBe('A title');
    const stop = mountHud(root, { voices, touch: false });
    expect($(root, '#hud').getAttribute('aria-label')).toBe('Controls');
    setLang('ms');
    expect($(root, '#hud').getAttribute('aria-label')).toBe('Kawalan');
    stop();
  });
});

describe('sound that was left on', () => {
  let made = 0, resumed = 0;
  beforeEach(() => {
    made = 0; resumed = 0;
    vi.stubGlobal('AudioContext', class { state = 'suspended'; constructor() { made++; } resume() { resumed++; return Promise.resolve(); } });
  });
  afterEach(() => vi.unstubAllGlobals());

  test('is started by the first tap or key, which a phone counts as the player\'s own', () => {
    replace({ ...newSave('en'), sound: true });
    const stop = armSound();
    window.dispatchEvent(new Event('pointerdown'));
    expect(made).toBe(1);
    expect(resumed).toBeGreaterThan(0);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(made).toBe(1);
    stop();
  });

  test('is left alone while sound is off', () => {
    const stop = armSound();
    window.dispatchEvent(new Event('pointerdown'));
    expect(made).toBe(0);
    stop();
  });
});
