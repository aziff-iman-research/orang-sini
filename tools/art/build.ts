/** `npm run art`: draws every sheet from code and writes it, with atlas.json, to public/assets. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { animalSheet } from './animals.ts';
import { busPicture } from './bus.ts';
import { portraitSheet } from './portraits.ts';
import { spriteSheet } from './sprites.ts';
import { tileSheet } from './tiles.ts';
import { uiSheet } from './ui.ts';

export function buildAssets(outDir: string): void {
  mkdirSync(outDir, { recursive: true });
  const tiles = tileSheet();
  const sprites = spriteSheet();
  const portraits = portraitSheet();
  const ui = uiSheet();
  const animals = animalSheet();
  for (const [file, { sheet }] of Object.entries({ tiles, sprites, portraits, ui, animals })) {
    writeFileSync(join(outDir, `${file}.png`), sheet.toPNG());
  }
  writeFileSync(join(outDir, 'bus.png'), busPicture().toPNG());
  const atlas = { tiles: tiles.index, sprites: sprites.index, portraits: portraits.index, ui: ui.index, animals: animals.index };
  writeFileSync(join(outDir, 'atlas.json'), JSON.stringify(atlas, null, 2) + '\n');
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const out = join(import.meta.dirname, '../../public/assets');
  buildAssets(out);
  console.log(`art written to ${out}`);
}
