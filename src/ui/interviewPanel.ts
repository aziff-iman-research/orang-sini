// The interview: two bars and a patience count, the character's last line with its tell, and five moves.
import type { InterviewScript, Move, Voice } from '../content/types.ts';
import { onLangChange, t } from '../i18n/i18n.ts';
import { applyMove, BAR_MAX, startInterview } from '../interview/engine.ts';
import { addVoice, isResting } from '../state/progress.ts';
import { current, update } from '../state/store.ts';
import { withPortrait } from './art.ts';
import { langToggle, markLang, openDialog } from './dialog.ts';
import { button, h } from './dom.ts';
import { typeInto } from './typing.ts';
import { renderEntry } from './voiceCard.ts';
import { say, type Word } from './words.ts';

const MOVES: Move[] = ['listen', 'probe', 'share', 'reassure', 'voice'];
const BARS = [
  { id: 'guard', label: 'bar.guarded' },
  { id: 'rapport', label: 'bar.rapport' },
  { id: 'patience', label: 'bar.patience' },
] as const satisfies readonly { id: string; label: Word }[];

export function openInterview(
  root: HTMLElement, voice: Voice, script: InterviewScript, held: string[], voices: Voice[],
): Promise<'story' | 'polite'> {
  const heard = voices.filter((v) => held.includes(v.id) && v.id !== voice.id);
  let state = startInterview(script);
  let choosing = false;
  let finishTyping = () => {};

  const name = h('h2', { class: 'who-name' }, voice.character.name);
  const place = h('p', { class: 'who-place' });
  const lang = langToggle();
  const bars = BARS.map((b) => {
    const text = h('span', { class: 'bar-label' });
    const fill = h('span', { class: 'bar-fill', 'data-pattern': b.id });
    const value = h('span', { class: 'bar-value' });
    const el = h('div', { class: 'bar', 'data-bar': b.id }, text, h('span', { class: 'bar-track', 'aria-hidden': 'true' }, fill), value);
    return { id: b.id, word: b.label, el, text, fill, value };
  });
  const portrait = withPortrait(h('div', { class: 'portrait', role: 'img', 'aria-label': voice.character.name }), voice.character.portrait);
  const reply = h('p', { class: 'reply' });
  const tell = h('p', { class: 'tell' });
  const outcome = h('p', { class: 'outcome' });
  const speech = h('div', { class: 'speech frame', tabindex: '0' }, reply, tell, outcome);
  // Typing would be read out in fragments, so screen readers get each new line here, whole.
  const announce = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const menu = h('div', { class: 'menu' });
  const panel = h('section', { class: 'interview frame', role: 'dialog', 'aria-modal': 'true', tabindex: '-1', 'aria-label': voice.character.name },
    h('header', {}, h('div', { class: 'namebox' }, name, place), lang),
    h('div', { class: 'bars' }, ...bars.map((b) => b.el)),
    h('div', { class: 'scene' }, portrait, speech),
    announce,
    menu);
  speech.addEventListener('click', () => finishTyping());

  return new Promise((resolve) => {
    const leave = () => {
      stop();
      finishTyping();
      panel.remove();
      resolve(state.outcome === 'story' ? 'story' : 'polite');
    };

    const play = (move: Move, usedVoiceId?: string) => {
      state = applyMove(script, state, move, usedVoiceId);
      choosing = false;
      draw(true);
      speech.scrollTop = 0;
    };

    const drawMenu = () => {
      if (state.outcome !== 'ongoing') {
        menu.className = 'menu ended';
        menu.replaceChildren(button(say(state.outcome === 'story' ? 'ui.seeCard' : 'ui.toTown'), 'finish primary', leave));
      } else if (choosing) {
        menu.className = 'menu choosing';
        menu.replaceChildren(
          h('p', {}, say('ui.chooseVoice')),
          ...heard.map((v) => button(`${v.character.name} · ${t(v.character.place)}`, 'pick', () => play('voice', v.id), { 'data-voice': v.id })),
          button(say('ui.back'), 'back', () => { choosing = false; draw(false); }));
      } else {
        menu.className = 'menu';
        menu.replaceChildren(...MOVES.map((move) => {
          const el = button(say(`move.${move}`), 'move', () => {
            if (move !== 'voice') return play(move);
            choosing = true;
            draw(false);
          }, { 'data-move': move });
          el.disabled = move === 'voice' && heard.length === 0;
          return el;
        }));
      }
    };

    /** Redraws everything from the state. Speech is typed out only when something new has been said. */
    const draw = (spoken: boolean) => {
      const focused = menu.contains(document.activeElement) ? document.activeElement!.getAttribute('data-move') : null;
      const hadFocus = menu.contains(document.activeElement);
      panel.setAttribute('data-beat', String(state.beat));
      place.textContent = t(voice.character.place);
      markLang(lang);
      for (const b of bars) {
        const value = state[b.id];
        const full = b.id === 'patience' ? script.patience : BAR_MAX;
        b.text.textContent = say(b.word);
        b.fill.style.width = `${(100 * value) / full}%`;
        b.value.textContent = b.id === 'patience' ? String(value) : `${value}/${BAR_MAX}`;
      }
      const ongoing = state.outcome === 'ongoing';
      finishTyping();
      const now = ongoing ? t(script.beats[state.beat]!.line) : '';
      if (spoken) finishTyping = typeInto(reply, t(state.lastLine));
      else {
        reply.textContent = t(state.lastLine);
        finishTyping = () => {};
      }
      tell.textContent = now;
      tell.hidden = !ongoing;
      outcome.textContent = ongoing ? '' : say(`outcome.${state.outcome as 'story' | 'polite'}`);
      outcome.hidden = ongoing;
      announce.textContent = [t(state.lastLine), now, outcome.textContent].filter(Boolean).join(' ');
      drawMenu();
      if (choosing) speech.scrollTop = speech.scrollHeight; // the shorter box keeps the tell in view
      if (hadFocus) {
        const again = (focused && menu.querySelector<HTMLButtonElement>(`[data-move="${focused}"]:not([disabled])`))
          || menu.querySelector<HTMLButtonElement>('button:not([disabled])');
        again?.focus();
      }
    };

    const stop = onLangChange(() => draw(false));
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && choosing) { choosing = false; draw(false); }
      if (e.key === 'Enter' && e.repeat) e.preventDefault(); // a held key must not play move after move
    });
    root.append(panel);
    draw(true);
    panel.focus();
  });
}

