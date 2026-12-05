// Where something is printed, kept out of the way of the reading until it is asked for.
import type { Source } from '../content/types.ts';
import { button, h } from './dom.ts';
import { REPORT_TITLES } from './reports.ts';
import { say, type Word } from './words.ts';

/** "Report title, p. 12" */
export const printed = (s: Pick<Source, 'report' | 'printedPage'>): Node[] => [
  h('cite', { lang: 'en' }, REPORT_TITLES[s.report]), document.createTextNode(`, ${say('ui.page')} ${s.printedPage}`),
];

export const sourceList = (sources: readonly Source[]): HTMLElement =>
  h('ul', { class: 'sources' }, ...sources.map((s) => h('li', {}, ...printed(s))));

/** A small button that opens, in place, what stands behind a passage. Closed until pressed. */
export function reveal(content: Node[], label: Word = 'source.show'): HTMLElement {
  const panel = h('div', { class: 'source' }, ...content);
  panel.hidden = true;
  const toggle = button(say(label), 'source-toggle', () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) panel.scrollIntoView?.({ block: 'nearest' });
  }, { 'aria-expanded': 'false' });
  return h('div', { class: 'reveal' }, toggle, panel);
}
