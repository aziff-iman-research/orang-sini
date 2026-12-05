// How far the player has got with the animals, and the words that say so.
import { say, type Word } from './words.ts';

export const patted = (list: string[] | undefined, animals: string[]): number =>
  animals.filter((id) => list?.includes(id)).length;

export const sayCount = (word: Word, n: number, total: number): string =>
  say(word).replaceAll('{n}', String(n)).replaceAll('{total}', String(total));
