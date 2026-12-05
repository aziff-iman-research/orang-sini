// One voice as a card: who spoke (made up), what is printed in the report (word for word), and where.
import type { Voice } from '../content/types.ts';
import { getLang, t } from '../i18n/i18n.ts';
import { pairComplete, showsAlone } from '../state/progress.ts';
import { withPortrait } from './art.ts';
import { h } from './dom.ts';
import { printed, reveal } from './source.ts';
import { say } from './words.ts';

/** The report's section heading as printed, with the game's translation beneath for a reader in BM. */
export function sectionLines(voice: Voice): Node[] {
  return [
    h('p', { class: 'section', lang: 'en' }, voice.section),
    ...(getLang() === 'ms' && voice.sectionGloss
      ? [h('p', { class: 'section-gloss' }, `${say('card.sectionGloss')}: ${voice.sectionGloss}`)] : []),
  ];
}

export function renderCard(voice: Voice, held: string[], voices: Voice[]): HTMLElement {
  const who = voice.character;
  const alone = showsAlone(held, voice);
  const partner = pairComplete(held, voice) && held.includes(voice.id) ? voices.find((v) => v.id === voice.pairId) : undefined;
  const framing = h('div', { class: 'framing' },
    h('h4', {}, say('ui.framing')), h('p', {}, t(voice.framing)));
  const quote = h('blockquote', { lang: voice.quoteLang }, voice.quote);
  const gloss = getLang() === voice.quoteLang ? null : h('div', { class: 'gloss' },
    h('span', { class: 'gloss-label' }, say('card.translation')),
    h('p', { class: 'gloss-text', lang: getLang() }, voice.quoteGloss));
  return h('article', { class: alone ? 'card alone' : 'card', 'data-voice-id': voice.id },
    h('div', { class: 'card-who' },
      withPortrait(h('span', { class: 'portrait', 'aria-hidden': 'true' }), who.portrait),
      h('div', {},
        h('h3', { class: 'who-name' }, who.name),
        h('p', { class: 'who-place' }, t(who.place)))),
    h('p', { class: 'blurb' }, t(who.blurb)),
    alone && h('p', { class: 'other-side' }, say('notebook.otherSide')),
    alone && framing,
    quote,
    gloss,
    voice.quote.includes('[') && h('p', { class: 'brackets' }, say('card.brackets')),
    !alone && framing,
    partner && h('p', { class: 'paired' }, `${say('ui.beside')} ${partner.character.name}`),
    h('p', { class: 'source' }, `${say('card.source')}: `, ...printed(voice)),
    reveal(sectionLines(voice), 'source.section'));
}

/** A voice as the notebook holds it: on its own, or, once both are heard, with its pair in one block. */
export function renderEntry(voice: Voice, held: string[], voices: Voice[]): HTMLElement {
  const partner = pairComplete(held, voice) ? voices.find((v) => v.id === voice.pairId) : undefined;
  if (!partner || !held.includes(voice.id)) return renderCard(voice, held, voices);
  const order = [voice, partner].sort((a, b) => held.indexOf(a.id) - held.indexOf(b.id));
  return h('div', { class: 'pair' }, ...order.map((v) => renderCard(v, held, voices)));
}
