// Which voices the player holds, and how pairs stand.
import type { InterviewScript, Voice } from '../content/types.ts';
import { canWin } from '../interview/engine.ts';

export function addVoice(held: string[], id: string): string[] {
  return held.includes(id) ? [...held] : [...held, id];
}

/** True once the voice paired with v is held. */
export function pairComplete(held: string[], v: Voice): boolean {
  return v.pairId !== null && held.includes(v.pairId);
}

/** A hard quote whose other side has not been heard yet. */
export function showsAlone(held: string[], v: Voice): boolean {
  return v.hard && !pairComplete(held, v);
}

/**
 * Whether someone who answered politely is still not ready to be asked again: they wait until
 * another voice is held, unless nobody else could be won in the meantime, which would end the game
 * early or leave the player to guess whom to fail on purpose.
 */
export function isResting(id: string, held: string[], attempted: Record<string, number>, scripts: InterviewScript[]): boolean {
  const waiting = (v: string) => attempted[v] !== undefined && held.length <= attempted[v];
  return waiting(id) && scripts.some((s) =>
    s.voiceId !== id && !held.includes(s.voiceId) && !waiting(s.voiceId) && canWin(s, held));
}
