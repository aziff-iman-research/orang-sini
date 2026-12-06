import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { checkContent, findQuote, normalise } from '../../tools/factcheck.ts';

const page = (s: string) => new Map([[12, s]]);

test('matches across a line break', () => expect(findQuote('work harder, draw on family', page('young people work\nharder, draw on family networks'), 12).found).toBe(true));
test('matches across a hyphenated line end', () => expect(findQuote('self-cornering', page('calls this self-\ncornering: learning'), 12).found).toBe(true));
test('matches a word split by a soft hyphen at line end', () => expect(findQuote('institutions', page('real institu-\ntions and'), 12).found).toBe(true));
test('ignores zero-width characters', () => expect(findQuote('Executive Summary', page('Executive\u200B Summary'), 12).found).toBe(true));
test('keeps curly quotes significant', () => expect(findQuote('“UPU quota”', page('a single "UPU quota".'), 12).found).toBe(false));
test('rejects a one-word change', () => expect(findQuote('work harder, lean on family', page('work harder, draw on family'), 12).found).toBe(false));
test('finds a quote that runs onto the next page', () => {
  const pages = new Map([[12, 'they are reminded that'], [13, 'they do not belong.']]);
  expect(findQuote('reminded that they do not belong', pages, 12)).toEqual({ found: true, onPage: 12 });
});
test('does not search other pages', () => expect(findQuote('belong', new Map([[40, 'belong']]), 12).found).toBe(false));

test('reads each line-end hyphen on its own when one quote has both kinds', () =>
  expect(findQuote('self-cornering institutions', page('self-\ncornering institu-\ntions'), 12).found).toBe(true));
test('joins a word split by an invisible soft hyphen at line end', () =>
  expect(findQuote('institutions', page('real institu\u00AD\ntions and'), 12).found).toBe(true));
test('sees a line-end hyphen even with a zero-width character after it', () =>
  expect(findQuote('self-cornering', page('self-\u200B\ncornering'), 12).found).toBe(true));
test('keeps a spaced dash at a line end as printed', () =>
  expect(findQuote('us - and them', page('us -\nand them'), 12).found).toBe(true));
test('does not drop a hyphen in the middle of a line', () =>
  expect(findQuote('selfcornering', page('self-cornering'), 12).found).toBe(false));
test('reports the next page when the quote starts there', () =>
  expect(findQuote('do not belong', new Map([[12, 'nothing'], [13, 'they do not belong']]), 12)).toEqual({ found: true, onPage: 13 }));
test('never matches an empty quote', () =>
  expect(findQuote(' \u200B ', page('anything'), 12)).toEqual({ found: false, onPage: null }));
test('normalise strips invisible characters and collapses whitespace only', () =>
  expect(normalise('A\u200B\u200C\u200D\uFEFF\u00AD  “b”\n\n\tC')).toBe('A “b” C'));

describe('checkContent', () => {
  const roots: string[] = [];
  afterEach(() => roots.splice(0).forEach((r) => rmSync(r, { recursive: true, force: true })));
  const project = (files: Record<string, string>) => {
    const root = mkdtempSync(join(tmpdir(), 'factcheck-'));
    roots.push(root);
    for (const [path, body] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), body);
    }
    return root;
  };
  const entry = (id: string, quote: string, pdfPage = 12) => ({ id, report: 'orang-kita', pdfPage, quote });
  const text = { 'sources/text/orang-kita/p012.txt': 'One said, “to be heard” and left.', 'sources/text/orang-kita/p013.txt': 'by someone' };

  test('passes when there is no content yet', () => expect(checkContent(project({}))).toEqual([]));
  test('checks the bible and the voices, naming each failure by id', () => {
    const root = project({
      ...text,
      'content/bible/bible.json': JSON.stringify([entry('good', 'to be heard'), entry('bad-bible', 'to be seen')]),
      'content/voices.json': JSON.stringify([entry('bad-voice', 'we need to be heard')]),
    });
    const failures = checkContent(root);
    expect(failures).toHaveLength(2);
    expect(failures[0]).toContain('bad-bible');
    expect(failures[1]).toContain('bad-voice');
  });
  test('fails an entry that cites the page before the one the quote is on', () => {
    const root = project({ ...text, 'content/voices.json': JSON.stringify([entry('off-by-one', 'by someone')]) });
    expect(checkContent(root)[0]).toMatch(/off-by-one.*13/);
  });
  const cited = { id: 'a', report: 'orang-kita', section: 'S', printedPage: 11, pdfPage: 12, hard: false };
  const full = JSON.stringify([{ ...cited, quote: 'to be heard' }]);
  test('checks the citation list against the full bible when it is here', () => {
    const good = { ...text, 'content/bible/bible.full.json': full, 'content/citations.json': JSON.stringify([cited]) };
    expect(checkContent(project(good))).toEqual([]);
    const wrongPage = { ...good, 'content/citations.json': JSON.stringify([{ ...cited, printedPage: 10 }, { ...cited, id: 'ghost' }]) };
    expect(checkContent(project(wrongPage))).toEqual([
      expect.stringMatching(/citations.*a: printedPage differs/), expect.stringMatching(/citations.*ghost: not in the full bible/),
    ]);
  });
  test('without the full bible a citation list cannot be passed', () => {
    expect(checkContent(project({ 'content/citations.json': JSON.stringify([cited]) })))
      .toEqual([expect.stringMatching(/bible\.full\.json is missing/)]);
    expect(checkContent(project({ 'content/citations.json': '[]' }))).toEqual([]);
  });
  const card = (quote: string, printed: string) => checkContent(project({
    'sources/text/orang-kita/p012.txt': printed,
    'content/voices.json': JSON.stringify([entry('v', quote)]),
  }));
  const printed = 'A participant said: “As I am, I’m happy. But then, I’m sad.” The report adds more.';
  test('passes a card quote printed whole between quotation marks', () => {
    expect(card('As I am, I’m happy. But then, I’m sad.', printed)).toEqual([]);
    expect(card('to be heard', 'she asked "to be heard" twice')).toEqual([]);
  });
  test.each([
    'As I am, I’m happy.', 'I’m happy. But then, I’m sad.', 'As I am, I’m happy. But then, I’m sad', 'happy', 'The report adds more.',
  ])('fails a card quote that is only part of one, or is narration: %s', (quote) => {
    expect(card(quote, printed)).toEqual([expect.stringMatching(/v: .*not the whole of a quotation/)]);
  });
  test('looks past an earlier unquoted use of the same words', () => {
    expect(card('to be heard', 'wanting to be heard, as one put it: “to be heard”.')).toEqual([]);
  });
  test('fails a source shown to players that points at a page with no text', () => {
    const source = (pdfPage: number) => ({ report: 'orang-kita', printedPage: 1, pdfPage });
    const files = (pdfPage: number) => ({
      ...text,
      'content/briefing.json': JSON.stringify({ pages: [{ id: 'who', sources: [source(12)] }] }),
      'content/story.json': JSON.stringify({ messages: [{ sources: [source(pdfPage)] }] }),
    });
    expect(checkContent(project(files(13)))).toEqual([]);
    expect(checkContent(project(files(999)))).toEqual([expect.stringMatching(/story\.json.*orang-kita PDF page 999/)]);
  });
  test('fails an entry whose page text is missing', () => {
    const root = project({ 'content/voices.json': JSON.stringify([entry('no-source', 'to be heard')]) });
    expect(checkContent(root)[0]).toContain('no-source');
  });
});
