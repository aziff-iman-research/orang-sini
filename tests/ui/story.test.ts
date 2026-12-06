// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Briefing, Story } from '../../src/content/types.ts';
import { isLocked, unlock } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace, update } from '../../src/state/store.ts';
import { mountChatter } from '../../src/ui/chatter.ts';
import { mountStory, nextHint } from '../../src/ui/story/mount.ts';
import { showPrologue } from '../../src/ui/story/prologue.ts';
import { $, calm, choose, flush, tap, text } from './dom.ts';
import { extras } from './extrasFixture.ts';
import { scripts, voices } from './fixtures.ts';
import { l, screen, story } from './storyFixture.ts';

const briefing: Briefing = { pages: [{ id: 'a', title: l('brief'), body: [l('rules')], sources: [] }] };

let root: HTMLElement;
const stops: (() => void)[] = [];
beforeEach(() => {
  setLang('en');
  replace(newSave('en'));
  for (const lock of ['message', 'meet', 'briefing']) unlock(lock);
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});
afterEach(() => { for (const stop of stops.splice(0)) stop(); });

describe('the way to town', () => {
  const begin = () => { let done = 0; showPrologue(root, story, briefing, () => { done++; }); return () => done; };

  test('advert, hiring chat, briefing, bus, in that order; either reply is hired', () => {
    for (const reply of [0, 1]) {
      document.body.innerHTML = '<div id="overlay"></div>';
      root = $(document, '#overlay');
      const done = begin();
      expect(text(root, '.story h2')).toBe('advert');
      choose(root, '.story .next');
      for (const _ of [1, 2]) root.querySelectorAll<HTMLButtonElement>('.story .reply')[reply]!.click();
      expect(text(root, '.story .chat')).toContain('hired');
      setLang('ms');
      expect(text(root, '.story .chat')).toContain('hired ms');
      setLang('en');
      choose(root, '.story .next');
      expect(text(root, '.briefing h2')).toBe('brief');
      choose(root, '.briefing .begin');
      expect(text(root, '.story h2')).toBe('bus');
      expect(done()).toBe(0);
      choose(root, '.story .next');
      expect(done()).toBe(1);
      expect(root.querySelector('.briefing')).toBeNull();
    }
  });

  test('cannot be skipped: no way past but through, and Escape does nothing', () => {
    const done = begin();
    expect(root.querySelector('.skip')).toBeNull();
    choose(root, '.story .next');
    expect(root.querySelector('.skip')).toBeNull();
    for (const __ of [1, 2]) choose(root, '.story .reply');
    choose(root, '.story .next');
    expect(root.querySelector('.briefing .skip')).toBeNull();
    $(root, '.briefing').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(text(root, '.briefing h2')).toBe('brief');
    expect(done()).toBe(0);
  });
});

