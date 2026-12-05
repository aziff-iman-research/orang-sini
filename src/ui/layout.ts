// Fitting the town window to the screen, and telling the style sheet where it ended up so the
// overlay can sit beneath it (upright) or across its lower half (wider than tall).
import { fitView, type View } from '../game/grid.ts';

const BANNER = 20, MARGIN = 8, FRAME = 4, CONTROLS = 190;

export function stageView(width: number, height: number): View {
  const upright = height >= width;
  return fitView(width, height - BANNER - MARGIN - FRAME - (upright ? CONTROLS : 0));
}

export function publishStage(stage: HTMLElement): void {
  const r = stage.getBoundingClientRect();
  const style = document.documentElement.style;
  style.setProperty('--stage-bottom', `${Math.round(r.bottom)}px`);
  style.setProperty('--stage-width', `${Math.round(r.width)}px`);
  style.setProperty('--stage-height', `${Math.round(r.height)}px`);
}
