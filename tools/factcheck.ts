// Checks that every quote in content/ appears verbatim on the report page it cites.
// Never loosen the matching to make a quote pass: re-copy it from the page instead.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const INVISIBLE = /[\u200B\u200C\u200D\uFEFF\u00AD]/g;
/** Marks a hyphen that ended a line, which may be part of the word or only a line break. */
const LINE_END_HYPHEN = '\u0001';

export function normalise(text: string): string {
  return text.replace(INVISIBLE, '').replace(/\s+/g, ' ');
}

function preparePage(raw: string): string {
  return normalise(
    raw
      .replace(/[\u200B\u200C\u200D\uFEFF]/g, '') // first, so they cannot hide a line-end hyphen
      .replace(/\u00AD[ \t]*\r?\n\s*/g, '') // a soft hyphen at a line end only ever splits a word
      .replace(/(?<=[^\s-])-[ \t]*\r?\n\s*/g, LINE_END_HYPHEN),
  );
}

function quotePattern(quote: string): RegExp {
  const chars = Array.from(quote, (c) =>
    c === '-' ? `[-${LINE_END_HYPHEN}]` : c.replace(/[.*+?^${}()|[\]\\/]/, '\\$&'),
  );
  // Each line-end hyphen is read on its own: either kept as "-" or removed.
  return new RegExp(chars.join(`${LINE_END_HYPHEN}?`), 'u');
}

/** Searches pdfPage joined to the page after it; onPage is the page the match starts on. */
export function findQuote(
  quote: string,
  pages: Map<number, string>,
  pdfPage: number,
): { found: boolean; onPage: number | null } {
  const wanted = normalise(quote).trim();
  const first = pages.get(pdfPage);
  if (wanted === '' || first === undefined) return { found: false, onPage: null };

  const match = quotePattern(wanted).exec(preparePage(`${first}\n${pages.get(pdfPage + 1) ?? ''}`));
  if (!match) return { found: false, onPage: null };

  const startsOnFirst = match.index < preparePage(first).trimEnd().length;
  return { found: true, onPage: startsOnFirst ? pdfPage : pdfPage + 1 };
}

interface Quoted {
  id: string;
  report: string;
  pdfPage: number;
  quote: string;
}

function readPages(dir: string): Map<number, string> {
  const pages = new Map<number, string>();
  if (!existsSync(dir)) return pages;
  for (const file of readdirSync(dir)) {
    const number = /^p(\d{3})\.txt$/.exec(file);
    if (number) pages.set(Number(number[1]), readFileSync(join(dir, file), 'utf8'));
  }
  return pages;
}

/** Returns one message per failing entry. A content file that does not exist yet is skipped. */
export function checkContent(root: string): string[] {
  const failures: string[] = [];
  const reports = new Map<string, Map<number, string>>();

  for (const file of ['content/bible/bible.json', 'content/voices.json']) {
    const path = join(root, file);
    if (!existsSync(path)) continue;

    for (const entry of JSON.parse(readFileSync(path, 'utf8')) as Quoted[]) {
      let pages = reports.get(entry.report);
      if (!pages) {
        pages = readPages(join(root, 'sources/text', entry.report));
        reports.set(entry.report, pages);
      }
      const where = `${file} ${entry.id}: ${entry.report} PDF page ${entry.pdfPage}`;
      if (!pages.has(entry.pdfPage)) {
        failures.push(`${where}: no extracted text (run bash tools/extract-sources.sh)`);
        continue;
      }
      const { found, onPage } = findQuote(entry.quote, pages, entry.pdfPage);
      if (!found) failures.push(`${where}: quote not found`);
      else if (onPage !== entry.pdfPage) failures.push(`${where}: quote is on PDF page ${onPage}`);
    }
  }
  return [...failures, ...checkCitations(root, reports)];
}

interface Cited extends Quoted { section: string; printedPage: number; hard: boolean }

/** The public citation list carries no quotes; the full bible, kept on disk, says whether it is true. */
function checkCitations(root: string, reports: Map<string, Map<number, string>>): string[] {
  const list = join(root, 'content/citations.json'), full = join(root, 'content/bible/bible.full.json');
  if (!existsSync(list) || !existsSync(full)) return [];
  const entries = JSON.parse(readFileSync(full, 'utf8')) as Cited[];
  return (JSON.parse(readFileSync(list, 'utf8')) as Omit<Cited, 'quote'>[]).flatMap((cited) => {
    const where = `content/citations.json ${cited.id}`;
    const entry = entries.find((e) => e.id === cited.id);
    if (!entry) return [`${where}: not in the full bible`];
    const wrong = (['report', 'section', 'printedPage', 'pdfPage', 'hard'] as const).filter((k) => entry[k] !== cited[k]);
    if (wrong.length) return [`${where}: ${wrong.join(', ')} differs from the full bible`];
    const pages = reports.get(entry.report) ?? readPages(join(root, 'sources/text', entry.report));
    reports.set(entry.report, pages);
    return findQuote(entry.quote, pages, entry.pdfPage).onPage === entry.pdfPage ? [] : [`${where}: its quote is not on that page`];
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const failures = checkContent(fileURLToPath(new URL('..', import.meta.url)));
  for (const failure of failures) console.error(failure);
  console.log(failures.length === 0 ? 'factcheck: ok' : `factcheck: ${failures.length} failed`);
  process.exitCode = failures.length === 0 ? 0 : 1;
}
