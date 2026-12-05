// Fails when a term that must never reach the repository or the site appears in it.
// This file and tests/ are not walked.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalise } from './factcheck.ts';

/** Further names to keep out, as a JSON list of strings. Gitignored: the names are not published. */
export const TERMS_FILE = 'scan-terms.local.json';

const GENERAL = ['funded by', 'archetype', 'voter type', 'persona'];

/** The bible may quote the reports' own text, which uses these. */
const BIBLE_EXEMPT = new Set(['funded by']);

const WALKED = ['content', 'src', 'public', 'index.html', 'README.md', '.github'];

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

// Whole words or phrases only; a plural "s" still counts as the same word.
const patternOf = (term: string) => {
  const words = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}s?(?![\\p{L}\\p{N}])`, 'iu');
};

/** The general terms, and any of `more`, that appear in the text. */
export function scanText(text: string, more: readonly string[] = []): string[] {
  const clean = normalise(text);
  return [...GENERAL, ...more].filter((term) => patternOf(term).test(clean));
}

function filesUnder(root: string, path: string): string[] {
  const full = join(root, path);
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [path];
  return readdirSync(full).sort().flatMap((name) => filesUnder(root, `${path}/${name}`));
}

/** Returns "path: term" for every forbidden term in the walked files. */
export function scanRoot(root: string): string[] {
  const more = loadTerms(root) ?? [];
  return WALKED.flatMap((top) => filesUnder(root, top)).flatMap((file) => {
    const bytes = readFileSync(join(root, file));
    if (bytes.includes(0)) return []; // binary: short terms turn up in compressed data by chance
    const exempt = file.startsWith('content/bible/') ? BIBLE_EXEMPT : new Set<string>();
    return scanText(bytes.toString('utf8'), more)
      .filter((term) => !exempt.has(term))
      .map((term) => `${file}: ${term}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  if (loadTerms(root) === null) {
    console.warn(`scan: WARNING ${TERMS_FILE} not found; only the general terms are checked`);
  }
  const found = scanRoot(root);
  for (const line of found) console.error(line);
  console.log(found.length === 0 ? 'scan: ok' : `scan: ${found.length} found`);
  process.exitCode = found.length === 0 ? 0 : 1;
}
