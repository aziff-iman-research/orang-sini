// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import { applyMove, replyTo, startInterview } from '../../src/interview/engine.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { openInterview } from '../../src/ui/interviewPanel.ts';
import { showFrom } from '../../src/ui/transcript.ts';
import { $, choose, press, text } from './dom.ts';
import { scripts, voices } from './interviewFixture.ts';

let root: HTMLElement;
beforeEach(() => {
  setLang('en');
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});
const script = scripts;

test('the wrong voice is turned down in its own words; the right one is not', () => {
  const st = { ...startInterview(script), beat: 1 };
  expect(replyTo(script, st, 'voice', 'solo').en).toBe('not that one');
  expect(applyMove(script, st, 'voice', 'solo').lastLine.en).toBe('not that one');
  expect(replyTo(script, st, 'voice', 'first').en).toBe('b voice en');
});

test('a missed approach tried again at once gets the "again" line, until the talk moves on', () => {
  const once = applyMove(script, startInterview(script), 'share');
  expect(once.lastLine.en).toBe('a share en');
  const twice = applyMove(script, once, 'share');
  expect(twice.lastLine.en).toBe('said that already');
  expect(applyMove(script, twice, 'listen').tried).toEqual([]);
});

test('tapping five times in a hurry spends one turn', () => {
  void openInterview(root, voices[0]!, script, [], voices);
  const patience = () => text(root, '[data-bar="patience"] .bar-value');
  const before = Number(patience());
  for (let i = 0; i < 5; i++) {
    $(root, '[data-move="share"]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: i + 1 }));
  }
  expect(Number(patience())).toBe(before - 1);
});

test('leaving before any move costs nothing; after one it is a polite ending', async () => {
  const fresh = openInterview(root, voices[0]!, script, [], voices);
  choose(root, '.interview .leave');
  expect(await fresh).toBe('left');
  const tried = openInterview(root, voices[0]!, script, [], voices);
  press(root, 'share');
  $(root, '.interview').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(await tried).toBe('polite');
  expect(root.querySelector('.interview')).toBeNull();
});

test('a short box shows the line being answered rather than the start of the exchange', () => {
  const list = document.createElement('div');
  const turns = [0, 100, 200].map((top) => {
    const el = list.appendChild(document.createElement('div'));
    Object.defineProperties(el, { offsetTop: { value: top }, offsetHeight: { value: 90 } });
    return el;
  });
  Object.defineProperty(list, 'clientHeight', { value: 120, configurable: true });
  showFrom(list, turns[0]);
  expect(list.scrollTop).toBe(174);
  Object.defineProperty(list, 'clientHeight', { value: 400, configurable: true });
  showFrom(list, turns[1]);
  expect(list.scrollTop).toBe(96);
});
