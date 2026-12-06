// A full-screen story page: a heading, something to read, and the ways on. It redraws for a change of language.
import { onLangChange } from '../../i18n/i18n.ts';
import { langToggle, markLang, onSpace } from '../dialog.ts';
import { h } from '../dom.ts';
import { holdFocus } from '../focus.ts';
import { settler } from '../settle.ts';

export interface Page { title: string; body: Node[]; buttons: HTMLButtonElement[] }
export interface Sheet {
  /** Draws again; `top` goes back to the start of the page, as for a new one. */
  redraw(top?: boolean): void;
  close(): void;
  body: HTMLElement;
}

export function openSheet(root: HTMLElement, className: string, page: () => Page): Sheet {
  const lang = langToggle();
  const title = h('h2');
  const body = h('div', { class: 'briefing-body', tabindex: '0' });
  const nav = h('footer');
  const el = h('section', { class: `briefing story ${className}`, role: 'dialog', 'aria-modal': 'true', tabindex: '-1' },
    h('div', { class: 'briefing-sheet frame' }, h('header', {}, h('span'), lang), title, body, nav));

  const settle = settler(el, 'footer button');
  const redraw = (top = false) => {
    if (!el.isConnected) return;
    const focused = el.contains(document.activeElement) ? document.activeElement!.getAttribute('data-key') : null;
    const scrolled = body.scrollTop;
    const next = page();
    title.textContent = next.title;
    el.setAttribute('aria-label', next.title);
    body.setAttribute('aria-label', next.title);
    body.replaceChildren(...next.body);
    nav.replaceChildren(...next.buttons);
    markLang(lang);
    body.scrollTop = top ? 0 : scrolled;
    if (focused) el.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus();
    else if (top && !el.contains(document.activeElement)) el.focus();
  };
  const stopLang = onLangChange(() => redraw());
  const stopSpace = onSpace(el, () => body, () => nav.querySelector<HTMLButtonElement>('.primary:not([disabled])')?.click());
  const release = holdFocus(el);
  const close = () => {
    stopLang();
    stopSpace();
    el.remove();
    release();
  };
  root.append(el);
  settle();
  redraw(true);
  el.focus();
  return { redraw, close, body };
}