describe('in town', () => {
  const mount = () => {
    stops.push(mountChatter(root, { townsfolk: { people: {}, things: {}, animals: {} }, citations: [] }));
    stops.push(mountStory(root, { story, voices, extras, toTitle: () => {} }));
  };
  const meet = () => window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: 'person', id: 'p-contact' } }));
  const back = () => window.dispatchEvent(new CustomEvent('os:interview-closed'));

  test('the contact greets once, then says where to go', () => {
    mount();
    meet();
    expect(text(root, '.contact')).toContain('welcome');
    choose(root, '.contact .close');
    expect(current().met).toBe(true);
    meet();
    expect(text(root, '.contact')).toContain('hint solo');
  });

  test('the team lead writes once per milestone, the latest only', async () => {
    mount();
    update({ held: ['solo'] });
    back();
    expect(text(root, '.message')).toContain('msg1');
    expect(isLocked()).toBe(true);
    choose(root, '.message .close');
    await flush();
    back();
    expect(root.querySelector('.message')).toBeNull();
    expect(current().read).toBe(1);
  });

  test('no write-up before five voices', () => {
    mount();
    update({ met: true, held: ['solo', 'first', 'second'], read: 3 });
    meet();
    expect(root.querySelector('.write-now')).toBeNull();
  });

  test('write-up files each voice, keeps the picks, and the report reads them back', () => {
    const five = ['solo', 'first', 'second', 'd', 'e'];
    const many = [...voices, ...['d', 'e'].map((id) => ({ ...voices[0]!, id, character: { ...voices[0]!.character, name: `Name ${id}` } }))];
    stops.push(mountStory(root, { story, voices: many, extras, toTitle: () => {} }));
    update({ met: true, held: five, read: 5 });
    meet();
    choose(root, '.write-now');
    choose(root, '.writeup .next');
    expect($<HTMLButtonElement>(root, '.writeup .next').disabled).toBe(true);
    expect(root.querySelector('.filed')).toBeNull();
    choose(root, '[data-theme-id="work"]');
    expect(text(root, '.filed')).toContain('Section 1');
    setLang('ms');
    expect($(root, '[data-theme-id="work"]').getAttribute('aria-pressed')).toBe('true');
    setLang('en');
    choose(root, '.writeup .later');
    expect(current().finished).toBeUndefined();
    meet();
    choose(root, '.write-now');
    choose(root, '.writeup .next');
    for (let i = 0; i < five.length; i++) {
      // the hard quote is gone over only under its pair, and marked as the one being filed
      if (root.querySelector('.writeup [data-voice-id="second"]')) {
        expect([...root.querySelectorAll('.writeup .stacked .card')].map((c) => c.getAttribute('data-voice-id'))).toEqual(['first', 'second']);
        expect(root.querySelector('.writeup .tagging[data-voice-id="second"]')).not.toBeNull();
        expect(root.querySelector('.writeup .heard')).toBeNull();
      }
      if (i === 1) choose(root, '[data-theme-id="work"]');
      if (i >= 2) choose(root, '[data-theme-id="home"]');
      if (i === 4) choose(root, '[data-theme-id="vote"]');
      choose(root, '.writeup .next');
    }
    expect(current().finished).toBe(true);
    expect(text(root, '.field-report .shared')).toContain('work: Name solo, Name first');
    expect(text(root, '.field-report .apart')).toContain('vote: Name e');
    expect(text(root, '.field-report .apart')).not.toContain('work');
    expect(root.querySelector('.field-report .pair [data-voice-id="second"]')).not.toBeNull();
    expect(root.querySelectorAll('.field-report [data-voice-id]')).toHaveLength(5);
    choose(root, '.field-report .finish-story');
    expect(text(root, '.the-end')).toContain('card line');
    expect(root.querySelectorAll('.the-end .shelf li')).toHaveLength(3);
    expect(text(root, '.the-end .safe')).toBe('safe to close');
    choose(root, '.the-end .keep');
    meet();
    expect(root.querySelector('.read-report')).not.toBeNull();
  });
});

test('a hard quote whose pair is not held is written up with its framing and the other-side marker', async () => {
  const { openWriteup } = await import('../../src/ui/story/writeup.ts');
  openWriteup(root, story, [voices[2]!], () => {}, () => {});
  choose(root, '.writeup .next');
  expect(root.querySelector('.writeup .card .other-side')).not.toBeNull();
  expect(text(root, '.writeup .card .framing')).toContain('framing second');
});

test('the report folds translations away but keeps quote, name and source', async () => {
  const { openReport } = await import('../../src/ui/story/report.ts');
  setLang('en');
  openReport(root, story, [voices[0]!], voices, { town: () => {}, finish: () => {} });
  expect(root.querySelector('.field-report .card blockquote')).not.toBeNull();
  expect(root.querySelector('.field-report .card > .source')).not.toBeNull();
  expect(root.querySelector('.field-report .card > .framing')).toBeNull();
  expect($(root, '.field-report .card .reveal .framing').closest('.source')).not.toBeNull();
  const body = $(root, '.field-report .briefing-body');
  expect([...body.children].indexOf($(root, '.field-report .ending'))).toBeLessThan([...body.children].indexOf($(root, '.field-report .entries')));
});

