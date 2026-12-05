// The interview as a conversation: the other person on the left, the player on the right. It is kept as
// data and drawn from it, so a change of language rewrites every line already said.
import type { L10n } from '../content/types.ts';
import { t } from '../i18n/i18n.ts';
import { h } from './dom.ts';
import { say } from './words.ts';

export interface Entry { who: 'them' | 'you'; text: L10n }

/** Draws the whole conversation and returns the bubbles, in the order said. */
export function renderEntries(list: HTMLElement, entries: Entry[], name: string): HTMLElement[] {
  const turns = entries.map((entry) =>
    h('div', { class: `turn ${entry.who}` },
      h('span', { class: 'speaker' }, entry.who === 'them' ? name : say('chat.you')),
      h('p', {}, t(entry.text))));
  list.replaceChildren(...turns);
  return turns;
}

/**
 * Brings the start of the newest exchange to the top of the box. Where the box is too short to reach the
 * last line from there (a coaching note takes room), the last line wins: it is the one being answered.
 */
export function showFrom(list: HTMLElement, turn: HTMLElement | undefined): void {
  if (!turn) { list.scrollTop = 0; return; }
  const top = turn.offsetTop - 4; // the list is the offset parent
  const last = list.lastElementChild as HTMLElement;
  const needed = last.offsetTop + last.offsetHeight + 4 - list.clientHeight;
  list.scrollTop = needed > top ? Math.min(needed, last.offsetTop - 4) : top;
}
