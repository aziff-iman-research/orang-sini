// Who stands where, from content/town.json.
import { TOWN, VOICES } from './content.ts';
import type { Dir } from './grid.ts';

export interface Npc { voiceId: string; sprite: string; x: number; y: number; facing: Dir }

export function npcsOn(map: string): Npc[] {
  return TOWN.npcs.filter((n) => n.map === map).flatMap((n) => {
    const voice = VOICES.find((v) => v.id === n.voiceId);
    return voice ? [{ voiceId: n.voiceId, sprite: voice.character.sprite, x: n.x, y: n.y, facing: n.facing }] : [];
  });
}
