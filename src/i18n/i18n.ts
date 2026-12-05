// The current language, and who needs to know when it changes.
import type { L10n, Lang } from '../content/types.ts';

let current: Lang = 'en';
const listeners = new Set<(l: Lang) => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(l: Lang): void {
  current = l;
  for (const listener of [...listeners]) listener(l);
}

/** Returns a function that stops the calls. */
export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function t(v: L10n): string {
  return v[current];
}
