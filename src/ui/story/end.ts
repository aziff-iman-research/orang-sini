// The end: a postcard from the team lead, the three reports to read, and word that it is safe to close.
// A page cannot be relied on to close its own tab, so it does not pretend to.
import type { Extras, Story } from '../../content/types.ts';
import { t } from '../../i18n/i18n.ts';
import { current } from '../../state/store.ts';
import { button, h } from '../dom.ts';
import { REPORT_TITLES } from '../reports.ts';
import { say } from '../words.ts';
import { openSheet } from './sheet.ts';

export interface EndActions { town: () => void; title: () => void }

export function openEnd(root: HTMLElement, story: Story, extras: Extras, actions: EndActions): void {
  const sheet = openSheet(root, 'the-end', () => ({
    title: t(extras.end.title),
    body: [
      h('div', { class: 'postcard' },
        h('div', { class: 'picture view', 'aria-hidden': 'true' }),
        h('p', { class: 'byline' }, `${current().name} · Seri Singgah`),
        ...extras.end.postcard.map((l) => h('p', {}, t(l)))),
      h('h3', {}, t(extras.end.shelf)),
      h('ul', { class: 'shelf', lang: 'en' }, ...Object.values(REPORT_TITLES).map((title) => h('li', {}, h('cite', {}, title)))),
      h('p', { class: 'safe' }, t(extras.end.safe)),
    ],
    buttons: [
      button(say('story.toTitle'), 'to-title', () => { sheet.close(); actions.title(); }),
      button(say('story.backToTown'), 'keep primary', () => { sheet.close(); actions.town(); }),
    ],
  }));
}
