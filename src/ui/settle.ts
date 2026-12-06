// A second tap in the same place must not act on what the first one has just brought up.
export const SETTLE_MS = 450;

/**
 * For a moment after one of `buttons` inside `el` is tapped or pressed, further presses on them do nothing.
 * A click made by the page itself (the Space bar's shortcut) is not held back. Returns what starts that
 * moment without a press, for a screen that has just appeared.
 */
export function settler(el: HTMLElement, buttons: string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    el.setAttribute('data-settling', '');
    clearTimeout(timer);
    timer = setTimeout(() => el.removeAttribute('data-settling'), SETTLE_MS);
  };
  el.addEventListener('click', (e) => {
    // A pointer leaves a click count; a key press is trusted but has none; script is neither.
    if (!(e.isTrusted || e.detail > 0) || !(e.target as Element).closest(buttons)) return;
    if (!el.hasAttribute('data-settling')) return settle();
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  return settle;
}
