// What the player is asking for, from the keyboard or the on-screen pad, and what is holding them still.
import type { Dir } from './grid.ts';

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
};

const held: Dir[] = [];
let tapped: Dir | null = null;
let action = false;
const locks = new Set<string>();

export function press(dir: Dir): void {
  release(dir);
  held.push(dir);
  tapped = dir; // a press shorter than a frame still moves one tile
}

export function release(dir: Dir): void {
  const i = held.indexOf(dir);
  if (i >= 0) held.splice(i, 1);
}

export function pressAction(): void {
  action = true;
}

/** The direction to walk now: the latest key still held, or one tapped since last asked. */
export function takeDir(): Dir | null {
  const dir = held.at(-1) ?? tapped;
  tapped = null;
  return dir;
}

export function takeAction(): boolean {
  const was = action;
  action = false;
  return was;
}

function forget(): void {
  held.length = 0;
  tapped = null;
  action = false;
}

export function lock(reason: string): void {
  locks.add(reason);
  forget();
}

export function unlock(reason: string): void {
  locks.delete(reason);
  forget();
}

export const isLocked = (): boolean => locks.size > 0;

/** Keys typed into a field belong to the field; Space and Enter on a button press the button. */
export function listenToKeyboard(target: Window = window): void {
  const keyName = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  target.addEventListener('keydown', (e) => {
    // macOS sends no key-up for a key let go while Cmd is down, so a modifier lets go of everything.
    if (e.metaKey || e.ctrlKey || e.altKey) return forget();
    if (isLocked()) return;
    const el = e.target as Element | null;
    if (el?.closest?.('input, textarea, select')) return;
    const key = keyName(e);
    const dir = KEYS[key];
    if (dir) {
      e.preventDefault();
      if (!e.repeat) press(dir);
    } else if ((key === ' ' || key === 'Enter') && !el?.closest?.('button, a')) {
      e.preventDefault();
      if (!e.repeat) pressAction();
    }
  });
  target.addEventListener('keyup', (e) => {
    const dir = KEYS[keyName(e)];
    if (dir) release(dir);
    if (e.metaKey) forget();
  });
  target.addEventListener('blur', forget);
}
