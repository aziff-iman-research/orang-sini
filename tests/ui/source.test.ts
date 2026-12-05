// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isLocked, listenToKeyboard, lock, takeAction, unlock } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { openDialog } from '../../src/ui/dialog.ts';
import { h } from '../../src/ui/dom.ts';
import { reveal, sourceList } from '../../src/ui/source.ts';
import { $, choose, text } from './dom.ts';

let root: HTMLElement;
listenToKeyboard(window);
beforeEach(() => {
  setLang('en');
  unlock('meet');
  takeAction();
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});
afterEach(() => { document.querySelector<HTMLButtonElement>('.close')?.click(); });

const press = (target: EventTarget = document.body, repeat = false) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, repeat }));
const open = () => {
  lock('meet');
  return openDialog(root, { className: 'chatter', title: () => 'T', body: () => [h('p', {}, 'x')], onClose: () => unlock('meet') });
};

describe('source button', () => {
  it('keeps the report and page shut until pressed', () => {
    root.append(reveal([sourceList([{ report: 'orang-kita', printedPage: 6, pdfPage: 7 }])]));
    expect($(root, '.source').hidden).toBe(true);
    choose(root, '.source-toggle');
    expect($(root, '.source').hidden).toBe(false);
    expect($(root, '.source-toggle').getAttribute('aria-expanded')).toBe('true');
    expect(text(root, '.source')).toContain('Orang Kita: Politics of Acknowledgement and Resentment, p. 6');
  });
});

describe('space on a sheet', () => {
  it('closes it without asking the town to talk', () => {
    open();
    press();
    expect(root.querySelector('.dialog')).toBeNull();
    expect(isLocked()).toBe(false);
    expect(takeAction()).toBe(false);
  });
  it('ignores a key held down', () => {
    open();
    press(document.body, true);
    expect(root.querySelector('.dialog')).not.toBeNull();
  });
  it('leaves a focused button alone', () => {
    open();
    press($(root, 'button.lang'));
    expect(root.querySelector('.dialog')).not.toBeNull();
  });
  it('pages a long sheet before closing it', () => {
    open();
    const body = $(root, '.dialog-body');
    Object.defineProperties(body, { scrollHeight: { value: 500 }, clientHeight: { value: 100 } });
    press();
    expect(root.querySelector('.dialog')).not.toBeNull();
    expect(body.scrollTop).toBeGreaterThan(0);
    body.scrollTop = 400;
    press();
    expect(root.querySelector('.dialog')).toBeNull();
  });
});

describe('town findings', () => {
  it('stand on a labelled card; town talk does not', async () => {
    const { openLook } = await import('../../src/ui/chatter.ts');
    const l = (s: string) => ({ en: s, ms: s });
    openLook(root, { kind: 'thing', id: 't' }, {
      townsfolk: { people: {}, animals: {}, things: { t: { title: l('T'), body: [{ text: l('talk') }, { text: l('found'), cite: 'c' }] } } },
      citations: [{ id: 'c', report: 'orang-kita', section: 'S', printedPage: 4, pdfPage: 5, hard: false }],
    }, () => {});
    expect(root.querySelectorAll('.finding')).toHaveLength(1);
    expect(text(root, '.finding .finding-label')).toBe('Study finding, retold');
    expect($(root, '.finding .source').hidden).toBe(true);
  });
});
