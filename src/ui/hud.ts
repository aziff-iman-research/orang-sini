// The controls bar: notebook, language, sound, and on touch screens a pad and a talk button.
import { WRITE_UP_AT, type InterviewScript, type L10n, type Story, type Voice } from '../content/types.ts';
import { isLocked, lock, press, pressAction, release, unlock } from '../game/control.ts';
import type { Dir } from '../game/grid.ts';
import { onLangChange, t } from '../i18n/i18n.ts';
import { current, update } from '../state/store.ts';
import { langToggle, markLang } from './dialog.ts';
import { button, h } from './dom.ts';
import { openNotebook } from './notebook.ts';
import { play } from './sound.ts';
import { say } from './words.ts';
import { nextHint } from './story/mount.ts';

const ARROWS: [Dir, string][] = [['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']];

export interface HudOptions {
  voices: Voice[];
  touch: boolean;
  /** Shows the arrival briefing again. */
  brief?: () => void;
  story?: Story;
  /** Opens the end screen; offered once the report is in. */
  end?: () => void;
  farewell?: L10n;
  scripts?: InterviewScript[];
}

function padButton(dir: Dir, arrow: string): HTMLButtonElement {
  // A click with no pointer behind it came from the keyboard: one step.
  const el = button(arrow, 'dir', () => {}, { 'data-dir': dir });
  el.addEventListener('click', (e) => {
    if (e.detail === 0) { press(dir); release(dir); }
  });
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    press(dir);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(end, () => release(dir));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}

/** Where to go next, as the story stands. */
function goal(story: Story | undefined, voices: Voice[], farewell?: L10n, scripts?: InterviewScript[]): string {
  const { met, finished } = current();
  if (finished) return farewell ? t(farewell) : say('goal.walk');
  if (!story) return '';
  const held = current().held.filter((id) => voices.some((v) => v.id === id));
  if (held.length >= WRITE_UP_AT) return say('goal.write');
  if (!met && held.length === 0) return say('goal.meet');
  const next = nextHint(story, held, current().attempted, scripts);
  return next ? t(story.hints[next]!) : '';
}

export function mountHud(root: HTMLElement, { voices, touch, brief, story, end, farewell, scripts }: HudOptions): () => void {
  const held = () => current().held.filter((id) => voices.some((v) => v.id === id));

  const label = h('span', { class: 'label' });
  const count = h('span', { class: 'count' });
  const notebook = button('', 'notebook-button', () => {
    if (isLocked()) return;
    lock('notebook');
    openNotebook(root, held(), voices, () => unlock('notebook'));
  });
  notebook.append(h('span', { class: 'icon', 'aria-hidden': 'true' }), label, count);

  const lang = langToggle();
  const sound = button('', 'sound', () => {
    update({ sound: !current().sound });
    play('meet');
    draw();
  });
  sound.append(h('span', { class: 'icon', 'aria-hidden': 'true' }));

  const hint = h('p', { class: 'hint' });
  // On a keyboard the controls are said until the first interview is behind the player.
  const keys = h('p', { class: 'controls-hint' });
  const reread = button('?', 'read-briefing', () => {
    if (!isLocked()) brief?.();
  });
  // Once the story is over this takes the place of the briefing, which has served.
  const over = button('', 'end-game primary', () => {
    if (!isLocked()) end?.();
  });
  const arrows = ARROWS.map(([dir, arrow]) => padButton(dir, arrow));
  const act = button('', 'act primary', pressAction);
  const controls = touch ? [h('div', { class: 'pad' }, ...arrows), act] : [];

  const bar = h('nav', { id: 'hud', class: touch ? 'touch' : 'keys' },
    h('div', { class: 'toolbar' }, notebook, brief ? reread : null, end ? over : null, lang, sound), hint, touch ? null : keys, ...controls);
  // A pointer click should not leave the button holding Enter and Space.
  bar.addEventListener('click', (e) => {
    if (e.detail > 0) (e.target as Element).closest('button')?.blur();
  });

  const draw = () => {
    label.textContent = say('hud.notebook');
    count.textContent = String(held().length);
    sound.setAttribute('aria-pressed', String(current().sound));
    sound.setAttribute('aria-label', say('hud.sound'));
    sound.title = say('hud.sound');
    markLang(lang);
    bar.setAttribute('aria-label', say('hud.label'));
    hint.textContent = goal(story, voices, farewell, scripts);
    keys.textContent = say('hud.controls');
    keys.hidden = current().coached === true || current().held.length > 0;
    const finished = current().finished === true;
    over.hidden = !finished;
    reread.hidden = finished && end !== undefined;
    over.textContent = say('hud.end');
    reread.setAttribute('aria-label', say('briefing.read'));
    reread.title = say('briefing.read');
    act.textContent = say('ui.talk');
    for (const el of arrows) el.setAttribute('aria-label', say(`ui.${el.dataset.dir as Dir}`));
  };

  const stopLang = onLangChange(draw);
  window.addEventListener('os:interview-closed', draw);
  draw();
  root.append(bar);
  return () => {
    stopLang();
    window.removeEventListener('os:interview-closed', draw);
    bar.remove();
  };
}
