// The interview state machine. Pure: every move returns a new state.
import type { InterviewScript, L10n, Move } from '../content/types.ts';

export const START_RAPPORT = 2, WIN_MARGIN = 4, BAR_MAX = 10;

export interface InterviewState {
  rapport: number; guard: number; patience: number; beat: number;
  lastLine: L10n; outcome: 'ongoing' | 'story' | 'polite';
}

export function startInterview(s: InterviewScript): InterviewState {
  return {
    rapport: START_RAPPORT, guard: s.guard, patience: s.patience, beat: 0,
    lastLine: s.opening, outcome: 'ongoing',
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
    lastLine: beat.replies[move],
    outcome: 'ongoing',
  };

  if (next.rapport - next.guard >= WIN_MARGIN) return { ...next, outcome: 'story', lastLine: s.realStory };
  if (next.patience <= 0) return { ...next, outcome: 'polite', lastLine: s.politeAnswer };
  return next;
}
