// Schema and rule checks for the game's content files. `npm run validate` runs this file.
import {
  COACH_KEYS, CONTACT_ID, type Screen, type Story, type Extras, type BibleEntry, type Briefing, type Citation, type Coach, type InterviewScript, type L10n,
  type Move, type Said, type TownData, type Townsfolk, type Voice, type World,
} from './types.ts';

const MOVES: Move[] = ['listen', 'probe', 'share', 'reassure', 'voice'];

export interface Content {
  voices: Voice[];
  interviews: InterviewScript[];
  town: TownData;
  bible: BibleEntry[];
  briefing?: Briefing;
  coach?: Coach;
  world?: World;
  townsfolk?: Townsfolk;
  citations?: Citation[];
  story?: Story;
  extras?: Extras;
}

const blank = (s: unknown) => typeof s !== 'string' || s.trim() === '';

/** Returns one message per problem; empty when the content is valid. */
export function validateContent({ voices, interviews, town, bible, briefing, coach, world, townsfolk, story, extras, citations = [] }: Content): string[] {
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
    text(where, 'consent.ask', s.consent?.ask);
    text(where, 'consent.answer', s.consent?.answer);
    text(where, 'politeAnswer', s.politeAnswer);
    text(where, 'realStory', s.realStory);
    text(where, 'again', s.again);

    beats.forEach((beat, i) => {
      const field = `beats[${i}]`;
      text(where, `${field}.line`, beat.line);
      text(where, `${field}.note`, beat.note);
      if (beat.fits === 'voice') text(where, `${field}.wrongVoice`, beat.wrongVoice);
      for (const move of MOVES) {
        text(where, `${field}.replies.${move}`, beat.replies?.[move]);
        text(where, `${field}.says.${move}`, beat.says?.[move]);
      }
      // Identities stay confidential: a borrowed voice is never named aloud.
      for (const lang of ['en', 'ms'] as const) {
        for (const { character } of voices) {
          const named = new RegExp(`(?<!\\p{L})${character.name}(?!\\p{L})`, 'iu');
          if (named.test(beat.says?.voice?.[lang] ?? '')) {
            problems.push(`${where}: ${field}.says.voice.${lang} names ${character.name}`);
          }
        }
      }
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

  if (briefing) {
    if (!briefing.pages?.length) problems.push('briefing: has no pages');
    for (const page of briefing.pages ?? []) {
      const where = `briefing page ${page.id}`;
      text(where, 'title', page.title);
      if (!page.body?.length) problems.push(`${where}: has no body`);
      (page.body ?? []).forEach((para, i) => text(where, `body[${i}]`, para));
      (page.detail ?? []).forEach((para, i) => text(where, `detail[${i}]`, para));
    }
  }
  if (coach) for (const key of COACH_KEYS) text('coach', key, coach[key]);

  text('town', 'name', town.name);
  for (const npc of town.npcs ?? []) {
    if (!byId.has(npc.voiceId)) problems.push(`town: npc names unknown voice ${npc.voiceId}`);
  }

  if (world && townsfolk) {
    const said = (where: string, field: string, lines: Said[] | undefined) => {
      if (!lines?.length) problems.push(`${where}: has no ${field}`);
      (lines ?? []).forEach((line, i) => {
        text(where, `${field}[${i}]`, line.text);
        if (line.cite === undefined) return;
        const entry = citations.find((c) => c.id === line.cite);
        if (!entry) problems.push(`${where}: cites ${line.cite}, which is not on the citation list`);
        else if (entry.hard) problems.push(`${where}: cites a hard finding, ${line.cite}`);
      });
    };
    const seen = new Set<string>();
    const pair = <T>(kind: string, spots: { id: string }[], words: Record<string, T>, check: (where: string, w: T) => void) => {
      for (const { id } of spots) {
        if (seen.has(id)) problems.push(`world: id ${id} is used twice`);
        seen.add(id);
        const entry = words[id];
        if (entry === undefined) problems.push(`${kind} ${id}: has no words`);
        else check(`${kind} ${id}`, entry);
      }
      for (const id of Object.keys(words)) {
        if (!spots.some((s) => s.id === id)) problems.push(`${kind} ${id}: has words but is not placed`);
      }
    };
    for (const p of world.people ?? []) {
      if (p.behind && townsfolk.people?.[p.id]?.lines?.some((l) => l.cite !== undefined)) {
        problems.push(`person ${p.id}: a stall holder carries no study finding`);
      }
    }
    // The contact's words are part of the story.
    pair('person', (world.people ?? []).filter((p) => p.id !== CONTACT_ID), townsfolk.people ?? {}, (where, p) => { text(where, 'name', p.name); said(where, 'lines', p.lines); });
    pair('thing', world.things ?? [], townsfolk.things ?? {}, (where, t) => { text(where, 'title', t.title); said(where, 'body', t.body); });
    pair('animal', world.animals ?? [], townsfolk.animals ?? {}, (where, a) => text(where, 'line', a.line));
    const doors = world.doors ?? [];
    for (const d of doors) {
      if (!doors.some((back) => back.map === d.to.map && back.to.map === d.map)) {
        problems.push(`world: door ${d.map} ${d.x},${d.y} leads to ${d.to.map} with no way back`);
      }
    }
  }

  if (story) {
    const screen = (where: string, s: Screen | undefined) => {
      text(where, 'title', s?.title);
      if (!s?.body?.length) problems.push(`${where}: has no body`);
      (s?.body ?? []).forEach((para, i) => text(where, `body[${i}]`, para));
    };
    const lines = (where: string, field: string, list: L10n[] | undefined) => {
      if (!list?.length) problems.push(`${where}: has no ${field}`);
      (list ?? []).forEach((l, i) => text(where, `${field}[${i}]`, l));
    };
    screen('story advert', story.advert);
    text('story advert', 'apply', story.advert?.apply);
    text('story hiring', 'opening', story.hiring?.opening);
    text('story hiring', 'closing', story.hiring?.closing);
    if (!story.hiring?.questions?.length) problems.push('story hiring: has no questions');
    (story.hiring?.questions ?? []).forEach((q, i) => {
      text('story hiring', `questions[${i}].ask`, q.ask);
      if (!(q.replies?.length >= 2)) problems.push(`story hiring: questions[${i}] needs two replies`);
      (q.replies ?? []).forEach((r, j) => {
        text('story hiring', `questions[${i}].replies[${j}].says`, r.says);
        text('story hiring', `questions[${i}].replies[${j}].answer`, r.answer);
      });
    });
    screen('story bus', story.bus);
    text('story lead', 'name', story.lead?.name);
    text('story contact', 'name', story.contact?.name);
    lines('story contact', 'arrival', story.contact?.arrival);
    for (const key of ['waiting', 'ready', 'after'] as const) text('story contact', key, story.contact?.[key]);
    for (const v of voices) text('story hints', v.id, story.hints?.[v.id]);
    for (const id of Object.keys(story.hints ?? {})) {
      if (!byId.has(id)) problems.push(`story hints: ${id} names no voice`);
    }
    (story.messages ?? []).forEach((m, i) => {
      lines('story messages', `[${i}].body`, m.body);
      (m.detail ?? []).forEach((d, j) => text('story messages', `[${i}].detail[${j}]`, d));
    });
    if (!(story.themes?.length >= 4)) problems.push('story themes: needs at least 4');
    (story.themes ?? []).forEach((th) => text('story themes', th.id, th.label));
    screen('story writeup', story.writeup);
    text('story writeup', 'pick', story.writeup?.pick);
    text('story writeup', 'filed', story.writeup?.filed);
    for (const key of ['title', 'intro', 'shared', 'apart'] as const) text('story report', key, story.report?.[key]);
    lines('story ending', 'lines', story.ending?.lines);
  }

  if (extras) {
    const lines = (where: string, list: L10n[] | undefined) => {
      if (!list?.length) problems.push(`${where}: is empty`);
      (list ?? []).forEach((l, i) => text(where, `[${i}]`, l));
    };
    const spots = new Set((world?.thoughts ?? []).map((s) => s.id));
    for (const id of spots) text('extras thoughts', id, extras.thoughts?.[id]);
    for (const id of Object.keys(extras.thoughts ?? {})) {
      if (!spots.has(id)) problems.push(`extras thoughts: ${id} has words but is not placed`);
    }
    for (const v of voices) text('extras goodbyes', v.id, extras.goodbyes?.[v.id]);
    for (const key of ['title', 'safe', 'shelf'] as const) text('extras end', key, extras.end?.[key]);
    lines('extras end.postcard', extras.end?.postcard);
    const e = extras.errand;
    const people = new Set((world?.people ?? []).map((p) => p.id));
    for (const id of [e?.giver, ...Object.keys(e?.takers ?? {})]) {
      if (!id || !people.has(id)) problems.push(`extras errand: ${id} is nobody in town`);
    }
    lines('extras errand.ask', e?.ask);
    lines('extras errand.thanks', e?.thanks);
    for (const key of ['accept', 'waiting', 'after'] as const) text('extras errand', key, e?.[key]);
    for (const [id, l] of Object.entries(e?.takers ?? {})) text('extras errand', id, l);
    text('extras', 'friend', extras.friend);
    text('extras rooftop', 'title', extras.rooftop?.title);
    lines('extras rooftop.body', extras.rooftop?.body);
    text('extras', 'farewell', extras.farewell);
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
  const briefing = read<Briefing>('content/briefing.json', { pages: [] });
  const coach = read<Coach>('content/coach.json', {} as Coach);
  const world = read<World>('content/world.json', { doors: [], people: [], things: [], animals: [] });
  const townsfolk = read<Townsfolk>('content/townsfolk.json', { people: {}, things: {}, animals: {} });
  const citations = read<Citation[]>('content/citations.json', []);
  const extras = existsSync(join(root, 'content/extras.json')) ? read<Extras>('content/extras.json', {} as Extras) : undefined;
  const story = existsSync(join(root, 'content/story.json')) ? read<Story>('content/story.json', {} as Story) : undefined;
  return [...problems, ...validateContent({ voices, interviews, town, bible, briefing, coach, world, townsfolk, citations, story, extras })];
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
