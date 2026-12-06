// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { getLang, setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace } from '../../src/state/store.ts';
import { coaching } from '../../src/ui/coach.ts';
import { mountInterviews, openInterview } from '../../src/ui/interviewPanel.ts';
import { $, calm, choose, flush, move, press, tap, text } from './dom.ts';
import { coach, first, gated, script, scripts, second, solo, voices } from './fixtures.ts';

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
const turns = () => [...root.querySelectorAll('.chat .turn')].map((t) => `${t.classList.contains('you') ? 'you' : 'them'}: ${t.querySelector('p')!.textContent}`);
const cue = () => text(root, '.field .cue');
/** The last thing the other person said. */
const reply = () => [...root.querySelectorAll('.chat .turn.them p')].at(-1)!.textContent;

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

  test('opens with the consent exchange, the first line and a field note, each side marked', () => {
    void open();
    expect(turns()).toEqual(['them: opening en', 'you: ask en', 'them: agreed en', 'them: line a en']);
    expect([...root.querySelectorAll('.turn .speaker')].map((e) => e.textContent)).toEqual(['Name solo', 'You', 'Name solo', 'Name solo']);
    expect(cue()).toBe('note a en');
  });

  test('a move adds what the player said, the reply, the next line and what was noticed', () => {
    void open();
    press(root, 'listen');
    expect(turns().slice(4)).toEqual(['you: a I listen en', 'them: a listen en', 'them: line b en']);
    expect(cue()).toBe('note b en');
    expect(text(root, '.field .change')).toBe('They seem a little less guarded.');
    expect(bars()).toEqual(['5/10', '4/10', '6']);
  });

  test('someone who has not moved on is not made to repeat themselves', () => {
    void open();
    press(root, 'share');
    expect(turns().slice(4)).toEqual(['you: a I share en', 'them: a share en']);
    expect(cue()).toBe('note a en');
  });

  test('a screen reader hears what is new, whole, not letter by letter', () => {
    void open();
    // The talk is a log that stays quiet: the line below says each new thing whole.
    expect($(root, '.chat').getAttribute('aria-live')).toBe('off');
    press(root, 'listen');
    expect(text(root, '[aria-live="polite"]')).toContain('a listen en line b en');
    expect(text(root, '[aria-live="polite"]')).toContain('note b en');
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
    expect(turns()).toContain('you: g I borrow en');
    expect(turns()).toContain('them: g voice en');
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
  test('keeps bars, patience and beat; every line already said changes language', () => {
    void open(['first']);
    press(root, 'listen', 'share');
    const before = { bars: bars(), beat: beatShown(), count: turns().length };
    setLang('ms');
    expect({ bars: bars(), beat: beatShown(), count: turns().length }).toEqual(before);
    expect(turns().every((t) => t.endsWith(' ms'))).toBe(true);
    expect(cue()).toBe('note b ms');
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
  test('a won interview shows the last reply, then the real story, then resolves "story"', async () => {
    const done = open();
    win();
    expect(turns().slice(-3)).toEqual(['you: c I probe en', 'them: c probe en', 'them: story en']);
    expect(text(root, '.outcome')).toBe('You collected a voice.');
    expect(root.querySelector('button[data-move]:not([disabled])')).toBeNull();
    choose(root, 'button.finish');
    await expect(done).resolves.toBe('story');
    expect(root.querySelector('.interview')).toBeNull();
  });

  test('a spent patience gives the polite answer and resolves "polite"', async () => {
    const done = open();
    press(root, ...Array<string>(7).fill('share'));
    expect(reply()).toBe('polite en');
    choose(root, 'button.finish');
    await expect(done).resolves.toBe('polite');
  });
});

describe('coaching', () => {
  const shown = () => root.querySelector('.coach')?.getAttribute('data-tip');
  const nextTip = () => choose(root, 'button.tip');

  test('a coached first interview starts with consent and no moves', () => {
    void openInterview(root, solo, script('solo'), [], voices, { coach, coached: true });
    expect(turns()).toEqual(['them: opening en']);
    expect(shown()).toBe('consent');
    expect(root.querySelector('button[data-move]')).toBeNull();
    expect(root.querySelector('.field')).toBeNull();
    choose(root, 'button.consent');
    expect(turns()).toEqual(['them: opening en', 'you: ask en', 'them: agreed en', 'them: line a en']);
  });

  test('walks through the bars and the cue, then each move the first time it is called for', () => {
    void openInterview(root, solo, script('solo'), [], voices, { coach, coached: true });
    choose(root, 'button.consent');
    const seen = [shown()];
    nextTip(); seen.push(shown());
    nextTip(); seen.push(shown());
    expect(root.querySelector('button.tip')).toBeNull();
    press(root, 'listen'); seen.push(shown());
    press(root, 'reassure'); seen.push(shown());
    press(root, 'probe'); seen.push(shown());
    expect(seen).toEqual(['bars', 'cue', 'listen', 'reassure', 'probe', 'won']);
    expect(text(root, '.coach p')).toBe('coach won en');
  });

  test('borrowing a voice is explained when asked for, and goes once the player moves', () => {
    void openInterview(root, solo, script('solo'), ['first'], voices, { coach, teachVoice: true });
    expect(shown()).toBe('voice');
    press(root, 'listen');
    expect(shown()).toBeUndefined();
  });

  test('only a new game is coached, and the voice note is given once', () => {
    expect(coaching(newSave('en'), 0)).toEqual({ coached: true, teachVoice: false });
    expect(coaching({ ...newSave('en'), held: ['first'] }, 1)).toEqual({ coached: false, teachVoice: true });
    expect(coaching({ ...newSave('en'), coached: true, voiceTaught: true }, 2)).toEqual({ coached: false, teachVoice: false });
  });

  test('once an interview ends the player is not coached again', async () => {
    const stop = mountInterviews(root, { voices, scripts, coach });
    window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: 'solo' } }));
    choose(root, 'button.consent');
    nextTip(); nextTip();
    win();
    choose(root, 'button.finish');
    await flush();
    expect(current().coached).toBe(true);
    stop();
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

describe('what is kept if the page goes before the talk is closed', () => {
  let stop: () => void;
  let won = 0;
  const heard = () => { won++; };
  beforeEach(() => {
    won = 0;
    window.addEventListener('os:voice', heard);
    stop = mountInterviews(root, { voices, scripts, coach });
  });
  afterEach(() => { stop(); window.removeEventListener('os:voice', heard); });
  const meet = (voiceId: string) => window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId } }));
  const learned = () => { while (root.querySelector('button.consent, button.tip')) choose(root, 'button.consent, button.tip'); };
  const reload = () => { document.body.innerHTML = ''; };

  test('a voice is kept the moment it is won', () => {
    meet('solo');
    learned();
    win();
    expect(root.querySelector('button.finish')).not.toBeNull();
    expect(current().held).toEqual(['solo']);
    expect(current().coached).toBe(true);
    expect(won).toBe(1);
    reload();
  });

  test('a polite end is recorded the moment it is reached', () => {
    replace({ ...newSave('en'), held: ['first'] });
    meet('solo');
    learned();
    for (let i = 0; i < 7; i++) { learned(); press(root, 'share'); }
    expect(root.querySelector('button.finish')).not.toBeNull();
    expect(current().attempted).toEqual({ solo: 1 });
    reload();
  });
});

