// Faults that once passed every check, each made in a copy of the content that ships.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { validateContent, type Content } from '../../src/content/validate.ts';

const root = join(import.meta.dirname, '../..');
const json = <T>(file: string): T => JSON.parse(readFileSync(join(root, file), 'utf8')) as T;

const shipped = (): Content => ({
  voices: json('content/voices.json'),
  interviews: readdirSync(join(root, 'content/interviews')).sort().map((f) => json(`content/interviews/${f}`)),
  town: json('content/town.json'),
  bible: json('content/bible/bible.json'),
  briefing: json('content/briefing.json'),
  coach: json('content/coach.json'),
  world: json('content/world.json'),
  townsfolk: json('content/townsfolk.json'),
  citations: json('content/citations.json'),
  story: json('content/story.json'),
  extras: json('content/extras.json'),
  atlas: json('public/assets/atlas.json'),
});

function problems(change: (c: Required<Content>) => void): string {
  const c = shipped() as Required<Content>;
  change(c);
  return validateContent(c).join('\n');
}

const script = (c: Content, id: string) => c.interviews.find((s) => s.voiceId === id)!;
const A = 'ch-wrong-logo', B = 'ok-ptptn-debt';
/** Nobody gets past the first thing said without this voice. */
const gate = (c: Content, id: string, by: string) => {
  const first = script(c, id).beats[0]!;
  first.fits = 'voice';
  first.opensWith = [by];
  first.wrongVoice = first.line;
};

test('the shipped content has no problems', () => expect(problems(() => {})).toBe(''));

test('everyone to be interviewed stands in town exactly once, somewhere real', () => {
  expect(problems((c) => { c.town.npcs = c.town.npcs.filter((n) => n.voiceId !== A); })).toMatch(/voice ch-wrong-logo: is placed 0 times/);
  expect(problems((c) => { c.town.npcs.push({ ...c.town.npcs[0]! }); })).toMatch(/is placed 2 times/);
  expect(problems((c) => { c.town.npcs[0]!.map = 'slise'; })).toMatch(/unknown map slise/);
  expect(problems((c) => { c.town.npcs[0]!.facing = 'north' as 'up'; })).toMatch(/facing north/);
});

test('ids are not used twice and every interview is somebody\'s', () => {
  expect(problems((c) => { c.voices.push(c.voices[0]!); })).toMatch(/voices: id ch-wrong-logo is used twice/);
  expect(problems((c) => { c.interviews.push(script(c, A)); })).toMatch(/interviews: id ch-wrong-logo is used twice/);
  expect(problems((c) => { c.bible.push(c.bible[0]!); })).toMatch(/bible: id .* is used twice/);
  expect(problems((c) => { c.citations.push(c.citations[0]!); })).toMatch(/citations: id .* is used twice/);
  expect(problems((c) => { c.story.themes.push(c.story.themes[0]!); })).toMatch(/themes: id .* is used twice/);
  expect(problems((c) => { c.interviews.push({ ...script(c, A), voiceId: 'nobody' }); })).toMatch(/interview nobody: names no voice/);
});

test('every voice can still be won, whatever order the others allow', () => {
  expect(problems((c) => gate(c, A, A))).toMatch(/interview ch-wrong-logo: can never be won/);
  const circle = problems((c) => { gate(c, A, B); gate(c, B, A); });
  expect(circle).toMatch(/interview ch-wrong-logo: can never be won/);
  expect(circle).toMatch(/interview ok-ptptn-debt: can never be won/);
  expect(problems((c) => gate(c, A, B))).toBe('');
  const long = problems((c) => { const s = script(c, A); s.guard = 7; s.patience = 6; s.beats = s.beats.map(() => ({ ...s.beats[0]!, fits: 'voice', opensWith: [A], wrongVoice: s.opening })); });
  expect(long).toMatch(/can never be won/);
});

test('a team lead message must be one that can fall due', () => {
  expect(problems((c) => { c.story.messages[0]!.after = 99; })).toMatch(/messages: \[0\]\.after/);
});

test('every picture asked for has been drawn', () => {
  expect(problems((c) => { c.voices[0]!.character.sprite = 'ghost'; })).toMatch(/no sprite ghost/);
  expect(problems((c) => { c.voices[0]!.character.portrait = 'ghost'; })).toMatch(/no portrait ghost/);
  expect(problems((c) => { c.world.people[0]!.sprite = 'ghost'; })).toMatch(/no sprite ghost/);
  expect(problems((c) => { c.world.animals[0]!.sprite = 'ghost'; })).toMatch(/no animal ghost/);
  expect(problems((c) => { c.story.lead.portrait = 'ghost'; })).toMatch(/no portrait ghost/);
});

test('what a card says about its quote matches the bible', () => {
  expect(problems((c) => { c.voices[0]!.printedPage = 999; })).toMatch(/printedPage differs from bible/);
  expect(problems((c) => { c.voices[0]!.pdfPage = 999; })).toMatch(/pdfPage differs from bible/);
  expect(problems((c) => { c.voices[0]!.section = 'elsewhere'; })).toMatch(/section differs from bible/);
  expect(problems((c) => { c.voices[0]!.report = 'orang-kita'; })).toMatch(/report differs from bible/);
  const hard = problems((c) => { for (const v of c.voices) { v.hard = false; v.pairId = null; } });
  expect(hard).toMatch(/hard differs from bible/);
});

test('the sources shown to players name a real report and a page', () => {
  expect(problems((c) => { c.briefing.pages.find((p) => p.sources.length)!.sources[0]!.report = 'nope' as 'orang-kita'; })).toMatch(/sources\[0\]/);
  expect(problems((c) => { c.story.advert.sources = [{ report: 'orang-kita', printedPage: 1, pdfPage: 0 }]; })).toMatch(/story advert: sources\[0\]/);
  expect(problems((c) => { c.story.messages[0]!.sources = [{ report: 'orang-kita', printedPage: -1, pdfPage: 3 }]; })).toMatch(/messages\[0\]: sources\[0\]/);
});

test('the contact does not name how many voices were heard: five or six may be', () => {
  const ready = shipped().story!.contact.ready;
  for (const line of [ready.en, ready.ms]) expect(line).not.toMatch(/\b(five|six|lima|enam)\b/i);
});
