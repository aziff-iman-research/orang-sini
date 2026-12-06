// A framed sheet over the town, with the language switch and a way out. It redraws when the language changes.
import { getLang, onLangChange, setLang } from '../i18n/i18n.ts';
import { button, h } from './dom.ts';
import { holdFocus } from './focus.ts';
import { settler } from './settle.ts';
import { say } from './words.ts';

/** "BM | EN", with the language in use marked. */
export function langToggle(): HTMLButtonElement {
  const el = button('', 'lang', () => setLang(getLang() === 'en' ? 'ms' : 'en'));
  markLang(el);
  return el;
}

export function markLang(el: HTMLElement): void {
  const part = (lang: 'ms' | 'en', text: string) => h('span', getLang() === lang ? { class: 'on' } : {}, text);
  el.replaceChildren(part('ms', 'BM'), ' | ', part('en', 'EN'));
  // The words on the button come first, so that saying them picks it.
  el.setAttribute('aria-label', `BM | EN: ${getLang() === 'en' ? 'Tukar ke Bahasa Malaysia' : 'Switch to English'}`);
}

const SHEETS = '.dialog, .briefing, .interview, .title';

/**
 * Space does what `act` does while `el` is up, unless a control has the focus and wants the key for itself.
 * It listens on the window, after the town's own listener, so the press that closes cannot also reopen.
 */
export function onSpace(el: HTMLElement, scroller: () => HTMLElement | null, act: () => void): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || !el.isConnected) return;
    // With two sheets up, the one on top is the one meant.
    if (el.parentElement && [...el.parentElement.children].filter((c) => c.matches(SHEETS)).at(-1) !== el) return;
    if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select')) return;
    e.preventDefault();
    if (e.repeat) return;
    const box = scroller();
    // A long sheet is read to the end first.
    if (box && box.scrollTop + box.clientHeight < box.scrollHeight - 2) box.scrollTop += box.clientHeight * 0.85;
    else act();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

export interface DialogOptions {
  className: string;
  title: () => string;
  body: () => Node[];
  onClose?: () => void;
}

export function openDialog(root: HTMLElement, options: DialogOptions): { close: () => void } {
  const title = h('h2');
  const body = h('div', { class: 'dialog-body', tabindex: '0' });
  const lang = langToggle();
  const leave = button('', 'close primary', () => close());
  const el = h('section', { class: `dialog frame ${options.className}`, role: 'dialog', 'aria-modal': 'true', tabindex: '-1' },
    h('header', {}, title, lang), body, h('footer', {}, leave));
  const draw = () => {
    title.textContent = options.title();
    el.setAttribute('aria-label', title.textContent);
    body.setAttribute('aria-label', title.textContent);
    body.replaceChildren(...options.body());
    leave.textContent = say('ui.close');
    markLang(lang);
  };
  const stop = onLangChange(draw);
  const close = () => {
    stop();
    stopSpace();
    el.remove();
    release();
    options.onClose?.();
  };
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  const stopSpace = onSpace(el, () => body, () => close());
  settler(el, 'footer button, .dialog-body button.primary')();
  draw();
  const release = holdFocus(el);
  root.append(el);
  el.focus();
  return { close };
}
