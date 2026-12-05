// Which voices the player holds, and how pairs stand.
import type { Voice } from '../content/types.ts';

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
 * another voice is held, unless everyone left is waiting too, which would end the game early.
 */
export function isResting(id: string, held: string[], attempted: Record<string, number>, ids: string[]): boolean {
  const waiting = (v: string) => attempted[v] !== undefined && held.length <= attempted[v];
  return waiting(id) && ids.some((v) => v !== id && !held.includes(v) && !waiting(v));
}
