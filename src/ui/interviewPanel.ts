// The interview: two bars and a patience count, the character's last line with its tell, and five moves.
import type { Coach, InterviewScript, L10n, Move, Voice } from '../content/types.ts';
import { onLangChange, t } from '../i18n/i18n.ts';
import { applyMove, BAR_MAX, isRepeat, replyTo, startInterview } from '../interview/engine.ts';
import { addVoice, isResting } from '../state/progress.ts';
import { holdFocus } from './focus.ts';
import { settler } from './settle.ts';
import { current, update } from '../state/store.ts';
import { withPortrait } from './art.ts';
import { coaching, lesson } from './coach.ts';
import { langToggle, markLang, onSpace, openDialog } from './dialog.ts';
import { button, h } from './dom.ts';
import { renderEntries, showFrom, type Entry } from './transcript.ts';
import { typeInto } from './typing.ts';
import { renderEntry } from './voiceCard.ts';
import { say, word, type Word } from './words.ts';

const MOVES: Move[] = ['listen', 'probe', 'share', 'reassure', 'voice'];
const BARS = [
  { id: 'guard', label: 'bar.guarded' },
  { id: 'rapport', label: 'bar.rapport' },
  { id: 'patience', label: 'bar.patience' },
] as const satisfies readonly { id: string; label: Word }[];

export interface InterviewOptions {
  /** The team lead's notes; without them nobody is coached. */
  coach?: Coach;
  /** Walk the player through this one, starting with consent. */
  coached?: boolean;
  /** Explain borrowing a voice at the start. */
  teachVoice?: boolean;
  /** Told as soon as the talk is decided, before it is closed, so a reload cannot lose it. */
  onOutcome?: (outcome: 'story' | 'polite') => void;
}

