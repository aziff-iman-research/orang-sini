// What a new fieldworker is told on arriving: the job, the goal and the ground rules. A few short pages,
// skippable from any of them and readable again from the controls bar.
import type { Briefing } from '../content/types.ts';
import { onLangChange, t } from '../i18n/i18n.ts';
import { langToggle, markLang, onSpace } from './dialog.ts';
import { button, h } from './dom.ts';
import { holdFocus } from './focus.ts';
import { settler } from './settle.ts';
import { reveal, sourceList } from './source.ts';
import { say } from './words.ts';

/** The first time through, the briefing is read to its end; read again later it can be left from any page. */
export function showBriefing(
  root: HTMLElement, briefing: Briefing, onDone: () => void, skippable = true, from?: string,
): void {
  let at = Math.max(0, briefing.pages.findIndex((p) => p.id === from));
  const lang = langToggle();
  const count = h('p', { class: 'page-count' });
  const title = h('h2');
  const body = h('div', { class: 'briefing-body', tabindex: '0' });
  const nav = h('footer');
  const el = h('section', { class: 'briefing', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' },
    h('div', { class: 'briefing-sheet frame' }, h('header', {}, count, lang), title, body, nav));

  const finish = () => {
    if (!el.isConnected) return;
    stop();
    stopSpace();
    el.remove();
    release();
    onDone();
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
    body.setAttribute('aria-label', title.textContent);
    body.replaceChildren(...page.body.map((p) => h('p', {}, t(p))));
    if (page.sources.length) body.append(reveal([...(page.detail ?? []).map((p) => h('p', {}, t(p))), sourceList(page.sources)]));
    const hadFocus = nav.contains(document.activeElement);
    const back = button(say('briefing.back'), 'back', () => turn(-1));
    back.disabled = at === 0;
    const next = last
      ? button(say('briefing.begin'), 'begin primary', finish)
      : button(say('briefing.next'), 'next primary', () => turn(1));
    nav.replaceChildren(back, ...(skippable ? [button(say('briefing.skip'), 'skip', finish)] : []), next);
    if (hadFocus) next.focus();
    markLang(lang);
  };

  const stop = onLangChange(draw);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && skippable) finish(); });
  const stopSpace = onSpace(el, () => body, () => nav.querySelector<HTMLButtonElement>('.next, .begin')?.click());
  settler(el, 'footer button')();
  draw();
  const release = holdFocus(el);
  root.append(el);
  el.focus();
}
