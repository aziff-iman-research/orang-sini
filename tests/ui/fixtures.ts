// Two paired voices and one on its own, with scripts short enough to play in a test.
import type { Beat, InterviewScript, Move, Voice } from '../../src/content/types.ts';

const l = (s: string) => ({ en: `${s} en`, ms: `${s} ms` });

const voice = (id: string, more: Partial<Voice> = {}): Voice => ({
  id, bibleId: id, report: 'orang-kita', printedPage: 16, pdfPage: 17, section: 'Section 1',
  quote: `The quote of ${id}.`, quoteLang: 'en', quoteGloss: `Petikan ${id}.`, framing: l(`framing ${id}`),
  character: { name: `Name ${id}`, place: l(`place ${id}`), blurb: l(`blurb ${id}`), sprite: 'townsperson01', portrait: 'townsperson01' },
  hard: false, pairId: null, ...more,
});

export const solo = voice('solo', { quote: 'Tak kisah [no matter] lah.', quoteLang: 'ms', quoteGloss: 'No matter at all.' });
export const first = voice('first', { pairId: 'second' });
export const second = voice('second', { report: 'kosj-indian', printedPage: 20, hard: true, pairId: 'first' });
export const voices: Voice[] = [solo, first, second];

const beat = (name: string, fits: Move, opensWith: string[] = []): Beat => ({
  line: l(`line ${name}`), fits, opensWith,
  replies: {
    listen: l(`${name} listen`), probe: l(`${name} probe`), share: l(`${name} share`),
    reassure: l(`${name} reassure`), voice: l(`${name} voice`),
  },
  says: {
    listen: l(`${name} I listen`), probe: l(`${name} I probe`), share: l(`${name} I share`),
    reassure: l(`${name} I reassure`), voice: l(`${name} I borrow`),
  },
  note: l(`note ${name}`),
});

export const script = (voiceId: string, beats = [beat('a', 'listen'), beat('b', 'reassure'), beat('c', 'probe')]): InterviewScript => ({
  voiceId, guard: 6, patience: 7, opening: l('opening'), consent: { ask: l('ask'), answer: l('agreed') },
  beats, politeAnswer: l('polite'), realStory: l('story'),
});

export const gated = script('second', [beat('g', 'voice', ['first']), beat('h', 'listen'), beat('i', 'probe')]);
export const scripts: InterviewScript[] = [script('solo'), script('first'), gated];

const keys = ['from', 'consent', 'bars', 'cue', 'listen', 'probe', 'share', 'reassure', 'voice', 'won', 'lost'] as const;
export const coach = Object.fromEntries(keys.map((k) => [k, l(`coach ${k}`)])) as Record<(typeof keys)[number], ReturnType<typeof l>>;
