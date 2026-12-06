// What stands on the page before the town does. Nobody has chosen a language yet, so both are shown.
import { button, h } from './dom.ts';
import { word } from './words.ts';

/** Takes away the line index.html shows while the game is on its way. */
export const loaded = (): void => document.getElementById('loading')?.remove();

export function showLoadFailure(root: HTMLElement, retry: () => void): void {
  const failed = word('load.failed'), again = word('load.retry');
  root.append(h('section', { class: 'load-failed frame', role: 'alert' },
    h('p', {}, failed.en),
    h('p', { lang: 'ms' }, failed.ms),
    button(`${again.en} · ${again.ms}`, 'primary', retry)));
}
