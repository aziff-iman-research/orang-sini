import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { loadTerms, scanForPublishing, scanRoot, scanText, TERMS_FILE } from '../../tools/scan.ts';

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

test.each([
  'example-trust', 'Example_Trust', 'example.trust', 'exampletrust', 'ExampleTrust', 'Example\u2060 Trust', 'Example&nbsp;Trust',
  'Example&#32;Trust', 'Example&#x20;Trust', 'Example%20Trust', 'Example\\u0020Trust', '\\u0045xample Trust', 'Ｅxample Trust',
])('sees through the spelling %j', (spelling) => expect(scanText(spelling, PRIVATE)).toContain('Example Trust'));

test('a term with punctuation in it is read literally', () => {
  expect(scanText('A.B (C) here', ['A.B (C)'])).toEqual(['A.B (C)']);
  expect(scanText('AxB C here', ['A.B (C)'])).toEqual([]);
});

/** Without the variables git hands to a hook, which would point these commands at the real repository. */
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
const git = (cwd: string, ...args: string[]) => execFileSync(
  'git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args],
  { cwd, stdio: 'pipe', env: cleanEnv });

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

test('does not walk what stays on this machine', () => {
  const dir = tree({ 'docs/a.md': 'XQZ', 'sources/a.txt': 'XQZ', 'node_modules/a.js': 'XQZ', 'dist/a.js': 'XQZ', 'x.local.json': 'XQZ' });
  expect(scanRoot(dir)).toEqual([]);
});

test('walks everything else, where tests and the scanner may name the general terms but no private one', () => {
  const files = ['maps/a.ts', 'e2e/a.ts', 'tools/a.ts', 'package.json'];
  expect(scanRoot(tree(Object.fromEntries(files.map((f) => [f, 'XQZ archetype']))))).toHaveLength(files.length * 2);
  rmSync(root, { recursive: true, force: true });
  expect(scanRoot(tree({ 'tools/scan.ts': 'XQZ archetype', 'tests/a.ts': 'XQZ archetype' }))).toEqual(['tests/a.ts: XQZ', 'tools/scan.ts: XQZ']);
});

test('a file name is read as well as its contents', () => {
  expect(scanRoot(tree({ 'src/example-trust.ts': '' }))).toEqual(['src/example-trust.ts: Example Trust']);
});

test('in a git repository, what git ignores is left alone and new files are not', () => {
  const dir = tree({ '.gitignore': 'notes.md\n*.local.json\n', 'notes.md': 'XQZ', 'new.md': 'XQZ' });
  git(dir, 'init', '-q');
  expect(scanRoot(dir)).toEqual(['new.md: XQZ']);
});

test('before publishing: the private list must be there', () => {
  expect(() => scanForPublishing(tree({}, null))).toThrow(TERMS_FILE);
});

test('before publishing: the built site and the unpushed commits are read for private terms', () => {
  const dir = tree({ '.gitignore': 'dist\n*.local.json\n', 'a.md': 'ok', 'dist/assets/a.js': 'XQZ persona' });
  git(dir, 'init', '-q');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'first');
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(dir, 'commit', '-qm', 'thanks, Example Trust', '--allow-empty');
  expect(scanForPublishing(dir)).toEqual(['dist/assets/a.js: XQZ', 'unpushed commits: Example Trust']);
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
