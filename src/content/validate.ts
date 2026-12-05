// Schema and rule checks for the game's content files. `npm run validate` runs this file.
import type { BibleEntry, InterviewScript, L10n, Move, TownData, Voice } from './types.ts';

const MOVES: Move[] = ['listen', 'probe', 'share', 'reassure', 'voice'];

export interface Content {
  voices: Voice[];
  interviews: InterviewScript[];
  town: TownData;
  bible: BibleEntry[];
}

const blank = (s: unknown) => typeof s !== 'string' || s.trim() === '';

/** Returns one message per problem; empty when the content is valid. */
export function validateContent({ voices, interviews, town, bible }: Content): string[] {
  const problems: string[] = [];
  const byId = new Map(voices.map((v) => [v.id, v]));
  const text = (where: string, field: string, value: L10n | undefined) => {
    for (const lang of ['en', 'ms'] as const) {
      if (blank(value?.[lang])) problems.push(`${where}: ${field}.${lang} is empty`);
    }
  };

  for (const v of voices) {
    const where = `voice ${v.id}`;
    const entry = bible.find((b) => b.id === v.bibleId);
    if (!entry) problems.push(`${where}: bible entry ${v.bibleId} does not exist`);
    else if (entry.quote !== v.quote) problems.push(`${where}: quote differs from bible entry ${v.bibleId}`);

    if (blank(v.quote)) problems.push(`${where}: quote is empty`);
    if (v.quoteLang !== 'en' && v.quoteLang !== 'ms') problems.push(`${where}: quoteLang must be 'en' or 'ms'`);
    if (blank(v.quoteGloss)) problems.push(`${where}: quoteGloss is empty`);
    text(where, 'framing', v.framing);
    text(where, 'character.place', v.character?.place);
    text(where, 'character.blurb', v.character?.blurb);

    if (v.hard && !v.pairId) problems.push(`${where}: hard quote has no pair`);
    if (v.pairId) {
      const pair = byId.get(v.pairId);
      if (!pair) problems.push(`${where}: pairId ${v.pairId} names no voice`);
      else {
        if (pair.pairId !== v.id) problems.push(`${where}: pair ${pair.id} does not point back`);
        if (pair.report === v.report) problems.push(`${where}: pair ${pair.id} is from the same report`);
      }
    }
    if (!interviews.some((s) => s.voiceId === v.id)) problems.push(`${where}: has no interview`);
  }

  for (const s of interviews) {
    const where = `interview ${s.voiceId}`;
    const beats = s.beats ?? [];
    if (beats.length < 3) problems.push(`${where}: needs at least 3 beats`);
    if (!(s.guard >= 4 && s.guard <= 7)) problems.push(`${where}: guard must be 4 to 7`);
    if (!(s.patience >= 6 && s.patience <= 8)) problems.push(`${where}: patience must be 6 to 8`);
    text(where, 'opening', s.opening);
    text(where, 'politeAnswer', s.politeAnswer);
    text(where, 'realStory', s.realStory);

    beats.forEach((beat, i) => {
      const field = `beats[${i}]`;
      text(where, `${field}.line`, beat.line);
      for (const move of MOVES) text(where, `${field}.replies.${move}`, beat.replies?.[move]);
      if (!MOVES.includes(beat.fits)) problems.push(`${where}: ${field}.fits is not a move`);
      const opensWith = beat.opensWith ?? [];
      if (beat.fits === 'voice' && opensWith.length === 0) {
        problems.push(`${where}: ${field} fits 'voice' but opensWith is empty`);
      }
      for (const id of opensWith) {
        if (!byId.has(id)) problems.push(`${where}: ${field}.opensWith names unknown voice ${id}`);
      }
    });
  }

  text('town', 'name', town.name);
  for (const npc of town.npcs ?? []) {
    if (!byId.has(npc.voiceId)) problems.push(`town: npc names unknown voice ${npc.voiceId}`);
  }

  return problems;
}

/**
 * Reads the content files under root and validates them. Until at least one of voices.json,
 * town.json or an interview exists there is no game content to check.
 */
export async function validateRoot(root: string): Promise<string[]> {
  const { existsSync, readdirSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const problems: string[] = [];

  const read = <T>(file: string, fallback: T): T => {
    const path = join(root, file);
    if (!existsSync(path)) {
      problems.push(`${file}: missing`);
      return fallback;
    }
    try {
      const data: unknown = JSON.parse(readFileSync(path, 'utf8'));
      if (data !== null && typeof data === 'object' && Array.isArray(data) === Array.isArray(fallback)) {
        return data as T;
      }
      problems.push(`${file}: expected ${Array.isArray(fallback) ? 'a list' : 'an object'}`);
    } catch (error) {
      problems.push(`${file}: not valid JSON (${(error as Error).message})`);
    }
    return fallback;
  };

  const dir = join(root, 'content/interviews');
  const scripts = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
  const started = scripts.length > 0
    || ['content/voices.json', 'content/town.json'].some((f) => existsSync(join(root, f)));
  if (!started) return [];

  const voices = read<Voice[]>('content/voices.json', []);
  const interviews = scripts.flatMap((f) => {
    const script = read<InterviewScript | null>(`content/interviews/${f}`, null);
    return script ? [script] : [];
  });
  const town = read<TownData>('content/town.json', { name: { en: '-', ms: '-' }, npcs: [] });
  const bible = read<BibleEntry[]>('content/bible/bible.json', []);
  return [...problems, ...validateContent({ voices, interviews, town, bible })];
}

async function main(): Promise<void> {
  if (typeof process === 'undefined' || !process.argv[1]) return;
  const { fileURLToPath } = await import('node:url');
  if (fileURLToPath(import.meta.url) !== process.argv[1]) return;

  const problems = await validateRoot(fileURLToPath(new URL('../..', import.meta.url)));
  for (const problem of problems) console.error(problem);
  console.log(problems.length === 0 ? 'validate: ok' : `validate: ${problems.length} problems`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}

void main();
