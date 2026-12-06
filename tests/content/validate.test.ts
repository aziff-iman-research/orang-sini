import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import type { BibleEntry, Citation, InterviewScript, L10n, TownData, Townsfolk, Voice, World } from '../../src/content/types.ts';
import { validateContent, validateRoot } from '../../src/content/validate.ts';

const l = (s: string): L10n => ({ en: s, ms: `${s} (ms)` });

function voice(id: string, report: Voice['report'], pairId: string | null): Voice {
  return {
    id, bibleId: `b-${id}`, report,
    printedPage: 1, pdfPage: 3, section: '1',
    quote: `quote of ${id}`, quoteLang: 'en', quoteGloss: `petikan ${id}`,
    framing: l('framing'),
    character: { name: 'Mei', place: l('stall'), blurb: l('blurb'), sprite: id, portrait: id },
    hard: false, pairId,
  };
}

function bibleFor(v: Voice): BibleEntry {
  return {
    id: v.bibleId, report: v.report, section: v.section,
    pdfPage: v.pdfPage, printedPage: v.printedPage,
    quote: v.quote, framing: 'framing', hard: v.hard, about: null,
  };
}

function interview(voiceId: string): InterviewScript {
  const beat = () => ({
    line: l('line'),
    fits: 'listen' as const,
    opensWith: [] as string[],
    replies: { listen: l('a'), probe: l('b'), share: l('c'), reassure: l('d'), voice: l('e') },
    says: { listen: l('f'), probe: l('g'), share: l('h'), reassure: l('i'), voice: l('j') },
    note: l('note'),
    wrongVoice: l('wrong'),
  });
  return {
    voiceId, guard: 6, patience: 7,
    opening: l('opening'), consent: { ask: l('ask'), answer: l('answer') }, beats: [beat(), beat(), beat()],
    politeAnswer: l('polite'), realStory: l('story'), again: l('again'),
  };
}

function fixture() {
  const voices = [voice('v-a', 'orang-kita', 'v-b'), voice('v-b', 'kosj-indian', 'v-a')];
  const town: TownData = {
    name: l('town'),
    npcs: [
      { voiceId: 'v-a', map: 'slice', x: 1, y: 1, facing: 'down' },
      { voiceId: 'v-b', map: 'slice', x: 2, y: 1, facing: 'down' },
    ],
  };
  return { voices, interviews: voices.map((v) => interview(v.id)), town, bible: voices.map(bibleFor) };
}

type Fixture = ReturnType<typeof fixture>;

function problems(change: (c: Fixture) => void): string[] {
  const c = fixture();
  change(c);
  return validateContent(c);
}

const mentions = (pattern: RegExp) => expect.arrayContaining([expect.stringMatching(pattern)]);

test('a minimal fixture of two paired voices is valid', () => {
  expect(validateContent(fixture())).toEqual([]);
});

test('flags a quote that differs from the bible entry', () => {
  expect(problems((c) => { c.voices[0].quote = 'changed'; })).toEqual(mentions(/v-a.*quote differs/));
});

test('flags a voice whose bible entry does not exist', () => {
  expect(problems((c) => { c.voices[0].bibleId = 'nope'; })).toEqual(mentions(/v-a.*bible entry/));
});

test('flags a hard voice with no pair', () => {
  const out = problems((c) => {
    c.voices[0].hard = true;
    c.voices[0].pairId = null;
    c.voices[1].pairId = null;
  });
  expect(out).toEqual(mentions(/v-a.*hard.*pair/));
});

test('flags a pairId that names no voice', () => {
  expect(problems((c) => { c.voices[0].pairId = 'ghost'; })).toEqual(mentions(/v-a.*ghost/));
});

test('flags a pair that does not point back', () => {
  expect(problems((c) => { c.voices[1].pairId = null; })).toEqual(mentions(/v-a.*point back/));
});

test('flags a pair whose voices share a report', () => {
  const out = problems((c) => {
    c.voices[1].report = 'orang-kita';
    c.bible[1].report = 'orang-kita';
  });
  expect(out).toEqual(mentions(/v-a.*same report/));
});

