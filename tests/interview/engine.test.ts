import { expect, test } from 'vitest';
import type { Beat, InterviewScript, L10n, Move } from '../../src/content/types.ts';
import { applyMove, BAR_MAX, startInterview, type InterviewState } from '../../src/interview/engine.ts';

const l = (s: string): L10n => ({ en: s, ms: `${s} (ms)` });

function beat(n: number, fits: Move, opensWith: string[] = []): Beat {
  const reply = (m: Move) => l(`beat ${n} ${m}`);
  return {
    line: l(`line ${n}`), fits, opensWith,
    replies: {
      listen: reply('listen'), probe: reply('probe'), share: reply('share'),
      reassure: reply('reassure'), voice: reply('voice'),
    },
    says: { listen: l('a'), probe: l('b'), share: l('c'), reassure: l('d'), voice: l('e') },
    note: l('note'),
  };
}

function script(overrides: Partial<InterviewScript> = {}): InterviewScript {
  return {
    voiceId: 'v1', guard: 6, patience: 7,
    opening: l('opening'), consent: { ask: l('ask'), answer: l('answer') },
    beats: [beat(0, 'listen'), beat(1, 'reassure'), beat(2, 'probe')],
    politeAnswer: l('polite'), realStory: l('story'),
    ...overrides,
  };
}

const gated = (guard = 6) =>
  script({ guard, beats: [beat(0, 'listen'), beat(1, 'voice', ['v2']), beat(2, 'probe')] });

function play(s: InterviewScript, ...moves: Move[]): InterviewState {
  return moves.reduce((st, move) => applyMove(s, st, move), startInterview(s));
}

test('starts at rapport 2, guard 6, patience 7, beat 0, ongoing', () => {
  const s = script();
  expect(startInterview(s)).toEqual({
    rapport: 2, guard: 6, patience: 7, beat: 0, lastLine: s.opening, outcome: 'ongoing', tried: [],
  });
});

test('listen, reassure, probe wins on the third move', () => {
  const s = script();
  expect(play(s, 'listen', 'reassure').outcome).toBe('ongoing');
  expect(play(s, 'listen', 'reassure', 'probe')).toMatchObject({
    rapport: 8, guard: 3, patience: 4, outcome: 'story', lastLine: s.realStory,
  });
});

test('a reply comes from the beat the move was played on', () => {
  const s = script();
  expect(play(s, 'listen').lastLine).toBe(s.beats[0].replies.listen);
  expect(play(s, 'listen', 'share').lastLine).toBe(s.beats[1].replies.share);
});

test('probing too early raises guard by 2 and stays on the beat', () => {
  expect(play(script(), 'probe')).toMatchObject({ rapport: 2, guard: 8, beat: 0, patience: 6 });
});

test('seven non-fitting shares end in a polite answer', () => {
  const s = script();
  expect(play(s, ...Array<Move>(6).fill('share')).outcome).toBe('ongoing');
  const end = play(s, ...Array<Move>(7).fill('share'));
  expect(end).toMatchObject({ rapport: 2, guard: 6, patience: 0, outcome: 'polite' });
  expect(end.lastLine).toBe(s.politeAnswer);
});

test('bars never leave 0..10', () => {
  const high = play(script(), 'probe', 'probe', 'probe', 'probe');
  expect(high.guard).toBe(BAR_MAX);

  const s = script();
  const low = applyMove(s, { ...startInterview(s), rapport: 9, guard: 0 }, 'listen');
  expect(low).toMatchObject({ rapport: BAR_MAX, guard: 0 });
});

test('the last beat stays playable and its fitting move keeps counting', () => {
  const s = script({ beats: [beat(0, 'listen')] });
  expect(play(s, 'listen')).toMatchObject({ rapport: 4, guard: 5, beat: 0 });
  expect(play(s, 'listen', 'listen')).toMatchObject({ rapport: 6, guard: 4, beat: 0 });
});

test('winning on the last turn of patience counts as a story', () => {
  const s = script();
  expect(play(s, 'share', 'share', 'share', 'share', 'listen', 'reassure', 'probe')).toMatchObject({
    patience: 0, outcome: 'story',
  });
});

test('voice move with no voice held raises guard by 1', () => {
  expect(play(script(), 'voice')).toMatchObject({ rapport: 2, guard: 7, beat: 0, patience: 6 });
});

test('a voice move on a beat that asks for something else raises guard by 1', () => {
  const s = gated();
  expect(applyMove(s, startInterview(s), 'voice', 'v2')).toMatchObject({ rapport: 2, guard: 7, beat: 0 });
});

test('a voice-gated beat cannot be passed without the named voice', () => {
  const s = gated();
  const options: [Move, string?][] = [['listen'], ['probe'], ['share'], ['reassure'], ['voice'], ['voice', 'other']];
  const outcomes = new Set<string>();
  const walk = (st: InterviewState) => {
    if (st.outcome !== 'ongoing') {
      outcomes.add(st.outcome);
      return;
    }
    for (const [move, id] of options) walk(applyMove(s, st, move, id));
  };
  walk(startInterview(s));
  expect([...outcomes]).toEqual(['polite']);
});

test('the named voice opens a voice-gated beat', () => {
  const s = gated(7); // guarded enough that the voice alone does not end the interview
  const before = play(s, 'listen');
  const after = applyMove(s, before, 'voice', 'v2');
  expect(after).toMatchObject({
    rapport: before.rapport + 3, guard: before.guard - 2, beat: before.beat + 1,
  });
  expect(after.lastLine).toBe(s.beats[1].replies.voice);
});

test('moves after the end change nothing', () => {
  const s = script();
  const end = play(s, 'listen', 'reassure', 'probe');
  expect(applyMove(s, end, 'probe')).toEqual(end);
});

test('applyMove does not mutate the state passed in', () => {
  const s = script();
  const state = Object.freeze(startInterview(s));
  const copy = structuredClone(s);
  const next = applyMove(s, state, 'listen');
  expect(next).not.toBe(state);
  expect(state).toEqual(startInterview(copy));
  expect(s).toEqual(copy);
});
