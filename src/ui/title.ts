// The first screen: language, your fieldworker's name and look, or carrying on where you left off.
import type { Lang } from '../content/types.ts';
import { getLang, onLangChange, setLang } from '../i18n/i18n.ts';
import { cleanName, clear, load, newSave, sanitiseName, type SaveData } from '../state/save.ts';
import { withSprite } from './art.ts';
import { button, h } from './dom.ts';
import { REPORT_TITLES } from './reports.ts';
import { say } from './words.ts';

/** Eight to choose from, women and men mixed through two rows. The numbers are the sprites' and stay with old saves. */
const LOOKS = [0, 1, 2, 4, 3, 5, 6, 7];
const LANGUAGES: [Lang, string][] = [['ms', 'Bahasa Malaysia'], ['en', 'English']];

export interface TitleOptions {
  storage: Storage; begin: (data: SaveData) => void;
  /** False when the browser is known to keep nothing; otherwise the storage is tried. */
  kept?: boolean;
}

function canKeep(storage: Storage): boolean {
  try {
    storage.setItem('orang-sini-probe', '1');
    storage.removeItem('orang-sini-probe');
    return true;
  } catch {
    return false;
  }
}

export function showTitle(root: HTMLElement, { storage, begin, kept = canKeep(storage) }: TitleOptions): void {
  let saved = load(storage);
  if (saved) setLang(saved.lang);
  let typed = '';
  let look = 0;
  let confirming = false;
  /** Start was pressed with no name yet. */
  let wanting = false;

  const el = h('main', { class: 'title', tabindex: '-1' });

  const leave = (data: SaveData) => {
    stop();
    el.remove();
    begin(data);
  };

  const languages = () => h('div', { class: 'choices languages', role: 'group', 'aria-label': say('ui.language') },
    ...LANGUAGES.map(([lang, label]) =>
      button(label, 'choice', () => setLang(lang), { 'data-lang': lang, lang, 'aria-pressed': String(getLang() === lang) })));

  const newGame = (): Node[] => {
    // Names are only ever written as text, whatever was typed.
    const preview = h('p', { class: 'name-preview' });
    const input = h('input', { name: 'fieldworker', type: 'text', maxlength: '40', autocomplete: 'off', spellcheck: 'false' });
    input.value = typed;
    const needed = () => h('p', { class: 'warning name-needed', role: 'alert' }, say('title.nameNeeded'));
    const show = () => { preview.textContent = cleanName(input.value); };
    input.addEventListener('input', () => {
      typed = input.value;
      show();
      if (cleanName(typed)) {
        wanting = false;
        el.querySelector('.name-needed')?.remove();
      }
    });
    show();
    const looks = LOOKS.map((n, i) => {
      const choice = button('', 'look', () => {
        look = n;
        for (const other of looks) other.setAttribute('aria-pressed', String(other === choice));
      }, { 'data-look': String(n), 'aria-label': `${say('ui.look')} ${i + 1}`, 'aria-pressed': String(look === n) });
      choice.append(withSprite(h('span', { class: 'sprite' }), `player${n}`), h('span', { class: 'look-number' }, String(i + 1)));
      return choice;
    });
    return [
      h('label', {}, h('span', {}, say('title.name')), input),
      h('p', { class: 'name-note' }, say('title.nameNote')),
      preview,
      ...(wanting ? [needed()] : []),
      h('fieldset', {}, h('legend', {}, say('title.look')), h('div', { class: 'choices looks' }, ...looks)),
      button(say('title.start'), 'start primary', () => {
        const name = cleanName(typed);
        if (name) {
          leave({ ...newSave(getLang()), name, look });
          return;
        }
        wanting = true;
        if (!el.querySelector('.name-needed')) preview.after(needed());
        input.focus();
      }),
    ];
  };

  const comingBack = (data: SaveData): Node[] => [
    h('p', { class: 'name-preview' }, sanitiseName(data.name, getLang())),
    // Another tab may have played on since this page was opened.
    button(say('title.continue'), 'continue primary', () => leave({ ...(load(storage) ?? data), lang: getLang() })),
    ...(confirming
      ? [
        h('p', { class: 'warning', role: 'alert' }, say('ui.erase')),
        h('div', { class: 'choices' },
          button(say('ui.eraseYes'), 'erase-yes', () => { clear(storage); saved = null; confirming = false; draw(); }),
          button(say('ui.eraseNo'), 'erase-no', () => { confirming = false; draw(); })),
      ]
      : [button(say('title.again'), 'again', () => { confirming = true; draw(); })]),
  ];

  const draw = () => {
    el.replaceChildren(h('div', { class: 'title-sheet frame' },
      h('h1', {}, 'Orang Sini'),
      h('p', { class: 'tagline' }, say('ui.tagline')),
      languages(),
      ...(kept ? [] : [h('p', { class: 'warning unsaved', role: 'status' }, say('title.unsaved'))]),
      ...(saved ? comingBack(saved) : newGame()),
      h('footer', {},
        h('p', {}, say('ui.credit')),
        h('ul', { lang: 'en' }, ...Object.values(REPORT_TITLES).map((title) => h('li', {}, h('cite', {}, title)))))));
  };

  const stop = onLangChange(draw);
  draw();
  root.append(el);
}