describe('thanking someone before a word is tried', () => {
  let stop: () => void;
  beforeEach(() => { stop = mountInterviews(root, { voices, scripts, coach }); });
  afterEach(() => stop());
  const meet = (voiceId: string) => window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId } }));

  test('leaves the first lesson to be given', async () => {
    meet('solo');
    choose(root, 'button.leave');
    await flush();
    expect(current().coached).toBeUndefined();
    meet('solo');
    expect(root.querySelector('button.consent')).not.toBeNull();
  });

  test('leaves the lesson on borrowing a voice to be given', async () => {
    replace({ ...newSave('en'), coached: true, held: ['first'] });
    meet('solo');
    choose(root, 'button.leave');
    await flush();
    expect(current().voiceTaught).toBeUndefined();
    meet('solo');
    expect($(root, '.coach').getAttribute('data-tip')).toBe('voice');
  });
});

describe('a second tap in the same place', () => {
  test('does not skip the next note', async () => {
    void openInterview(root, solo, script('solo'), [], voices, { coach, coached: true });
    const tip = () => $(root, '.coach').getAttribute('data-tip');
    choose(root, 'button.consent');
    const before = tip();
    await calm();
    tap(root, 'button.tip');
    const after = tip();
    tap(root, 'button.tip');
    expect(after).not.toBe(before);
    expect(tip()).toBe(after);
  });

  test('does not close the voice list it opened', () => {
    void open(['first']);
    tap(root, 'button[data-move="voice"]');
    tap(root, '.menu button.back');
    expect(root.querySelector('.menu.choosing')).not.toBeNull();
  });
});

test('someone is not left resting when the only other person cannot yet be won', () => {
  const stop = mountInterviews(root, { voices: [voices[1]!, voices[2]!], scripts });
  replace({ ...newSave('en'), attempted: { first: 0 } });
  window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: 'first' } }));
  expect(root.querySelector('.interview')).not.toBeNull();
  stop();
});