test.each<[string, (c: Fixture) => void, RegExp]>([
  ['quoteGloss', (c) => { c.voices[0].quoteGloss = '  '; }, /v-a.*quoteGloss/],
  ['framing.ms', (c) => { c.voices[0].framing.ms = ''; }, /v-a.*framing\.ms/],
  ['character.place.en', (c) => { c.voices[0].character.place.en = '  '; }, /v-a.*place\.en/],
  ['character.blurb.ms', (c) => { c.voices[0].character.blurb.ms = ''; }, /v-a.*blurb\.ms/],
  ['opening.en', (c) => { c.interviews[0].opening.en = ''; }, /v-a.*opening\.en/],
  ['politeAnswer.ms', (c) => { c.interviews[0].politeAnswer.ms = ''; }, /v-a.*politeAnswer\.ms/],
  ['realStory.en', (c) => { c.interviews[0].realStory.en = ''; }, /v-a.*realStory\.en/],
  ['beat line', (c) => { c.interviews[0].beats[1].line.ms = ''; }, /v-a.*beats\[1\]\.line\.ms/],
  ['beat reply', (c) => { c.interviews[0].beats[2].replies.share.en = ''; }, /v-a.*replies\.share\.en/],
  ['missing reply', (c) => { delete (c.interviews[0].beats[0].replies as Partial<Record<string, L10n>>).voice; }, /v-a.*replies\.voice\.en/],
  ['town name', (c) => { c.town.name.ms = ''; }, /town.*name\.ms/],
])('flags an empty string: %s', (_label, change, pattern) => {
  expect(problems(change)).toEqual(mentions(pattern));
});

test.each(['en', 'ms'] as const)('accepts quoteLang %s', (lang) => {
  expect(problems((c) => { c.voices[0].quoteLang = lang; })).toEqual([]);
});

test.each(['', 'zh', undefined])('flags quoteLang %s', (lang) => {
  const out = problems((c) => { (c.voices[0] as { quoteLang: unknown }).quoteLang = lang; });
  expect(out).toEqual(mentions(/v-a.*quoteLang/));
});

test('flags a missing quoteGloss', () => {
  const out = problems((c) => { delete (c.voices[0] as Partial<Voice>).quoteGloss; });
  expect(out).toEqual(mentions(/v-a.*quoteGloss/));
});

test('flags an interview with fewer than 3 beats', () => {
  expect(problems((c) => { c.interviews[0].beats.pop(); })).toEqual(mentions(/v-a.*3 beats/));
});

test.each([3, 8])('flags guard %i', (guard) => {
  expect(problems((c) => { c.interviews[0].guard = guard; })).toEqual(mentions(/v-a.*guard/));
});

test.each([5, 9])('flags patience %i', (patience) => {
  expect(problems((c) => { c.interviews[0].patience = patience; })).toEqual(mentions(/v-a.*patience/));
});

test.each([[4, 6], [7, 8]])('accepts guard %i and patience %i', (guard, patience) => {
  expect(problems((c) => { Object.assign(c.interviews[0], { guard, patience }); })).toEqual([]);
});

test('flags a voice-gated beat with empty opensWith', () => {
  expect(problems((c) => { c.interviews[0].beats[0].fits = 'voice'; })).toEqual(mentions(/v-a.*opensWith/));
});

test('flags opensWith naming an unknown voice', () => {
  const out = problems((c) => {
    c.interviews[0].beats[0].fits = 'voice';
    c.interviews[0].beats[0].opensWith = ['ghost'];
  });
  expect(out).toEqual(mentions(/v-a.*ghost/));
});

test('flags a voice with no interview', () => {
  expect(problems((c) => { c.interviews.pop(); })).toEqual(mentions(/v-b.*no interview/));
});

test('flags an npc naming an unknown voice', () => {
  expect(problems((c) => { c.town.npcs[0].voiceId = 'ghost'; })).toEqual(mentions(/ghost/));
});

let root = '';
afterEach(() => {
  if (root) rmSync(root, { recursive: true, force: true });
  root = '';
});

function tree(files: Record<string, unknown>): string {
  root = mkdtempSync(join(tmpdir(), 'validate-'));
  for (const [file, data] of Object.entries(files)) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), typeof data === 'string' ? data : JSON.stringify(data));
  }
  return root;
}

test('a repository with no content files yet is valid', async () => {
  expect(await validateRoot(tree({}))).toEqual([]);
});

test('a bible on its own is not yet game content', async () => {
  expect(await validateRoot(tree({ 'content/bible/bible.json': [] }))).toEqual([]);
});

test('reads content files from disk', async () => {
  const c = fixture();
  const dir = tree({
    'content/voices.json': c.voices,
    'content/interviews/v-a.json': c.interviews[0],
    'content/interviews/v-b.json': c.interviews[1],
    'content/town.json': c.town,
    'content/bible/bible.json': c.bible,
    'content/briefing.json': briefing(),
    'content/coach.json': coach(),
    'content/world.json': world(),
    'content/townsfolk.json': townsfolk(),
    'content/citations.json': citations(),
  });
  expect(await validateRoot(dir)).toEqual([]);
});

test('reports missing and unparseable files instead of throwing', async () => {
  const out = await validateRoot(tree({ 'content/voices.json': 'not json' }));
  expect(out).toEqual(mentions(/voices\.json.*JSON/));
  expect(out).toEqual(mentions(/town\.json.*missing/));
});

