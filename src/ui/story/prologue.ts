// How the fieldworker gets to town: the advert, the hiring chat, the briefing and the bus. All of it can be skipped.
import type { Briefing, L10n, Screen, Story } from '../../content/types.ts';
import { t } from '../../i18n/i18n.ts';
import { withPortrait } from '../art.ts';
import { showBriefing } from '../briefing.ts';
import { button, h } from '../dom.ts';
import { reveal, sourceList } from '../source.ts';
import { renderEntries, showFrom, type Entry } from '../transcript.ts';
import { say } from '../words.ts';
import { openSheet } from './sheet.ts';

export const paragraphs = (screen: Screen): Node[] => [
  ...screen.body.map((p) => h('p', {}, t(p))),
  ...(screen.sources.length ? [reveal([sourceList(screen.sources)])] : []),
];

export function showPrologue(root: HTMLElement, story: Story, briefing: Briefing, onDone: () => void): void {
  const skip = (close: () => void) => button(say('story.skip'), 'skip', () => { close(); onDone(); });

  const advert = () => {
    const sheet = openSheet(root, 'advert', () => ({
      title: t(story.advert.title),
      body: paragraphs(story.advert),
      buttons: [button(t(story.advert.apply), 'next primary', () => { sheet.close(); hiring(); }), skip(() => sheet.close())],
    }));
  };

  const hiring = () => {
    const { questions, opening, closing } = story.hiring;
    const entries: Entry[] = [{ who: 'them', text: opening }, { who: 'them', text: questions[0]!.ask }];
    let at = 0;
    let from = 0;
    const answer = (says: L10n, reply: L10n) => {
      from = entries.length;
      entries.push({ who: 'you', text: says }, { who: 'them', text: reply });
      at++;
      entries.push({ who: 'them', text: questions[at]?.ask ?? closing });
      sheet.redraw();
      showFrom(chat, chat.children[from] as HTMLElement);
      sheet.body.parentElement!.querySelector<HTMLElement>('footer button')?.focus();
    };
    const chat = h('div', { class: 'chat frame', tabindex: '0' });
    const sheet = openSheet(root, 'hiring', () => {
      renderEntries(chat, entries, t(story.lead.name));
      const replies = questions[at]?.replies.map((r, i) =>
        button(t(r.says), 'reply', () => answer(r.says, r.answer), { 'data-key': `reply-${i}` }));
      return {
        title: t(story.lead.name),
        body: [withPortrait(h('span', { class: 'portrait', 'aria-hidden': 'true' }), story.lead.portrait), chat],
        buttons: [
          ...(replies ?? [button(say('briefing.next'), 'next primary', () => { sheet.close(); brief(); })]),
          skip(() => sheet.close()),
        ],
      };
    });
  };

  const brief = () => showBriefing(root, briefing, (skipped) => (skipped ? onDone() : bus()), 'story.skip');

  const bus = () => {
    const sheet = openSheet(root, 'bus', () => ({
      title: t(story.bus.title),
      body: [h('div', { class: 'bus-window', 'aria-hidden': 'true' }), ...paragraphs(story.bus)],
      buttons: [button(say('story.arrive'), 'next primary', () => { sheet.close(); onDone(); }), skip(() => sheet.close())],
    }));
  };

  advert();
}
