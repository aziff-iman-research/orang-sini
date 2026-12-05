// What the town offers beside the story: the animals remember being patted, and once the report is in there is
// the roof of the hostel, the satay man's orders and, for a friend of all eight animals, a cat that follows.
import { STAIRS_ID, type Extras, type L10n, type Townsfolk } from '../../content/types.ts';
import { lock, unlock } from '../../game/control.ts';
import { t } from '../../i18n/i18n.ts';
import { current, update } from '../../state/store.ts';
import type { Look } from '../chatter.ts';
import { openDialog } from '../dialog.ts';
import { button, h } from '../dom.ts';
import { say } from '../words.ts';
import { openSheet } from './sheet.ts';

/** Entries in the saved lists that mark something already said. */
const THANKED = 'thanked', TOLD = 'told';

export const isFriend = (petted: string[] | undefined, animals: string[]): boolean =>
  animals.length > 0 && animals.every((id) => petted?.includes(id));

export interface ExtrasOptions { extras: Extras; townsfolk: Townsfolk; animals: string[] }

export function mountExtras(root: HTMLElement, { extras, townsfolk, animals }: ExtrasOptions): () => void {
  let busy = false;
  const done = () => {
    busy = false;
    window.dispatchEvent(new CustomEvent('os:interview-closed'));
  };
  const { errand } = extras;
  const takers = Object.keys(errand.takers);

  const talk = (id: string, lines: () => Node[], onClose: () => void = () => {}) => {
    busy = true;
    const dialog = openDialog(root, {
      className: 'notice errand',
      title: () => t(townsfolk.people[id]!.name),
      onClose: () => { onClose(); done(); },
      body: lines,
    });
    return dialog;
  };
  const said = (...lines: L10n[]) => () => lines.map((l) => h('p', {}, t(l)));

  /** True when the errand has something to say here, in place of the usual talk. */
  const onErrand = (id: string): boolean => {
    const given = current().errand;
    if (id === errand.giver) {
      if (!given) {
        const dialog = talk(id, () => [...said(...errand.ask)(), button(t(errand.accept), 'accept primary', () => {
          update({ errand: [] });
          dialog.close();
        })]);
      } else if (!takers.every((taker) => given.includes(taker))) {
        talk(id, () => [...said(errand.waiting)(),
          h('p', { class: 'next-hint' }, takers.filter((x) => !given.includes(x)).map((x) => t(townsfolk.people[x]!.name)).join(', '))]);
      } else if (!given.includes(THANKED)) {
        talk(id, said(...errand.thanks), () => update({ errand: [...given, THANKED] }));
      } else {
        talk(id, said(errand.after));
      }
      return true;
    }
    if (given && takers.includes(id) && !given.includes(id)) {
      talk(id, () => [h('p', { class: 'byline' }, say('errand.item')), ...said(errand.takers[id]!)()],
        () => update({ errand: [...given, id] }));
      return true;
    }
    return false;
  };

  const roof = () => {
    busy = true;
    const sheet = openSheet(root, 'rooftop', () => ({
      title: t(extras.rooftop.title),
      body: [h('div', { class: 'picture roof', 'aria-hidden': 'true' }), ...said(...extras.rooftop.body)()],
      buttons: [button(say('story.down'), 'down primary', () => { sheet.close(); done(); })],
    }));
  };

  const onLook = (e: Event) => {
    const look = (e as CustomEvent<Look>).detail;
    if (look.kind === 'animal' && animals.includes(look.id)) {
      const petted = current().petted ?? [];
      if (!petted.includes(look.id)) update({ petted: [...petted, look.id] });
    }
    if (busy || !current().finished) return;
    if (look.kind === 'thought' && look.id === STAIRS_ID) {
      look.taken = true;
      roof();
    } else if (look.kind === 'person' && onErrand(look.id)) {
      look.taken = true;
    }
  };

  /** Said once, the first time the player is back in the town with a new friend at their heels. */
  const befriended = () => {
    const { finished, petted } = current();
    if (busy || !finished || !isFriend(petted, animals) || petted!.includes(TOLD)) return;
    busy = true;
    lock('friend');
    openDialog(root, {
      className: 'notice friend',
      title: () => say('ui.cat'),
      onClose: () => { busy = false; update({ petted: [...current().petted!, TOLD] }); unlock('friend'); },
      body: said(extras.friend),
    });
  };

  window.addEventListener('os:look', onLook);
  window.addEventListener('os:interview-closed', befriended);
  return () => {
    window.removeEventListener('os:look', onLook);
    window.removeEventListener('os:interview-closed', befriended);
  };
}
