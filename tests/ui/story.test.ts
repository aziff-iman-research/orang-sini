// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Briefing, Story } from '../../src/content/types.ts';
import { isLocked, unlock } from '../../src/game/control.ts';
import { setLang } from '../../src/i18n/i18n.ts';
import { newSave } from '../../src/state/save.ts';
import { current, replace, update } from '../../src/state/store.ts';
import { mountChatter } from '../../src/ui/chatter.ts';
import { mountStory } from '../../src/ui/story/mount.ts';
import { showPrologue } from '../../src/ui/story/prologue.ts';
import { $, choose, flush, text } from './dom.ts';
import { extras } from './extrasFixture.ts';
import { voices } from './fixtures.ts';

const l = (s: string) => ({ en: s, ms: `${s} ms` });
const screen = (name: string) => ({ title: l(name), body: [l(`${name} body`)], sources: [] });
const story: Story = {
  advert: { ...screen('advert'), apply: l('Apply') },
  hiring: {
    opening: l('hello'),
    questions: [1, 2].map((n) => ({ ask: l(`ask${n}`), replies: [1, 2].map((r) => ({ says: l(`say${n}${r}`), answer: l(`answer${n}${r}`) })) })),
    closing: l('hired'),
  },
  bus: screen('bus'),
  lead: { name: l('Lead'), portrait: 'x' },
  contact: { name: l('Contact'), portrait: 'x', arrival: [l('welcome')], waiting: l('waiting'), ready: l('ready'), after: l('after') },
  hints: { solo: l('hint solo'), first: l('hint first'), second: l('hint second') },
  messages: [{ after: 1, body: [l('msg1')], sources: [] }, { after: 3, body: [l('msg3')], sources: [] }],
  themes: ['work', 'school', 'home', 'vote'].map((id) => ({ id, label: l(id) })),
  writeup: { ...screen('writeup'), pick: l('pick'), filed: l('filed') },
  report: { title: l('Report'), intro: l('intro'), shared: l('Shared'), apart: l('Apart') },
  ending: { lines: [l('well done')] },
};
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
