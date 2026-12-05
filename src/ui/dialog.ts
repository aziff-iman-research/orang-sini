// A framed sheet over the town, with the language switch and a way out. It redraws when the language changes.
import { getLang, onLangChange, setLang } from '../i18n/i18n.ts';
import { button, h } from './dom.ts';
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
  el.setAttribute('aria-label', getLang() === 'en' ? 'Tukar ke Bahasa Malaysia' : 'Switch to English');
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
    body.replaceChildren(...options.body());
    leave.textContent = say('ui.close');
    markLang(lang);
  };
  const stop = onLangChange(draw);
  const close = () => {
    stop();
    el.remove();
    options.onClose?.();
  };
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  draw();
  root.append(el);
  el.focus();
  return { close };
}