test('a voice heard after the report can still be filed, alone', () => {
  const six = ['solo', 'first', 'second', 'd', 'e', 'f'];
  const many = [...voices, ...['d', 'e', 'f'].map((id) => ({ ...voices[0]!, id, character: { ...voices[0]!.character, name: `Name ${id}` } }))];
  stops.push(mountStory(root, { story, voices: many, extras, toTitle: () => {} }));
  const meet = () => window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: 'person', id: 'p-contact' } }));
  const filed = Object.fromEntries(six.slice(0, 5).map((id) => [id, ['work']]));
  update({ met: true, held: six, read: 6, finished: true, themes: filed });
  meet();
  expect(root.querySelector('.read-report')).not.toBeNull();
  choose(root, '.contact .write-now');
  choose(root, '.writeup .next');
  expect(text(root, '.writeup h2')).toBe('Name f · 1/1');
  choose(root, '[data-theme-id="home"]');
  choose(root, '.writeup .next');
  expect(current().themes).toEqual({ ...filed, f: ['home'] });
  expect(text(root, '.field-report .apart')).toContain('home: Name f');
  choose(root, '.field-report .keep');
  meet();
  expect(root.querySelector('.write-now')).toBeNull();
});

test('a hard voice filed late still stands beside its pair', () => {
  const held = ['solo', 'first', 'second'];
  stops.push(mountStory(root, { story, voices, extras, toTitle: () => {} }));
  update({ met: true, held, read: 3, finished: true, themes: { solo: ['work'], first: ['work'] } });
  window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: 'person', id: 'p-contact' } }));
  choose(root, '.contact .write-now');
  choose(root, '.writeup .next');
  expect([...root.querySelectorAll('.writeup .stacked .card')].map((c) => c.getAttribute('data-voice-id'))).toEqual(['first', 'second']);
});

describe('a second tap in the same place', () => {
  test('does not close the report it has just opened', async () => {
    const { openReport } = await import('../../src/ui/story/report.ts');
    let ended = 0;
    openReport(root, story, [voices[0]!], voices, { town: () => {}, finish: () => { ended++; } });
    tap(root, '.field-report .finish-story');
    expect(ended).toBe(0);
    await calm();
    tap(root, '.field-report .finish-story');
    expect(ended).toBe(1);
  });

  test('answers one hiring question, not two', async () => {
    showPrologue(root, story, briefing, () => {});
    await calm();
    tap(root, '.story .next');
    await calm();
    tap(root, '.story .reply');
    const asked = text(root, '.story .chat');
    tap(root, '.story .reply');
    expect(text(root, '.story .chat')).toBe(asked);
  });

  test('does not turn two pages of the briefing, or close a note unread', async () => {
    const { showBriefing } = await import('../../src/ui/briefing.ts');
    const two: Briefing = { pages: [...briefing.pages, { id: 'b', title: l('more'), body: [l('x')], sources: [] }] };
    showBriefing(root, two, () => {}, false);
    tap(root, '.briefing .next');
    expect(text(root, '.briefing h2')).toBe('brief');
    document.body.innerHTML = '<div id="overlay"></div>';
    root = $(document, '#overlay');
    stops.push(mountStory(root, { story, voices, extras, toTitle: () => {} }));
    update({ held: ['solo'] });
    window.dispatchEvent(new CustomEvent('os:interview-closed'));
    tap(root, '.message .close');
    expect(root.querySelector('.message')).not.toBeNull();
  });
});

test('the way pointed is to someone who will talk', () => {
  const order = { ...story, hints: { first: l('a'), solo: l('b'), second: l('c') } };
  expect(nextHint(order, [])).toBe('first');
  expect(nextHint(order, [], { first: 0 }, scripts)).toBe('solo');
  // nobody else can be won: send them back
  expect(nextHint({ ...story, hints: { second: l('c'), first: l('a') } }, [], { first: 0 }, [scripts[1]!, scripts[2]!])).toBe('first');
});
