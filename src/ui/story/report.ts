// The field report: the voices held, with report and page, as the player grouped them. What meets and what
// stands apart is read off the player's own picks; the game draws no conclusion of its own.
import type { Story, Voice } from '../../content/types.ts';
import { t } from '../../i18n/i18n.ts';
import { current } from '../../state/store.ts';
import { withPortrait } from '../art.ts';
import { button, h } from '../dom.ts';
import { renderEntry } from '../voiceCard.ts';
import { say } from '../words.ts';
import { openSheet } from './sheet.ts';
import { themesOf } from './writeup.ts';

export interface ReportActions { town: () => void; finish: () => void }

export function openReport(root: HTMLElement, story: Story, held: Voice[], voices: Voice[], actions: ReportActions): void {
  const ids = held.map((v) => v.id);
  const label = (id: string) => t(story.themes.find((th) => th.id === id)!.label);

  const entries = () => {
    const shown = new Set<string>();
    return held.flatMap((voice) => {
      if (shown.has(voice.id)) return [];
      const card = renderEntry(voice, ids, voices);
      const together = card.classList.contains('pair') ? held.filter((v) => v.id === voice.id || v.id === voice.pairId) : [voice];
      for (const v of together) shown.add(v.id);
      return [card, h('ul', { class: 'filing' }, ...together.map((v) =>
        h('li', {}, h('strong', {}, `${v.character.name}: `), themesOf(v.id).filter(known).map(label).join(', ') || '–')))];
    });
  };
  const known = (id: string) => story.themes.some((th) => th.id === id);

  const grouped = (shared: boolean) => story.themes.flatMap((th) => {
    const names = held.filter((v) => themesOf(v.id).includes(th.id)).map((v) => v.character.name);
    return names.length > 0 && names.length > 1 === shared ? [h('li', {}, h('strong', {}, `${t(th.label)}: `), names.join(', '))] : [];
  });
  const section = (title: string, className: string, items: Node[]) =>
    items.length ? [h('h3', {}, title), h('ul', { class: className }, ...items)] : [];

  const sheet = openSheet(root, 'field-report', () => ({
    title: t(story.report.title),
    body: [
      h('p', { class: 'byline' }, `${current().name} · Seri Singgah`),
      h('p', {}, t(story.report.intro)),
      h('div', { class: 'entries' }, ...entries()),
      ...section(t(story.report.shared), 'shared', grouped(true)),
      ...section(t(story.report.apart), 'apart', grouped(false)),
      h('div', { class: 'ending' },
        withPortrait(h('span', { class: 'portrait', 'aria-hidden': 'true' }), story.lead.portrait),
        h('div', {}, h('span', { class: 'speaker' }, t(story.lead.name)), ...story.ending.lines.map((l) => h('p', {}, t(l))))),
    ],
    buttons: [
      button(say('story.keepWalking'), 'keep', () => { sheet.close(); actions.town(); }),
      button(say('story.end'), 'finish-story primary', () => { sheet.close(); actions.finish(); }),
    ],
  }));
}
