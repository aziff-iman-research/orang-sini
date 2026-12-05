// Typed-out speech. The whole line is in the page from the start; only its ink arrives letter by letter.
import { h } from './dom.ts';

const MS_PER_LETTER = 18;

const wantsStillness = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Returns a function that shows the rest at once. */
export function typeInto(el: HTMLElement, line: string): () => void {
  const letters = Array.from(line);
  const inked = h('span');
  const waiting = h('span', { class: 'unrevealed' }, line);
  el.replaceChildren(inked, waiting);
  let shown = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const reveal = (n: number) => {
    shown = Math.min(n, letters.length);
    inked.textContent = letters.slice(0, shown).join('');
    waiting.textContent = letters.slice(shown).join('');
    if (shown === letters.length) clearInterval(timer);
  };
  if (wantsStillness()) reveal(letters.length);
  else timer = setInterval(() => reveal(shown + 1), MS_PER_LETTER);
  return () => reveal(letters.length);
}
