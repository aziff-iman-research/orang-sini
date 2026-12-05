// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { getLang, setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace } from '../../src/state/store.ts';
import { mountInterviews, openInterview } from '../../src/ui/interviewPanel.ts';
import { $, choose, flush, move, press, text } from './dom.ts';
import { first, gated, script, scripts, second, solo, voices } from './fixtures.ts';

let root: HTMLElement;
beforeEach(() => {
  setLang('en');
  replace(newSave('en'));
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});

const open = (held: string[] = [], s = script('solo'), v = solo) => openInterview(root, v, s, held, voices);
const bars = () => ['guard', 'rapport', 'patience'].map((b) => text(root, `[data-bar="${b}"] .bar-value`));
const beatShown = () => $(root, '.interview').getAttribute('data-beat');
const win = () => press(root, 'listen', 'reassure', 'probe');

describe('what the panel shows', () => {
  test('name, place, portrait, five moves and a language toggle', () => {
    void open();
    expect(text(root, '.who-name')).toBe('Name solo');
    expect(text(root, '.who-place')).toBe('place solo en');
    expect($(root, '.portrait').getAttribute('aria-label')).toBe('Name solo');
    expect([...root.querySelectorAll('button[data-move]')].map((b) => b.textContent)).toEqual(
      ['Listen', 'Probe', 'Share', 'Reassure', 'Use a voice']);
    expect(text(root, 'button.lang')).toBe('BM | EN');
  });

  test('three labelled bars, each with a text value and its own pattern', () => {
    void open();
    expect([...root.querySelectorAll('.bar-label')].map((e) => e.textContent)).toEqual(['Guarded', 'Rapport', 'Patience']);
    expect(bars()).toEqual(['6/10', '2/10', '7']);
    expect([...root.querySelectorAll('.bar-fill')].map((e) => e.getAttribute('data-pattern'))).toEqual(['guard', 'rapport', 'patience']);
  });

  test('the opening is followed by the first line that carries a tell', () => {
    void open();
    expect(text(root, '.reply')).toBe('opening en');
    expect(text(root, '.tell')).toBe('line a en');
  });

  test('after a move: the reply, then the current line', () => {
    void open();
    press(root, 'listen');
    expect(text(root, '.reply')).toBe('a listen en');
    expect(text(root, '.tell')).toBe('line b en');
    expect(bars()).toEqual(['5/10', '4/10', '6']);
  });

  test('a screen reader hears each new line whole, not letter by letter', () => {
    void open();
    expect($(root, '.speech').hasAttribute('aria-live')).toBe(false);
    press(root, 'listen');
    expect(text(root, '[aria-live="polite"]')).toBe('a listen en line b en');
  });

  test('moves are real buttons', () => {
    void open();
    for (const b of root.querySelectorAll('[data-move]')) expect(b.tagName).toBe('BUTTON');
  });
});

describe('use a voice', () => {
  test('is disabled with an empty notebook', () => {
    void open([]);
    expect(move(root, 'voice').disabled).toBe(true);
  });

  test('offers the voices held, and the right one opens a gated beat', () => {
    void open(['solo', 'first'], gated, second);
    press(root, 'voice');
    expect([...root.querySelectorAll('button[data-voice]')].map((b) => b.getAttribute('data-voice'))).toEqual(['solo', 'first']);
    choose(root, 'button[data-voice="first"]');
    expect(beatShown()).toBe('1');
    expect(text(root, '.reply')).toBe('g voice en');
    expect(root.querySelector('button[data-voice]')).toBeNull();
  });

  test('can be backed out of without spending patience', () => {
    void open(['first'], gated, second);
    press(root, 'voice');
    choose(root, 'button.back');
    expect(bars()[2]).toBe('7');
    expect(root.querySelector('button[data-voice]')).toBeNull();
  });
});

