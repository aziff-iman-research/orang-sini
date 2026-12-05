// The controls bar: notebook, language, sound, and on touch screens a pad and a talk button.
import { WRITE_UP_AT, type Story, type Voice } from '../content/types.ts';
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
function goal(story: Story | undefined, voices: Voice[]): string {
  if (!story) return '';
  const { met, finished } = current();
  const held = current().held.filter((id) => voices.some((v) => v.id === id));
  if (finished) return say('goal.walk');
  if (held.length >= WRITE_UP_AT) return say('goal.write');
  if (!met && held.length === 0) return say('goal.meet');
  const next = nextHint(story, held);
  return next ? t(story.hints[next]!) : '';
}

export function mountHud(root: HTMLElement, { voices, touch, brief, story }: HudOptions): () => void {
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
  const reread = button('?', 'read-briefing', () => {
    if (!isLocked()) brief?.();
  });
  const arrows = ARROWS.map(([dir, arrow]) => padButton(dir, arrow));
  const act = button('', 'act primary', pressAction);
  const controls = touch ? [h('div', { class: 'pad' }, ...arrows), act] : [];

  const bar = h('nav', { id: 'hud', class: touch ? 'touch' : 'keys' },
    h('div', { class: 'toolbar' }, notebook, brief ? reread : null, lang, sound), hint, ...controls);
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
    hint.textContent = goal(story, voices);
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