export function openInterview(
  root: HTMLElement, voice: Voice, script: InterviewScript, held: string[], voices: Voice[],
  { coach, coached = false, teachVoice = false, onOutcome }: InterviewOptions = {},
): Promise<'story' | 'polite' | 'left'> {
  const heard = voices.filter((v) => held.includes(v.id) && v.id !== voice.id);
  const guided = coached && coach !== undefined;
  const lessons = lesson(guided);
  let state = startInterview(script);
  let choosing = false;
  let asked = false;
  let change: Word | undefined;
  let finishTyping = () => {};

  const entries: Entry[] = [{ who: 'them', text: script.opening }];
  /** The player explains the study, the person agrees, and the first thing is said. */
  const consent = () => {
    asked = true;
    entries.push(
      { who: 'you', text: script.consent.ask },
      { who: 'them', text: script.consent.answer },
      { who: 'them', text: script.beats[0]!.line });
  };
  if (guided) lessons.teach('consent');
  else {
    consent();
    if (teachVoice && coach) lessons.teach('voice');
  }

  const name = h('h2', { class: 'who-name' }, voice.character.name);
  const place = h('p', { class: 'who-place' });
  const lang = langToggle();
  // Taking part is voluntary on both sides: the talk can be thanked and left at any time.
  let quit = () => {};
  const away = button('', 'leave', () => quit());
  const bars = BARS.map((b) => {
    const text = h('span', { class: 'bar-label' });
    const fill = h('span', { class: 'bar-fill', 'data-pattern': b.id });
    const value = h('span', { class: 'bar-value' });
    const el = h('div', { class: 'bar', 'data-bar': b.id }, text, h('span', { class: 'bar-track', 'aria-hidden': 'true' }, fill), value);
    return { id: b.id, word: b.label, el, text, fill, value };
  });
  const portrait = withPortrait(h('div', { class: 'portrait', role: 'img', 'aria-label': voice.character.name }), voice.character.portrait);
  // The talk is read as it comes, through the live region below, so the log itself does not announce.
  const chat = h('div', { class: 'chat frame', tabindex: '0', role: 'log', 'aria-live': 'off', 'aria-label': voice.character.name });
  // What is not speech sits apart from it: the team lead's note, then what the player notices.
  const guide = h('div', { class: 'guide' });
  // Typing would be read out in fragments, so screen readers get each new line here, whole.
  const announce = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const menu = h('div', { class: 'menu' });
  const panel = h('section', { class: 'interview frame', role: 'dialog', 'aria-modal': 'true', tabindex: '-1', 'aria-label': voice.character.name },
    h('header', {}, portrait, h('div', { class: 'namebox' }, name, place), away, lang),
    h('div', { class: 'bars' }, ...bars.map((b) => b.el)),
    chat,
    guide,
    announce,
    menu);
  chat.addEventListener('click', () => finishTyping());

  return new Promise((resolve) => {
    const leave = (early = false) => {
      stop();
      stopSpace();
      finishTyping();
      panel.remove();
      release();
      if (state.outcome === 'story') resolve('story');
      // Leaving before a word has been tried costs nothing.
      else resolve(early === true && state.patience === script.patience ? 'left' : 'polite');
    };

    quit = () => leave(true);
    settler(menu, 'button');
    const play = (move: Move, usedVoiceId?: string) => {
      const before = state;
      const beat = script.beats[before.beat]!;
      state = applyMove(script, state, move, usedVoiceId);
      choosing = false;
      change = state.guard < before.guard ? 'chat.opens' : state.guard > before.guard ? 'chat.closes' : 'chat.same';
      const from = entries.length;
      const said = isRepeat(before, move) && script.again ? word('chat.again') : beat.says[move];
      entries.push({ who: 'you', text: said }, { who: 'them', text: replyTo(script, before, move, usedVoiceId) });
      if (state.outcome !== 'ongoing') {
        entries.push({ who: 'them', text: state.lastLine });
        if (guided) lessons.teach(state.outcome === 'story' ? 'won' : 'lost');
        else lessons.teach();
        onOutcome?.(state.outcome);
      } else {
        // Someone who has not moved on is still waiting on the line already said.
        if (state.beat !== before.beat) entries.push({ who: 'them', text: script.beats[state.beat]!.line });
        lessons.meet(script.beats[state.beat]!.fits);
      }
      draw(from, true);
    };

    const explain = () => {
      const from = entries.length;
      consent();
      const fits = script.beats[0]!.fits;
      lessons.teach('bars', 'cue', fits);
      draw(from, true);
    };

    const drawMenu = () => {
      if (state.outcome !== 'ongoing') {
        menu.className = 'menu ended';
        menu.replaceChildren(button(say(state.outcome === 'story' ? 'ui.seeCard' : 'ui.toTown'), 'finish primary', () => leave()));
      } else if (!asked) {
        menu.className = 'menu ended';
        menu.replaceChildren(button(say('chat.consent'), 'consent primary', explain));
      } else if (lessons.more()) {
        menu.className = 'menu ended';
        menu.replaceChildren(button(say('briefing.next'), 'tip primary', () => {
          lessons.next();
          draw(undefined, false);
          // The next note may be longer, or the moves taller than one button: look again at what is being answered.
          showFrom(chat, chat.children[shownFrom] as HTMLElement | undefined);
        }));
      } else if (choosing) {
        menu.className = 'menu choosing';
        menu.replaceChildren(
          h('p', {}, say('ui.chooseVoice')),
          ...heard.map((v) => {
            return button(`${v.character.name} · ${t(v.character.place)}`, 'pick', () => play('voice', v.id), { 'data-voice': v.id });
          }),
          button(say('ui.back'), 'back', () => { choosing = false; draw(undefined, false); }));
      } else {
        menu.className = 'menu';
        menu.replaceChildren(...MOVES.map((move) => {
          const el = button(say(`move.${move}`), 'move', () => {
            if (move !== 'voice') return play(move);
            choosing = true;
            draw(undefined, false);
          }, { 'data-move': move });
          el.disabled = move === 'voice' && heard.length === 0;
          return el;
        }));
      }
    };

    const drawGuide = (): string[] => {
      const tip = lessons.tip();
      const note = tip && coach
        ? h('div', { class: 'coach', 'data-tip': tip }, h('span', { class: 'speaker' }, t(coach.from)), h('p', {}, t(coach[tip])))
        : null;
      const ongoing = state.outcome === 'ongoing';
      const cue = ongoing && asked ? t(script.beats[state.beat]!.note) : '';
      const outcome = ongoing ? '' : say(`outcome.${state.outcome as 'story' | 'polite'}`);
      // The consent step, and the notes before the cue is explained, speak for themselves.
      const showField = outcome !== '' || (cue !== '' && tip !== 'bars');
      const field = showField
        ? h('div', { class: 'field' },
          h('span', { class: 'speaker' }, say('chat.note')),
          change ? h('p', { class: 'change' }, say(change)) : null,
          cue ? h('p', { class: 'cue' }, cue) : null,
          outcome ? h('p', { class: 'outcome' }, outcome) : null)
        : null;
      guide.replaceChildren(...[note, field].filter((el) => el !== null));
      guide.scrollTop = 0;
      return [tip && coach ? t(coach[tip]) : '', field ? [change ? say(change) : '', cue, outcome].join(' ') : ''];
    };

    /**
     * Redraws everything from the state. `from` marks where the newest exchange starts; when something
     * new has been said the last line is typed out and that exchange is brought into view.
     */
    let shownFrom = 0;
    const draw = (from: number | undefined, spoken: boolean) => {
      if (from !== undefined) shownFrom = from;
      const focused = menu.contains(document.activeElement) ? document.activeElement!.getAttribute('data-move') : null;
      const hadFocus = menu.contains(document.activeElement);
      const scrolled = chat.scrollTop;
      panel.setAttribute('data-beat', String(state.beat));
      place.textContent = t(voice.character.place);
      markLang(lang);
      away.textContent = say('chat.leave');
      away.setAttribute('aria-label', say('chat.leaveLong'));
      away.hidden = state.outcome !== 'ongoing';
      for (const b of bars) {
        const value = state[b.id];
        const full = b.id === 'patience' ? script.patience : BAR_MAX;
        b.text.textContent = say(b.word);
        b.fill.style.width = `${(100 * value) / full}%`;
        b.value.textContent = b.id === 'patience' ? String(value) : `${value}/${BAR_MAX}`;
      }
      finishTyping();
      finishTyping = () => {};
      const turns = renderEntries(chat, entries, voice.character.name);
      const last = entries.at(-1)!;
      if (spoken && last.who === 'them') finishTyping = typeInto(turns.at(-1)!.querySelector('p')!, t(last.text));
      const noted = drawGuide();
      drawMenu();
      if (from === undefined) chat.scrollTop = scrolled;
      else showFrom(chat, turns[from]);
      const said = from === undefined ? [] : entries.slice(from).filter((e) => e.who === 'them').map((e) => t(e.text));
      announce.textContent = [...said, ...noted].filter(Boolean).join(' ');
      if (hadFocus) {
        const again = (focused && menu.querySelector<HTMLButtonElement>(`[data-move="${focused}"]:not([disabled])`))
          || menu.querySelector<HTMLButtonElement>('button:not([disabled])');
        again?.focus();
      }
    };

    const stop = onLangChange(() => draw(undefined, false));
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && choosing) { choosing = false; draw(undefined, false); }
      else if (e.key === 'Escape' && state.outcome === 'ongoing') leave(true);
      if (e.key === 'Enter' && e.repeat) e.preventDefault(); // a held key must not play move after move
    });
    // Where there is only one way on, Space takes it.
    const stopSpace = onSpace(panel, () => null, () => menu.querySelector<HTMLButtonElement>('.consent, .tip, .finish')?.click());
    const release = holdFocus(panel);
    root.append(panel);
    draw(0, true);
    panel.focus();
  });
}

