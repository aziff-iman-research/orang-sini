// The story while the town is being walked: the contact at the bus station, the team lead's messages, and the
// way into the write-up.
import { CONTACT_ID, WRITE_UP_AT, type Extras, type Story, type Voice } from '../../content/types.ts';
import { lock, unlock } from '../../game/control.ts';
import { t } from '../../i18n/i18n.ts';
import { current, update } from '../../state/store.ts';
import { withPortrait } from '../art.ts';
import { openDialog } from '../dialog.ts';
import { button, h } from '../dom.ts';
import { reveal, sourceList } from '../source.ts';
import { say } from '../words.ts';
import { openEnd } from './end.ts';
import { openReport } from './report.ts';
import { openWriteup } from './writeup.ts';

/** The first person suggested who has not yet been heard. */
export const nextHint = (story: Story, held: string[]): string | undefined =>
  Object.keys(story.hints).find((id) => !held.includes(id));

export interface StoryOptions { story: Story; voices: Voice[]; extras: Extras; toTitle: () => void; animals?: string[] }

export function mountStory(root: HTMLElement, { story, voices, extras, toTitle, animals }: StoryOptions): () => void {
  let busy = false;
  const heard = () => current().held.flatMap((id) => voices.find((v) => v.id === id) ?? []);
  const done = () => {
    busy = false;
    window.dispatchEvent(new CustomEvent('os:interview-closed'));
  };
  const finish = () => openEnd(root, story, extras, { town: done, title: toTitle }, animals);
  const report = () => openReport(root, story, heard(), voices, { town: done, finish });

  const meetContact = () => {
    const first = !current().met;
    const held = heard();
    const ready = held.length >= WRITE_UP_AT;
    const finished = current().finished === true;
    let onward: (() => void) | undefined;
    const go = (then: () => void) => { onward = then; dialog.close(); };
    const dialog = openDialog(root, {
      className: 'notice contact',
      title: () => t(story.contact.name),
      onClose: () => {
        update({ met: true });
        if (onward) onward();
        else done();
      },
      body: () => {
        const portrait = withPortrait(h('span', { class: 'portrait', 'aria-hidden': 'true' }), story.contact.portrait);
        if (finished) {
          return [portrait, h('p', {}, t(story.contact.after)),
            button(say('story.readReport'), 'read-report primary', () => go(report))];
        }
        if (ready) {
          return [portrait, h('p', {}, t(story.contact.ready)),
            button(say('story.writeNow'), 'write-now primary', () => go(() => openWriteup(root, story, heard(), report, done)))];
        }
        if (first) return [portrait, ...story.contact.arrival.map((l) => h('p', {}, t(l)))];
        const hint = nextHint(story, current().held);
        return [portrait, h('p', {}, t(story.contact.waiting)),
          ...(hint ? [h('p', { class: 'next-hint' }, t(story.hints[hint]!))] : [])];
      },
    });
  };

  /** The latest message due and not yet read, once the player is back in the town. */
  const message = () => {
    if (busy) return;
    const count = heard().length;
    const due = story.messages.filter((m) => m.after <= count && m.after > (current().read ?? 0))
      .sort((a, b) => b.after - a.after)[0];
    if (!due) return;
    busy = true;
    lock('message');
    openDialog(root, {
      className: 'notice message',
      title: () => t(story.lead.name),
      onClose: () => {
        busy = false;
        update({ read: count });
        unlock('message');
      },
      body: () => [
        withPortrait(h('span', { class: 'portrait', 'aria-hidden': 'true' }), story.lead.portrait),
        ...due.body.map((l) => h('p', {}, t(l))),
        ...(due.sources.length ? [reveal([...(due.detail ?? []).map((l) => h('p', {}, t(l))), sourceList(due.sources)])] : []),
      ],
    });
  };

  const onLook = (e: Event) => {
    if (busy || (e as CustomEvent<{ id: string }>).detail.id !== CONTACT_ID) return;
    busy = true;
    meetContact();
  };
  window.addEventListener('os:look', onLook);
  window.addEventListener('os:interview-closed', message);
  return () => {
    window.removeEventListener('os:look', onLook);
    window.removeEventListener('os:interview-closed', message);
  };
}
