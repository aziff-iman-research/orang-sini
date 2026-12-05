import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { loadTerms, scanRoot, scanText, TERMS_FILE } from '../../tools/scan.ts';

// Stand-ins for the private list, which lives in a gitignored file.
const PRIVATE = ['Example Trust', 'XQZ', 'Zed-backed'];

test.each([...PRIVATE, 'funded by', 'archetype', 'voter type', 'persona'])('flags term %s', (term) => {
  expect(scanText(`before ${term} after`, PRIVATE)).toEqual([term]);
  expect(scanText(`Before ${term.toUpperCase()}.`, PRIVATE)).toEqual([term]);
  expect(scanText(term.toLowerCase(), PRIVATE)).toEqual([term]);
});

test('matches whole words and phrases only', () => {
  expect(scanText('a personal story, personally told', PRIVATE)).toEqual([]);
  expect(scanText('aXQZa unfunded bypass', PRIVATE)).toEqual([]);
  expect(scanText('The matriculation quota', PRIVATE)).toEqual([]);
});

test('flags plurals, phrases broken across lines and hidden characters', () => {
  expect(scanText('two voter types')).toEqual(['voter type']);
  expect(scanText('funded\n  by someone')).toEqual(['funded by']);
  expect(scanText('arche\u200btype')).toEqual(['archetype']);
});

test('a term with punctuation in it is read literally', () => {
  expect(scanText('A.B (C) here', ['A.B (C)'])).toEqual(['A.B (C)']);
  expect(scanText('AxB C here', ['A.B (C)'])).toEqual([]);
});

let root = '';
afterEach(() => {
  if (root) rmSync(root, { recursive: true, force: true });
  root = '';
});

function tree(files: Record<string, string | Buffer>, terms: string[] | null = PRIVATE): string {
  root = mkdtempSync(join(tmpdir(), 'scan-'));
  const all = terms ? { ...files, [TERMS_FILE]: JSON.stringify(terms) } : files;
  for (const [file, data] of Object.entries(all)) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), data);
  }
  return root;
}

test('the private list is read when present', () => {
  expect(loadTerms(tree({}))).toEqual(PRIVATE);
});

test('without the private list the general terms are still checked', () => {
  const dir = tree({ 'src/x.ts': 'Example Trust archetype' }, null);
  expect(loadTerms(dir)).toBeNull();
  expect(scanRoot(dir)).toEqual(['src/x.ts: archetype']);
});

test('a private list that is not a list of words is an error, not a silent pass', () => {
  const dir = tree({ [TERMS_FILE]: '{"a":1}' }, null);
  expect(() => loadTerms(dir)).toThrow(TERMS_FILE);
});

test('an empty repository passes', () => {
  expect(scanRoot(tree({}))).toEqual([]);
});

test('walks content, src, public, index.html, README.md and the workflows', () => {
  const files = ['content/a/b.json', 'src/x.ts', 'public/y.md', 'index.html', 'README.md', '.github/workflows/w.yml'];
  const out = scanRoot(tree(Object.fromEntries(files.map((f) => [f, 'an archetype']))));
  expect(out).toHaveLength(files.length);
  for (const file of files) expect(out).toContain(`${file}: archetype`);
});

test('does not walk docs, sources, tools or tests', () => {
  const dir = tree({ 'docs/a.md': 'XQZ', 'sources/a.txt': 'XQZ', 'tools/scan.ts': 'XQZ', 'tests/a.ts': 'XQZ' });
  expect(scanRoot(dir)).toEqual([]);
});

test('the bible may quote "funded by" but never a private term', () => {
  const dir = tree({ 'content/bible/bible.json': 'funded by the Example Trust' });
  expect(scanRoot(dir)).toEqual(['content/bible/bible.json: Example Trust']);
});

test('voices.json has no exemption', () => {
  const dir = tree({ 'content/voices.json': 'funded by the Example Trust' });
  expect(scanRoot(dir)).toEqual(['content/voices.json: funded by', 'content/voices.json: Example Trust']);
});

test('skips binary files, where short terms can occur by chance', () => {
  const bytes = Buffer.concat([Buffer.from([0x89, 0, 0, 0]), Buffer.from(' XQZ ')]);
  expect(scanRoot(tree({ 'public/assets/a.png': bytes }))).toEqual([]);
});
