// The evening's work: each voice is transcribed and grouped by what the player hears in it. Then the report
// shows where its own authors put it. No choice is marked.
import type { Story, Voice } from '../../content/types.ts';
import { getLang, t } from '../../i18n/i18n.ts';
import { current, update } from '../../state/store.ts';
import { withPortrait } from '../art.ts';
import { button, h } from '../dom.ts';
import { printed } from '../source.ts';
import { say } from '../words.ts';
import { paragraphs } from './prologue.ts';
import { openSheet } from './sheet.ts';

export const themesOf = (voiceId: string): string[] => current().themes?.[voiceId] ?? [];

/** `held` in the order heard. `done` runs when every voice is filed; `leave` when the player puts it off. */
export function openWriteup(root: HTMLElement, story: Story, held: Voice[], done: () => void, leave: () => void): void {
  let at = -1;
  const go = (to: number) => { at = to; sheet.redraw(true); };
  const toggle = (voiceId: string, theme: string) => {
    const mine = themesOf(voiceId);
    const next = mine.includes(theme) ? mine.filter((id) => id !== theme) : [...mine, theme];
    update({ themes: { ...current().themes, [voiceId]: next } });
    sheet.redraw();
  };
  const later = () => button(say('story.later'), 'later', () => { sheet.close(); leave(); }, { 'data-key': 'later' });

  const sheet = openSheet(root, 'writeup', () => {
    const voice = held[at];
    if (!voice) {
      return {
        title: t(story.writeup.title),
        body: paragraphs(story.writeup),
        buttons: [later(), button(say('briefing.next'), 'next primary', () => go(0), { 'data-key': 'next' })],
      };
    }
    const mine = themesOf(voice.id);
    const last = at === held.length - 1;
    const next = button(say(last ? 'story.finish' : 'briefing.next'), 'next primary', () => {
      if (!last) return go(at + 1);
      sheet.close();
      update({ finished: true });
      done();
    }, { 'data-key': 'next' });
    next.disabled = mine.length === 0;
    return {
      title: `${voice.character.name} · ${at + 1}/${held.length}`,
      body: [
        h('div', { class: 'heard' },
          withPortrait(h('span', { class: 'portrait', 'aria-hidden': 'true' }), voice.character.portrait),
          h('blockquote', { lang: voice.quoteLang }, voice.quote)),
        ...(voice.quoteLang === getLang() ? [] : [h('p', { class: 'heard-gloss' }, `${say('card.translation')}: ${voice.quoteGloss}`)]),
        h('p', { class: 'source' }, `${say('card.source')}: `, ...printed(voice)),
        h('p', { class: 'pick-prompt' }, t(story.writeup.pick)),
        h('div', { class: 'themes', role: 'group' }, ...story.themes.map((th) =>
          button(t(th.label), 'theme', () => toggle(voice.id, th.id),
            { 'data-theme-id': th.id, 'data-key': `theme-${th.id}`, 'aria-pressed': String(mine.includes(th.id)) }))),
        ...(mine.length
          ? [h('div', { class: 'filed' }, h('p', {}, t(story.writeup.filed)), h('p', { class: 'section', lang: 'en' }, voice.section))]
          : []),
      ],
      buttons: [later(), button(say('briefing.back'), 'back', () => go(at - 1), { 'data-key': 'back' }), next],
    };
  });
}
