// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { setLang } from '../../src/i18n/i18n.ts';
import { openNotebook } from '../../src/ui/notebook.ts';
import { renderCard } from '../../src/ui/voiceCard.ts';
import { $, choose, text } from './dom.ts';
import { first, second, solo, voices } from './fixtures.ts';

const MARKER = 'There is another side to this in town';
let root: HTMLElement;
beforeEach(() => {
  setLang('en');
  document.body.innerHTML = '<div id="overlay"></div>';
  root = $(document, '#overlay');
});
const before = (el: Element, a: string, b: string) =>
  Boolean($(el, a).compareDocumentPosition($(el, b)) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('voice card', () => {
  test('shows who spoke, the quote exactly as printed in its own language, and where it is printed', () => {
    const card = renderCard(solo, ['solo'], voices);
    expect(text(card, '.who-name')).toBe('Name solo');
    expect(text(card, '.who-place')).toBe('place solo en');
    expect(text(card, '.blurb')).toBe('blurb solo en');
    expect(text(card, 'blockquote')).toBe(solo.quote);
    expect($(card, 'blockquote').getAttribute('lang')).toBe('ms');
    expect(text(card, '.source')).toContain('Orang Kita: Politics of Acknowledgement and Resentment');
    expect(text(card, '.source')).toContain('p. 16');
    expect(text(card, '.framing')).toContain('framing solo en');
  });

  test("adds the game's translation only when the player's language differs", () => {
    const card = renderCard(solo, ['solo'], voices);
    expect(text(card, '.gloss')).toContain("The game's translation");
    expect(text(card, '.gloss')).toContain('No matter at all.');
    expect($(card, '.gloss-text').getAttribute('lang')).toBe('en');
    setLang('ms');
    expect(renderCard(solo, ['solo'], voices).querySelector('.gloss')).toBeNull();
    expect(text(renderCard(first, ['first'], voices), '.gloss')).toContain('Petikan first.');
  });

  test('says whose the square brackets are, only when there are some', () => {
    expect(text(renderCard(solo, ['solo'], voices), '.brackets')).toBe("Words in square brackets are the report's own.");
    expect(renderCard(first, ['first'], voices).querySelector('.brackets')).toBeNull();
  });

  test('a hard quote on its own carries the marker and the framing above the quote', () => {
    const card = renderCard(second, ['second'], voices);
    expect(text(card, '.other-side')).toBe(MARKER);
    expect(before(card, '.other-side', 'blockquote')).toBe(true);
    expect(before(card, '.framing', 'blockquote')).toBe(true);
    expect(card.querySelectorAll('.framing')).toHaveLength(1);
  });

  test('an ordinary card has no marker and keeps the framing below', () => {
    const card = renderCard(solo, ['solo'], voices);
    expect(card.querySelector('.other-side')).toBeNull();
    expect(before(card, 'blockquote', '.framing')).toBe(true);
  });

  test('never reads the quote as markup', () => {
    const card = renderCard({ ...solo, quote: '<img src=x>' }, ['solo'], voices);
    expect(card.querySelector('img')).toBeNull();
    expect(text(card, 'blockquote')).toBe('<img src=x>');
  });
});

describe('notebook', () => {
  test('says so when nothing has been collected', () => {
    openNotebook(root, [], voices);
    expect(text(root, '.notebook h2')).toBe('Notebook');
    expect(text(root, '.notebook .empty')).toBe('No voices yet. Go and listen to someone.');
  });

  test('a completed pair is one two-column block, never two separate cards', () => {
    openNotebook(root, ['first', 'solo', 'second'], voices);
    expect(root.querySelectorAll('.pair')).toHaveLength(1);
    expect(root.querySelectorAll('.pair > .card')).toHaveLength(2);
    expect(root.querySelectorAll('.card')).toHaveLength(3);
    expect(root.querySelectorAll('.entries > .card')).toHaveLength(1);
    expect(root.querySelector('.other-side')).toBeNull();
  });

  test('a hard voice whose pair is not held shows the marker', () => {
    openNotebook(root, ['second'], voices);
    expect(text(root, '.other-side')).toBe(MARKER);
    expect(root.querySelector('.pair')).toBeNull();
  });

  test('ignores ids that no longer exist', () => {
    openNotebook(root, ['gone', 'solo'], voices);
    expect(root.querySelectorAll('.card')).toHaveLength(1);
  });

  test('redraws in the new language, and closes', () => {
    let closed = false;
    openNotebook(root, ['solo'], voices, () => { closed = true; });
    setLang('ms');
    expect(text(root, '.notebook h2')).toBe('Buku nota');
    choose(root, 'button.close');
    expect(root.querySelector('.notebook')).toBeNull();
    expect(closed).toBe(true);
    setLang('en');
    expect(root.querySelector('.notebook')).toBeNull();
  });
});
