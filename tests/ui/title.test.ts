// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { getLang, setLang } from '../../src/i18n/i18n.ts';
import { load, newSave, save, SAVE_KEY, type SaveData } from '../../src/state/save.ts';
import { showTitle } from '../../src/ui/title.ts';
import { $, choose, text } from './dom.ts';

let root: HTMLElement;
let began: SaveData[] = [];
beforeEach(() => {
  setLang('en');
  localStorage.clear();
  began = [];
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});
const open = () => showTitle(root, { storage: localStorage, begin: (d) => began.push(d) });
const type = (value: string) => {
  const input = $<HTMLInputElement>(root, 'input[name="fieldworker"]');
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const saved = (more: Partial<SaveData> = {}) => save(localStorage, { ...newSave('en'), held: ['ch-wrong-logo'], name: 'Aina', ...more });

describe('first visit', () => {
  test('offers language, name, eight looks and Start, with no Continue', () => {
    open();
    expect(root.querySelectorAll('button[data-lang]')).toHaveLength(2);
    expect(root.querySelector('input[name="fieldworker"]')).not.toBeNull();
    expect(root.querySelectorAll('button[data-look]')).toHaveLength(8);
    expect(text(root, 'button.start')).toBe('Start');
    expect(root.querySelector('button.continue')).toBeNull();
  });

  test('a name is shown as text, never as markup', () => {
    open();
    type('<img src=x>');
    expect(root.querySelector('img')).toBeNull();
    expect(text(root, '.name-preview')).toBe('img src=x');
    choose(root, 'button.start');
    expect(root.querySelector('img')).toBeNull();
    expect(began[0]!.name).toBe('img src=x');
  });

  test('a long or empty name is trimmed or replaced', () => {
    open();
    type('Abdullah bin Ahmad');
    expect(text(root, '.name-preview')).toBe('Abdullah bin');
    type('   ');
    expect(text(root, '.name-preview')).toBe('Fieldworker');
  });

  test('choosing a language relabels the screen and keeps what was typed', () => {
    open();
    type('Mei');
    choose(root, 'button[data-lang="ms"]');
    expect(getLang()).toBe('ms');
    expect(text(root, 'button.start')).toBe('Mula');
    expect($<HTMLInputElement>(root, 'input[name="fieldworker"]').value).toBe('Mei');
  });

  test('Start begins a new game with the choices made, and leaves the screen', () => {
    open();
    choose(root, 'button[data-lang="ms"]');
    choose(root, 'button[data-look="2"]');
    expect($(root, 'button[data-look="2"]').getAttribute('aria-pressed')).toBe('true');
    choose(root, 'button.start');
    expect(began).toEqual([{ ...newSave('ms'), look: 2 }]);
    expect(root.querySelector('.title')).toBeNull();
  });

  test('a corrupt save counts as a first visit', () => {
    localStorage.setItem(SAVE_KEY, 'not json');
    open();
    expect(root.querySelector('button.continue')).toBeNull();
    expect(root.querySelector('button.start')).not.toBeNull();
  });
});

describe('coming back', () => {
  test('Continue is offered and carries on from the save, in its language', () => {
    saved({ lang: 'ms' });
    open();
    expect(getLang()).toBe('ms');
    expect(text(root, '.title .name-preview')).toBe('Aina');
    choose(root, 'button.continue');
    expect(began[0]!.held).toEqual(['ch-wrong-logo']);
  });

  test('Start again erases the save only after a yes', () => {
    saved();
    open();
    choose(root, 'button.again');
    expect(localStorage.getItem(SAVE_KEY)).not.toBeNull();
    choose(root, 'button.erase-no');
    expect(load(localStorage)!.held).toEqual(['ch-wrong-logo']);
    choose(root, 'button.again');
    choose(root, 'button.erase-yes');
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(root.querySelector('button.continue')).toBeNull();
    expect(root.querySelector('button.start')).not.toBeNull();
  });

  test('a stored name with markup in it stays text', () => {
    saved({ name: '<img src=x>' });
    open();
    expect(root.querySelector('img')).toBeNull();
  });
});
