// The pixel pieces as the web layer uses them: cut once from the loaded sheets, then used from memory.

export interface Rect { x: number; y: number; w: number; h: number }
export interface Atlas {
  tiles: Record<string, number>;
  sprites: Record<string, { row: number }>;
  animals: Record<string, { row: number }>;
  portraits: Record<string, number>;
  ui: Record<string, Rect>;
}
export const PICTURES = ['bus', 'desk', 'postcard', 'rooftop'] as const;
type Picture = (typeof PICTURES)[number];
export type Sheets = Record<'ui' | 'portraits' | 'people' | Picture, CanvasImageSource>;
const SIZE: Record<Picture, [number, number]> = { bus: [240, 96], desk: [240, 96], postcard: [240, 144], rooftop: [240, 144] };

const PORTRAIT = 48, PORTRAIT_COLUMNS = 4;
const portraits = new Map<string, string>();
const standing = new Map<string, string>();

function cut(sheet: CanvasImageSource, r: Rect): string {
  const canvas = document.createElement('canvas');
  canvas.width = r.w;
  canvas.height = r.h;
  canvas.getContext('2d')!.drawImage(sheet, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  return canvas.toDataURL();
}

/** Each interface piece becomes a CSS variable, --art-<name>. */
export function cutArt(sheets: Sheets, atlas: Atlas): void {
  for (const name of PICTURES) {
    const [w, h] = SIZE[name];
    document.documentElement.style.setProperty(`--art-${name}`, `url("${cut(sheets[name], { x: 0, y: 0, w, h })}")`);
  }
  for (const [name, rect] of Object.entries(atlas.ui)) {
    document.documentElement.style.setProperty(`--art-${name.replaceAll('_', '-')}`, `url("${cut(sheets.ui, rect)}")`);
  }
  for (const [key, i] of Object.entries(atlas.portraits)) {
    portraits.set(key, cut(sheets.portraits, {
      x: (i % PORTRAIT_COLUMNS) * PORTRAIT, y: Math.floor(i / PORTRAIT_COLUMNS) * PORTRAIT, w: PORTRAIT, h: PORTRAIT,
    }));
  }
  for (const [key, { row }] of Object.entries(atlas.sprites)) {
    standing.set(key, cut(sheets.people, { x: 0, y: row * 24, w: 16, h: 24 }));
  }
}

function paint(el: HTMLElement, url: string | undefined): HTMLElement {
  if (url) el.style.backgroundImage = `url("${url}")`;
  return el;
}

export const withPortrait = (el: HTMLElement, key: string) => paint(el, portraits.get(key));
export const withSprite = (el: HTMLElement, key: string) => paint(el, standing.get(key));
