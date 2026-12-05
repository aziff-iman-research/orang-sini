// Everything in town that is not an interview: a few words from a passer-by, a notice read, an animal met.
// What carries a finding says where it is printed.
import type { Citation, Said, Townsfolk } from '../content/types.ts';
import { t } from '../i18n/i18n.ts';
import { openDialog } from './dialog.ts';
import { h } from './dom.ts';
import { REPORT_TITLES } from './reports.ts';
import { say } from './words.ts';

export interface TownTalk { townsfolk: Townsfolk; citations: Citation[] }
export type Look = { kind: 'person' | 'thing' | 'animal'; id: string };

function paragraph(line: Said, citations: Citation[]): Node {
  const from = citations.find((c) => c.id === line.cite);
  return h('div', { class: from ? 'said cited' : 'said' },
    h('p', {}, t(line.text)),
    from ? h('p', { class: 'source' }, `${say('briefing.source')}: `,
      h('cite', { lang: 'en' }, REPORT_TITLES[from.report]), `, ${say('ui.page')} ${from.printedPage}`) : null);
}

/** Opens the sheet for one passer-by, thing or animal. Returns false when there is nothing to show. */
export function openLook(root: HTMLElement, { kind, id }: Look, { townsfolk, citations }: TownTalk, onClose: () => void): boolean {
  const person = kind === 'person' ? townsfolk.people[id] : undefined;
  const thing = kind === 'thing' ? townsfolk.things[id] : undefined;
  const animal = kind === 'animal' ? townsfolk.animals[id] : undefined;
  if (!person && !thing && !animal) return false;
  openDialog(root, {
    className: `chatter ${kind}`,
    onClose,
    title: () => (person ? t(person.name) : thing ? t(thing.title) : '…'),
    body: () => (animal ? [h('p', {}, t(animal.line))] : (person?.lines ?? thing!.body).map((line) => paragraph(line, citations))),
  });
  return true;
}

/** Answers `os:look`, then lets the town move again. Returns a function that stops. */
export function mountChatter(root: HTMLElement, talk: TownTalk): () => void {
  let busy = false;
  const done = () => {
    busy = false;
    window.dispatchEvent(new CustomEvent('os:interview-closed'));
  };
  const onLook = (e: Event) => {
    if (busy) return;
    busy = true;
    if (!openLook(root, (e as CustomEvent<Look>).detail, talk, done)) done();
  };
  window.addEventListener('os:look', onLook);
  return () => window.removeEventListener('os:look', onLook);
}