describe('changing language mid-interview', () => {
  test('keeps bars, patience and beat; only the language changes', () => {
    void open(['first']);
    press(root, 'listen', 'share');
    const before = { bars: bars(), beat: beatShown() };
    expect(text(root, '.reply')).toBe('b share en');
    setLang('ms');
    expect({ bars: bars(), beat: beatShown() }).toEqual(before);
    expect(text(root, '.reply')).toBe('b share ms');
    expect(text(root, '.tell')).toBe('line b ms');
    expect(move(root, 'listen').textContent).toBe('Dengar');
    expect(move(root, 'voice').textContent).toBe('Guna suara');
  });

  test('the toggle switches the language and back', () => {
    void open();
    choose(root, 'button.lang');
    expect(getLang()).toBe('ms');
    choose(root, 'button.lang');
    expect(getLang()).toBe('en');
  });
});

describe('the end of an interview', () => {
  test('a won interview shows the real story, then resolves "story"', async () => {
    const done = open();
    win();
    expect(text(root, '.reply')).toBe('story en');
    expect(text(root, '.outcome')).toBe('You collected a voice.');
    expect(root.querySelector('button[data-move]:not([disabled])')).toBeNull();
    choose(root, 'button.finish');
    await expect(done).resolves.toBe('story');
    expect(root.querySelector('.interview')).toBeNull();
  });

  test('a spent patience gives the polite answer and resolves "polite"', async () => {
    const done = open();
    press(root, ...Array<string>(7).fill('share'));
    expect(text(root, '.reply')).toBe('polite en');
    choose(root, 'button.finish');
    await expect(done).resolves.toBe('polite');
  });
});

describe('meeting people', () => {
  let stop: () => void;
  let closed = 0;
  const count = () => { closed++; };
  beforeEach(() => {
    closed = 0;
    window.addEventListener('os:interview-closed', count);
    stop = mountInterviews(root, { voices, scripts });
  });
  afterEach(() => {
    stop();
    window.removeEventListener('os:interview-closed', count);
  });
  const meet = (voiceId: string) => window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId } }));
  const loseTo = async () => {
    press(root, ...Array<string>(7).fill('share'));
    choose(root, 'button.finish');
    await flush();
  };

  test('a story adds the voice to the save, shows its card, then lets the town move again', async () => {
    meet('solo');
    win();
    choose(root, 'button.finish');
    await flush();
    expect(current().held).toEqual(['solo']);
    expect(text(root, '.card blockquote')).toBe(solo.quote);
    expect(closed).toBe(0);
    choose(root, 'button.close');
    await flush();
    expect(closed).toBe(1);
  });

  test('a polite end records the attempt and gives no voice', async () => {
    replace({ ...newSave('en'), held: ['first'] });
    meet('solo');
    await loseTo();
    expect(current().held).toEqual(['first']);
    expect(current().attempted).toEqual({ solo: 1 });
    expect(closed).toBe(1);
  });

  test('no retry until another voice has been collected', async () => {
    meet('solo');
    await loseTo();
    meet('solo');
    expect(root.querySelector('.interview')).toBeNull();
    expect(text(root, '.notice')).toContain('Come back after you have heard someone else.');
    choose(root, 'button.close');
    await flush();
    expect(closed).toBe(2);
    replace({ ...current(), held: ['first'] });
    meet('solo');
    expect(root.querySelector('.interview')).not.toBeNull();
  });

  test('meeting someone already heard shows their card again', async () => {
    replace({ ...newSave('en'), held: ['first'] });
    meet('first');
    expect(root.querySelector('.interview')).toBeNull();
    expect(text(root, '.card blockquote')).toBe(first.quote);
  });

  test('completing a pair shows both side by side', async () => {
    replace({ ...newSave('en'), held: ['first'] });
    meet('second');
    press(root, 'voice');
    choose(root, 'button[data-voice="first"]');
    press(root, 'listen');
    choose(root, 'button.finish');
    await flush();
    expect(root.querySelectorAll('.pair .card')).toHaveLength(2);
  });

  test('a language change while the card is up redraws it', async () => {
    replace({ ...newSave('en'), held: ['first'] });
    meet('first');
    setLang('ms');
    expect(text(root, '.card .who-place')).toBe('place first ms');
  });
});