export interface InterviewContent { voices: Voice[]; scripts: InterviewScript[] }

/** Answers `os:meet`: an interview, a card already collected, or a polite brush-off. Returns a function that stops. */
export function mountInterviews(root: HTMLElement, content: InterviewContent): () => void {
  let busy = false;
  const known = (held: string[]) => held.filter((id) => content.voices.some((v) => v.id === id));

  const showCard = (voice: Voice, title: () => string) => new Promise<void>((done) => {
    openDialog(root, {
      className: 'card-sheet', title, onClose: done,
      body: () => [renderEntry(voice, known(current().held), content.voices)],
    });
  });

  const showBrushOff = (voice: Voice) => new Promise<void>((done) => {
    openDialog(root, {
      className: 'notice', title: () => voice.character.name, onClose: done,
      body: () => [h('p', {}, say('outcome.polite'))],
    });
  });

  const meet = async (voiceId: string) => {
    const voice = content.voices.find((v) => v.id === voiceId);
    const script = content.scripts.find((s) => s.voiceId === voiceId);
    if (!voice || !script) return;
    const held = known(current().held);
    if (held.includes(voiceId)) return showCard(voice, () => voice.character.name);
    if (isResting(voiceId, held, current().attempted, content.voices.map((v) => v.id))) return showBrushOff(voice);
    if (await openInterview(root, voice, script, held, content.voices) === 'story') {
      update({ held: addVoice(current().held, voiceId) });
      window.dispatchEvent(new CustomEvent('os:voice'));
      return showCard(voice, () => say('outcome.story'));
    }
    update({ attempted: { ...current().attempted, [voiceId]: held.length } });
  };

  const onMeet = (e: Event) => {
    if (busy) return;
    busy = true;
    void meet((e as CustomEvent<{ voiceId: string }>).detail.voiceId).finally(() => {
      busy = false;
      window.dispatchEvent(new CustomEvent('os:interview-closed'));
    });
  };
  window.addEventListener('os:meet', onMeet);
  return () => window.removeEventListener('os:meet', onMeet);
}
