// What a new fieldworker is told on arriving: the job, the goal and the ground rules. A few short pages,
// skippable from any of them and readable again from the controls bar.
import type { Briefing } from '../content/types.ts';
import { onLangChange, t } from '../i18n/i18n.ts';
import { langToggle, markLang, onSpace } from './dialog.ts';
import { button, h } from './dom.ts';
import { reveal, sourceList } from './source.ts';
import { say, type Word } from './words.ts';

export function showBriefing(
  root: HTMLElement, briefing: Briefing, onDone: (skipped: boolean) => void, skipWord: Word = 'briefing.skip',
): void {
  let at = 0;
  const lang = langToggle();
  const count = h('p', { class: 'page-count' });
  const title = h('h2');
  const body = h('div', { class: 'briefing-body', tabindex: '0' });
  const nav = h('footer');
  const el = h('section', { class: 'briefing', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' },
    h('div', { class: 'briefing-sheet frame' }, h('header', {}, count, lang), title, body, nav));

  const finish = (skipped = false) => {
    if (!el.isConnected) return;
    stop();
    stopSpace();
    el.remove();
    onDone(skipped);
  };
  const turn = (by: number) => {
    at += by;
    draw();
    body.scrollTop = 0;
  };

  const draw = () => {
    const page = briefing.pages[at]!;
    const last = at === briefing.pages.length - 1;
    count.textContent = `${at + 1} / ${briefing.pages.length}`;
    title.textContent = t(page.title);
    el.setAttribute('aria-label', title.textContent);
    body.replaceChildren(...page.body.map((p) => h('p', {}, t(p))));
    if (page.sources.length) body.append(reveal([sourceList(page.sources)]));
    const hadFocus = nav.contains(document.activeElement);
    const back = button(say('briefing.back'), 'back', () => turn(-1));
    back.disabled = at === 0;
    const next = last
      ? button(say('briefing.begin'), 'begin primary', () => finish())
      : button(say('briefing.next'), 'next primary', () => turn(1));
    nav.replaceChildren(back, button(say(skipWord), 'skip', () => finish(true)), next);
    if (hadFocus) next.focus();
    markLang(lang);
  };

  const stop = onLangChange(draw);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(true); });
  const stopSpace = onSpace(el, () => body, () => nav.querySelector<HTMLButtonElement>('.next, .begin')?.click());
  draw();
  root.append(el);
  el.focus();
}
