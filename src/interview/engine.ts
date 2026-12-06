// The interview state machine. Pure: every move returns a new state.
import type { InterviewScript, L10n, Move } from '../content/types.ts';

export const START_RAPPORT = 2, WIN_MARGIN = 4, BAR_MAX = 10;

export interface InterviewState {
  rapport: number; guard: number; patience: number; beat: number;
  lastLine: L10n; outcome: 'ongoing' | 'story' | 'polite';
  tried: Move[];   // approaches that have missed since the talk last moved on
}

export function startInterview(s: InterviewScript): InterviewState {
  return {
    rapport: START_RAPPORT, guard: s.guard, patience: s.patience, beat: 0,
    lastLine: s.opening, outcome: 'ongoing', tried: [],
  };
}

const clamp = (n: number) => Math.min(BAR_MAX, Math.max(0, n));

function effect(
  fits: Move, opensWith: string[], move: Move, usedVoiceId: string | undefined,
): { rapport: number; guard: number; advance: boolean } {
  if (move === 'voice') {
    return fits === 'voice' && usedVoiceId !== undefined && opensWith.includes(usedVoiceId)
      ? { rapport: 3, guard: -2, advance: true }
      : { rapport: 0, guard: 1, advance: false };
  }
  if (move === fits) return { rapport: 2, guard: -1, advance: true };
  return { rapport: 0, guard: move === 'probe' ? 2 : 0, advance: false };
}

/** True when this approach has just been tried here and missed. A voice is a different one each time. */
export const isRepeat = (st: InterviewState, move: Move): boolean => move !== 'voice' && st.tried.includes(move);

/** What the person answers: the line written for the move, or for a wrong voice, or for the same thing again. */
export function replyTo(s: InterviewScript, st: InterviewState, move: Move, usedVoiceId?: string): L10n {
  const beat = s.beats[st.beat]!;
  if (isRepeat(st, move) && s.again) return s.again;
  const wrong = move === 'voice' && beat.fits === 'voice' && !beat.opensWith.includes(usedVoiceId ?? '');
  return (wrong && beat.wrongVoice) || beat.replies[move];
}

export function applyMove(
  s: InterviewScript, st: InterviewState, move: Move, usedVoiceId?: string,
): InterviewState {
  if (st.outcome !== 'ongoing') return st;

  const beat = s.beats[st.beat];
  const change = effect(beat.fits, beat.opensWith, move, usedVoiceId);
  const next: InterviewState = {
    rapport: clamp(st.rapport + change.rapport),
    guard: clamp(st.guard + change.guard),
    patience: st.patience - 1,
    beat: change.advance ? Math.min(st.beat + 1, s.beats.length - 1) : st.beat,
    lastLine: replyTo(s, st, move, usedVoiceId),
    outcome: 'ongoing',
    tried: change.advance ? [] : [...st.tried, move],
  };

  if (next.rapport - next.guard >= WIN_MARGIN) return { ...next, outcome: 'story', lastLine: s.realStory };
  if (next.patience <= 0) return { ...next, outcome: 'polite', lastLine: s.politeAnswer };
  return next;
}

const MOVES: Move[] = ['listen', 'probe', 'share', 'reassure', 'voice'];

/** True when some run of moves wins this interview while these other voices are held. */
export function canWin(s: InterviewScript, held: string[]): boolean {
  const seen = new Set<string>();
  const from = (st: InterviewState): boolean => {
    if (st.outcome !== 'ongoing') return st.outcome === 'story';
    const key = [st.rapport, st.guard, st.patience, st.beat].join();
    if (seen.has(key)) return false;
    seen.add(key);
    return MOVES.some((move) => move === 'voice'
      ? held.some((id) => from(applyMove(s, st, move, id)))
      : from(applyMove(s, st, move)));
  };
  return from(startInterview(s));
}
