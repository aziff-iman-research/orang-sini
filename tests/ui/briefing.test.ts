// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import type { Briefing } from '../../src/content/types.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { showBriefing } from '../../src/ui/briefing.ts';
import { $, choose, text } from './dom.ts';

const l = (s: string) => ({ en: `${s} en`, ms: `${s} ms` });
const briefing: Briefing = {
  pages: [
    { id: 'a', title: l('one'), body: [l('first'), l('<b>x</b>')], sources: [] },
    { id: 'b', title: l('two'), body: [l('second')], sources: [{ report: 'orang-kita', printedPage: 6, pdfPage: 7 }] },
  ],
};
let root: HTMLElement;
let done = 0;
beforeEach(() => {
  setLang('en');
  done = 0;
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
  showBriefing(root, briefing, () => { done++; });
});

test('pages forward and back, with sources, and begins from the last', () => {
  expect(text(root, '.briefing h2')).toBe('one en');
  expect($<HTMLButtonElement>(root, 'button.back').disabled).toBe(true);
  expect(root.querySelector('b')).toBeNull();
  choose(root, 'button.next');
  expect(text(root, '.sources')).toContain('Orang Kita: Politics of Acknowledgement and Resentment');
  expect(text(root, '.sources')).toContain('6');
  choose(root, 'button.back');
  choose(root, 'button.next');
  choose(root, 'button.begin');
  expect(done).toBe(1);
  expect(root.querySelector('.briefing')).toBeNull();
});

test('can be skipped from any page, once', () => {
  const skip = $<HTMLButtonElement>(root, 'button.skip');
  skip.click();
  skip.click();
  expect(done).toBe(1);
});

test('follows the language', () => {
  setLang('ms');
  expect(text(root, '.briefing h2')).toBe('one ms');
});
