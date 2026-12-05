// Small helpers for reading the overlay in jsdom.
export const $ = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T => {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`nothing matches ${selector}`);
  return el;
};
export const text = (root: ParentNode, selector: string): string => $(root, selector).textContent ?? '';
export const move = (root: ParentNode, name: string) => $<HTMLButtonElement>(root, `button[data-move="${name}"]`);
export const press = (root: ParentNode, ...moves: string[]) => moves.forEach((m) => move(root, m).click());
export const choose = (root: ParentNode, selector: string) => $<HTMLButtonElement>(root, selector).click();
export const flush = () => new Promise((r) => setTimeout(r, 0));
