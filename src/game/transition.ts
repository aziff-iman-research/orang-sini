// The way into an interview: the screen is woven over, strip by strip, like a mat.

export const WIPE_MS = 400;
const LIFT_MS = 180;
const COLUMNS = 12, ROWS = 8, CELL_MS = 160;

/** Resolves once the weave has covered the host; call the returned `lift` to unpick it. */
export function playWipe(host: HTMLElement): Promise<() => void> {
  const wipe = document.createElement('div');
  wipe.className = 'wipe';
  wipe.setAttribute('aria-hidden', 'true');
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      const over = (x + y) % 2 === 0;
      const cell = document.createElement('i');
      cell.className = over ? 'warp' : 'weft';
      // The two strands arrive from different corners and cross in the middle.
      const order = over ? (x + y) / (COLUMNS + ROWS - 2) : (COLUMNS - 1 - x + y) / (COLUMNS + ROWS - 2);
      cell.style.animationDelay = `${Math.round(order * (WIPE_MS - CELL_MS))}ms`;
      cell.style.animationDuration = `${CELL_MS}ms`;
      wipe.append(cell);
    }
  }
  host.append(wipe);
  const lift = () => {
    wipe.classList.add('lifting');
    setTimeout(() => wipe.remove(), LIFT_MS);
  };
  return new Promise((resolve) => setTimeout(() => resolve(lift), WIPE_MS));
}
