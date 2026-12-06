// Fails when a term that must never reach the repository or the site appears in it.
// `--publish` is the check before a push: it insists on the private list and also reads dist/ and the unpushed commits.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalise } from './factcheck.ts';

/** Further names to keep out, as a JSON list of strings. Gitignored: the names are not published. */
export const TERMS_FILE = 'scan-terms.local.json';

const GENERAL = ['funded by', 'archetype', 'voter type', 'persona'];

/** The bible may quote the reports' own text, which uses these. */
const BIBLE_EXEMPT = new Set(['funded by']);

/** These name the general terms in order to test for them; the private terms are still looked for. */
const NAMES_GENERAL = (file: string) => file === 'tools/scan.ts' || file.startsWith('tests/');

/** Outside a git repository: what is never published. Inside one, git says which files could be. */
const LOCAL_ONLY = new Set(['.git', '.claude', 'node_modules', 'dist', 'docs', 'sources', 'test-results', 'playwright-report']);

/** The private list under `root`, or null when there is none. */
export function loadTerms(root: string): string[] | null {
  const file = join(root, TERMS_FILE);
  if (!existsSync(file)) return null;
  const terms: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(terms) || !terms.every((t) => typeof t === 'string' && t.trim() !== '')) {
    throw new Error(`${TERMS_FILE} must be a JSON list of words or phrases`);
  }
  return terms as string[];
}

const codePoint = (digits: string, base: number) => {
  const n = parseInt(digits, base);
  return n <= 0x10ffff ? String.fromCodePoint(n) : ' ';
};

/** The text as a reader of the page would see it: escapes read, look-alike forms and accents folded. */
function plainText(text: string): string {
  const read = text
    .replace(/\\u([0-9a-f]{4})/gi, (_, d: string) => codePoint(d, 16))
    .replace(/&#x([0-9a-f]+);/gi, (_, d: string) => codePoint(d, 16))
    .replace(/&#(\d+);/g, (_, d: string) => codePoint(d, 10))
    .replace(/&nbsp;|%20/gi, ' ');
  return normalise(read.normalize('NFKD').replace(/[\p{M}⁠]/gu, ''));
}

// Whole words or phrases only; a plural "s" still counts as the same word. The words of a phrase may be
// spaced, joined by punctuation or run together.
const patternOf = (term: string) => {
  const words = plainText(term).split(/[\s\-_]+/)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('[\\s\\-_.\\u2010-\\u2015]*');
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}s?(?![\\p{L}\\p{N}])`, 'iu');
};

/** Those of `terms` that appear in the text. */
function found(text: string, terms: readonly string[]): string[] {
  const clean = plainText(text);
  return terms.filter((term) => patternOf(term).test(clean));
}

/** The general terms, and any of `more`, that appear in the text. */
export const scanText = (text: string, more: readonly string[] = []): string[] => found(text, [...GENERAL, ...more]);

/** Runs in the repository at `root`, whatever a calling hook has put in the GIT_ variables. */
const git = (root: string, ...args: string[]) => execFileSync('git', args, {
  cwd: root, encoding: 'utf8', maxBuffer: 1 << 26,
  env: Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))),
});

function filesUnder(root: string, path: string): string[] {
  const full = join(root, path);
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [path];
  return readdirSync(full).sort().flatMap((name) => filesUnder(root, `${path}/${name}`));
}

/** Every file that is tracked or could be added. */
function publishable(root: string): string[] {
  if (existsSync(join(root, '.git'))) {
    return git(root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0')
      .filter((f) => f !== '' && f !== TERMS_FILE && existsSync(join(root, f)) && statSync(join(root, f)).isFile()).sort();
  }
  return readdirSync(root).sort()
    .filter((name) => !LOCAL_ONLY.has(name) && !name.endsWith('.local.json'))
    .flatMap((name) => filesUnder(root, name));
}

/** The text of a file, or nothing for a binary one: short terms turn up in compressed data by chance. */
function textOf(root: string, file: string): string {
  const bytes = readFileSync(join(root, file));
  return bytes.includes(0) ? '' : bytes.toString('utf8');
}

/** Returns "path: term" for every forbidden term in the files that could be published, or in their names. */
export function scanRoot(root: string): string[] {
  const more = loadTerms(root) ?? [];
  return publishable(root).flatMap((file) => {
    const general = NAMES_GENERAL(file) ? [] : GENERAL.filter((t) => !(file.startsWith('content/bible/') && BIBLE_EXEMPT.has(t)));
    return found(`${file}\n${textOf(root, file)}`, [...general, ...more]).map((term) => `${file}: ${term}`);
  });
}

/**
 * What a push would add beyond the files: the built site and the commits origin has not seen. Only private
 * terms are looked for there, since the engine's own code uses ordinary words.
 */
export function scanForPublishing(root: string): string[] {
  const more = loadTerms(root);
  if (more === null) throw new Error(`${TERMS_FILE} not found: nothing may be published without it`);
  const built = filesUnder(root, 'dist').flatMap((file) =>
    found(`${file}\n${textOf(root, file)}`, more).map((term) => `${file}: ${term}`));
  const unpushed = existsSync(join(root, '.git'))
    ? found(git(root, 'log', '--format=%an%n%ae%n%cn%n%ce%n%B', 'HEAD', '--not', '--remotes=origin'), more) : [];
  return [...scanRoot(root), ...built, ...unpushed.map((term) => `unpushed commits: ${term}`)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const publish = process.argv.includes('--publish');
  if (!publish && loadTerms(root) === null) {
    console.warn(`scan: WARNING ${TERMS_FILE} not found; only the general terms are checked`);
  }
  const hits = publish ? scanForPublishing(root) : scanRoot(root);
  for (const line of hits) console.error(line);
  console.log(hits.length === 0 ? 'scan: ok' : `scan: ${hits.length} found`);
  process.exitCode = hits.length === 0 ? 0 : 1;
}
