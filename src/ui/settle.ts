// A second tap in the same place must not act on what the first one has just brought up.
export const SETTLE_MS = 450;

/**
 * For a moment after one of `buttons` inside `el` is tapped, further taps on them do nothing. The keyboard
 * is not held back. Returns what starts that moment without a tap, for a screen that has just appeared.
 */
export function settler(el: HTMLElement, buttons: string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    el.setAttribute('data-settling', '');
    clearTimeout(timer);
    timer = setTimeout(() => el.removeAttribute('data-settling'), SETTLE_MS);
  };
  el.addEventListener('click', (e) => {
    if (e.detail === 0 || !(e.target as Element).closest(buttons)) return;
    if (!el.hasAttribute('data-settling')) return settle();
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  return settle;
}
