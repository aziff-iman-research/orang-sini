// The team lead's notes: who needs them, and which is due. They walk a new fieldworker through the
// first interview, one note at a time, and explain borrowing a voice the first time it can be done.
import type { Coach, Move } from '../content/types.ts';
import type { SaveData } from '../state/save.ts';

export type Tip = Exclude<keyof Coach, 'from'>;

/** `heard` is how many voices could be brought into the interview about to start. */
export function coaching(save: SaveData, heard: number): { coached: boolean; teachVoice: boolean } {
  // A save from before coaching existed, with voices in it, belongs to someone who knows the rules.
  return {
    coached: !save.coached && save.held.length === 0,
    teachVoice: !save.voiceTaught && heard > 0,
  };
}

export interface Lesson {
  /** The note now showing, if any. */
  tip(): Tip | undefined;
  /** True while there are notes to read before moving on. */
  more(): boolean;
  next(): void;
  /** Queues notes; the one on screen is replaced. */
  teach(...tips: Tip[]): void;
  /** Queues the note for a move the first time that move is called for. */
  meet(fits: Move): void;
}

export function lesson(coached: boolean): Lesson {
  let queue: Tip[] = [];
  const met = new Set<Move>();
  return {
    tip: () => queue[0],
    more: () => queue.length > 1,
    next: () => { queue = queue.slice(1); },
    teach(...tips) {
      queue = tips;
      for (const tip of tips) met.add(tip as Move);
    },
    meet(fits) {
      // The queue holds at most the last note read; a new one takes its place.
      if (!coached || met.has(fits)) { queue = []; return; }
      met.add(fits);
      queue = [fits];
    },
  };
}