export interface InterviewContent { voices: Voice[]; scripts: InterviewScript[]; coach?: Coach; goodbyes?: Record<string, L10n> }

/** Answers `os:meet`: an interview, a card already collected, or a polite brush-off. Returns a function that stops. */
export function mountInterviews(root: HTMLElement, content: InterviewContent): () => void {
  let busy = false;
  const known = (held: string[]) => held.filter((id) => content.voices.some((v) => v.id === id));

  /** What they say on parting, once the report is in. */
  const parting = (voice: Voice): Node[] => {
    const line = current().finished ? content.goodbyes?.[voice.id] : undefined;
    return line ? [h('p', { class: 'goodbye' }, t(line))] : [];
  };

  const showCard = (voice: Voice, title: () => string, again = false) => new Promise<void>((done) => {
    openDialog(root, {
      className: 'card-sheet', title, onClose: done,
      body: () => [...(again ? parting(voice) : []), renderEntry(voice, known(current().held), content.voices)],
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
    if (held.includes(voiceId)) return showCard(voice, () => voice.character.name, true);
    const people = content.scripts.filter((s) => content.voices.some((v) => v.id === s.voiceId));
    if (isResting(voiceId, held, current().attempted, people)) return showBrushOff(voice);
    const heard = held.filter((id) => id !== voiceId).length;
    let decided = false;
    const keep = (outcome: 'story' | 'polite') => {
      decided = true;
      update({ coached: true, ...(heard > 0 ? { voiceTaught: true } : {}) });
      if (outcome === 'polite') return void update({ attempted: { ...current().attempted, [voiceId]: held.length } });
      update({ held: addVoice(current().held, voiceId) });
      window.dispatchEvent(new CustomEvent('os:voice'));
    };
    const options = { coach: content.coach, ...coaching(current(), heard), onOutcome: keep };
    const outcome = await openInterview(root, voice, script, held, content.voices, options);
    // Thanked and left before a word was tried: nothing happened, and the lessons are still to come.
    if (outcome === 'left') return;
    if (!decided) keep(outcome);
    if (outcome === 'story') return showCard(voice, () => say('outcome.story'));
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
