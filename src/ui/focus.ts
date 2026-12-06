// A sheet over the town keeps the keyboard to itself, and gives it back to where it came from.
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Whether the keyboard put the focus on `el`. A button clicked with a mouse is focused too, but must not get
 * the focus back: Space would then press it again instead of talking to the town.
 */
function byKeyboard(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true; // a browser that cannot tell: the safer thing for a keyboard user
  }
}

/** Tab goes round `el` instead of out of it. Returns what to call when `el` is put away. */
export function holdFocus(el: HTMLElement): () => void {
  const was = document.activeElement;
  const opener = was instanceof HTMLElement && byKeyboard(was) ? was : null;
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => !item.closest('[hidden]'));
    const first = items[0], last = items.at(-1);
    if (!first || !last) return;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === el)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  };
  el.addEventListener('keydown', onKey);
  return () => {
    el.removeEventListener('keydown', onKey);
    if (opener?.isConnected && opener !== document.body) opener.focus();
  };
}