const coachKeys = ['from', 'consent', 'bars', 'cue', 'listen', 'probe', 'share', 'reassure', 'voice', 'won', 'lost'] as const;
const coach = () => Object.fromEntries(coachKeys.map((k) => [k, l(k)])) as Record<(typeof coachKeys)[number], L10n>;
const briefing = () => ({ pages: [{ id: 'who', title: l('t'), body: [l('b')], sources: [] }] });

test('the conversation needs the player\'s lines, a field note and the consent exchange', () => {
  expect(problems((c) => { delete (c.interviews[0]!.beats[0]!.says as Partial<Record<string, L10n>>).share; }))
    .toEqual(mentions(/interview v-a.*says\.share/));
  expect(problems((c) => { c.interviews[0]!.beats[1]!.note.ms = ''; })).toEqual(mentions(/interview v-a.*note\.ms/));
  expect(problems((c) => { c.interviews[0]!.consent.ask.en = ' '; })).toEqual(mentions(/interview v-a.*consent\.ask\.en/));
});

test('bringing up a voice never names who it came from', () => {
  expect(problems((c) => { c.interviews[0]!.beats[0]!.says.voice = l('MEI told me something'); }))
    .toEqual(mentions(/interview v-a.*says\.voice\.en names Mei/));
  expect(problems((c) => { c.interviews[0]!.beats[0]!.says.voice = l('Meiliza is not a match'); })).toEqual([]);
});

test('the briefing and the coach must be complete in both languages', () => {
  expect(validateContent({ ...fixture(), briefing: briefing(), coach: coach() })).toEqual([]);
  const noMs = briefing(); noMs.pages[0]!.body[0]!.ms = '';
  expect(validateContent({ ...fixture(), briefing: noMs })).toEqual(mentions(/briefing page who: body\[0\]\.ms/));
  expect(validateContent({ ...fixture(), briefing: { pages: [] } })).toEqual(mentions(/briefing: has no pages/));
  const short = coach() as Partial<Record<string, L10n>>; delete short.bars;
  expect(validateContent({ ...fixture(), coach: short as ReturnType<typeof coach> })).toEqual(mentions(/coach: bars\.en/));
});

const world = (): World => ({
  doors: [
    { map: 'slice', x: 1, y: 1, to: { map: 'in', x: 1, y: 2, facing: 'up' } },
    { map: 'in', x: 1, y: 3, to: { map: 'slice', x: 1, y: 2, facing: 'down' } },
  ],
  people: [{ id: 'p', map: 'slice', x: 4, y: 4, facing: 'down', sprite: 's' }],
  things: [{ id: 't', map: 'in', x: 5, y: 5 }],
  animals: [{ id: 'a', map: 'in', x: 6, y: 6, sprite: 'dog', roam: 0 }],
});
const townsfolk = (): Townsfolk => ({
  people: { p: { name: l('n'), lines: [{ text: l('x'), cite: 'c' }] } },
  things: { t: { title: l('t'), body: [{ text: l('y') }] } },
  animals: { a: { line: l('woof') } },
});
const citations = (): Citation[] => [{ id: 'c', report: 'orang-kita', section: 'S', printedPage: 1, pdfPage: 2, hard: false }];
const townProblems = (change: (w: World, f: Townsfolk, c: Citation[]) => void) => {
  const w = world(), f = townsfolk(), c = citations();
  change(w, f, c);
  return validateContent({ ...fixture(), world: w, townsfolk: f, citations: c });
};

test('a complete town passes', () => expect(townProblems(() => {})).toEqual([]));

test('a town finding must be on the citation list and not a hard one', () => {
  expect(townProblems((_w, f) => { f.people.p!.lines[0]!.cite = 'other'; })).toEqual(mentions(/person p.*cites other/));
  expect(townProblems((_w, _f, c) => { c[0]!.hard = true; })).toEqual(mentions(/person p.*hard/));
});

test('everyone placed needs words, and all words a place', () => {
  expect(townProblems((_w, f) => { delete f.things.t; })).toEqual(mentions(/thing t.*no words/));
  expect(townProblems((w) => { w.animals = []; })).toEqual(mentions(/animal a.*not placed/));
  expect(townProblems((_w, f) => { f.people.p!.lines[0]!.text.ms = ''; })).toEqual(mentions(/person p.*lines\[0\]\.ms/));
});

test('ids are not shared and every door leads somewhere with a way back', () => {
  expect(townProblems((w) => { w.things.push({ id: 'p', map: 'in', x: 7, y: 7 }); })).toEqual(mentions(/id p is used twice/));
  expect(townProblems((w) => { w.doors.pop(); })).toEqual(mentions(/door slice 1,1.*no way back/));
});
