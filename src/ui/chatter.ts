// Everything in town that is not an interview: a few words from a passer-by, a notice read, an animal met.
// What carries a finding says where it is printed.
import { CONTACT_ID, type Citation, type L10n, type Said, type Townsfolk } from '../content/types.ts';
import { t } from '../i18n/i18n.ts';
import { current } from '../state/store.ts';
import { openDialog } from './dialog.ts';
import { h } from './dom.ts';
import { patted, sayCount } from './friends.ts';
import { printed, reveal } from './source.ts';
import { say, type Word } from './words.ts';

/** An animal is named by its kind, which its id carries: a-cat-stall, a-mynah-2. */
const ANIMAL: Record<string, Word> = { cat: 'ui.cat', dog: 'ui.dog', chicken: 'ui.chicken', mynah: 'ui.mynah' };
const kindOf = (id: string): Word | undefined => ANIMAL[id.split('-')[1] ?? ''];

export interface TownTalk { townsfolk: Townsfolk; citations: Citation[]; thoughts?: Record<string, L10n>; animals?: string[] }
/** `taken` is set by whoever answers first. */
export type Look = { kind: 'person' | 'thing' | 'animal' | 'thought'; id: string; taken?: boolean };

/** Town talk is plain text. A line that carries a finding stands on a card of its own, its source behind a button. */
function paragraph(line: Said, citations: Citation[]): Node {
  const from = citations.find((c) => c.id === line.cite);
  if (!from) return h('div', { class: 'said' }, h('p', {}, t(line.text)));
  return h('div', { class: 'said cited finding' },
    h('h3', { class: 'finding-label' }, say('finding.label')),
    h('p', {}, t(line.text)),
    reveal([h('p', {}, ...printed(from))]));
}

/** Under an animal: how many have been patted, and what patting them all brings. Quiet once the cat has come. */
function friendHint(animals: string[]): Node[] {
  const { petted, finished } = current();
  const n = patted(petted, animals), total = animals.length;
  if (total === 0 || (n === total && finished)) return [];
  const word = n < total ? (finished ? 'still.cat' : 'friends.some') : 'friends.waiting';
  return [h('p', { class: 'friend-hint' }, sayCount(word, n, total))];
}

/** Opens the sheet for one passer-by, thing or animal. Returns false when there is nothing to show. */
export function openLook(root: HTMLElement, { kind, id }: Look, { townsfolk, citations, thoughts, animals = [] }: TownTalk, onClose: () => void): boolean {
  const person = kind === 'person' ? townsfolk.people[id] : undefined;
  const thing = kind === 'thing' ? townsfolk.things[id] : undefined;
  const animal = kind === 'animal' ? townsfolk.animals[id] : undefined;
  const thought = kind === 'thought' ? thoughts?.[id] : undefined;
  if (!person && !thing && !animal && !thought) return false;
  openDialog(root, {
    className: `chatter ${kind}`,
    onClose,
    title: () => {
      if (person) return t(person.name);
      if (thing) return t(thing.title);
      if (thought) return say('ui.thought');
      const word = kindOf(id);
      return word ? say(word) : '…';
    },
    body: () => {
      if (thought) return [h('p', { class: 'thinking' }, t(thought))];
      if (animal) return [h('p', {}, t(animal.line)), ...friendHint(animals)];
      return (person?.lines ?? thing!.body).map((line) => paragraph(line, citations));
    },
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
    const look = (e as CustomEvent<Look>).detail;
    if (busy || look.taken || look.id === CONTACT_ID) return; // the contact belongs to the story
    busy = true;
    if (!openLook(root, look, talk, done)) done();
  };
  window.addEventListener('os:look', onLook);
  return () => window.removeEventListener('os:look', onLook);
}
