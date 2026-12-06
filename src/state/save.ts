// The saved game: one localStorage entry. Anything unreadable counts as no save.
import type { Lang } from '../content/types.ts';

export const SAVE_KEY = 'orang-sini-save', SAVE_VERSION = 1;

export interface SaveData {
  version: 1; name: string; look: number; lang: Lang; sound: boolean;
  held: string[]; attempted: Record<string, number>; pos: { map: string; x: number; y: number };
  /** Added after the first release, so a save may lack them. */
  briefed?: boolean; coached?: boolean; voiceTaught?: boolean;
  /** The story: the contact met, themes picked per voice, the report written, voices when the lead last wrote. */
  met?: boolean; themes?: Record<string, string[]>; finished?: boolean; read?: number;
  /** Animals patted, and the satay orders delivered once the errand is taken on. */
  petted?: string[]; errand?: string[];
}

const NAME_LENGTH = 12;
const DEFAULT_NAME: Record<Lang, string> = { en: 'Fieldworker', ms: 'Penyelidik' };

/** pos.map is empty until the town scene has placed the player. */
export function newSave(lang: Lang): SaveData {
  return {
    version: SAVE_VERSION, name: DEFAULT_NAME[lang], look: 0, lang, sound: false,
    held: [], attempted: {}, pos: { map: '', x: 0, y: 0 },
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function isSaveData(d: unknown): d is SaveData {
  return isRecord(d)
    && d.version === SAVE_VERSION
    && typeof d.name === 'string'
    && Number.isInteger(d.look)
    && (d.lang === 'en' || d.lang === 'ms')
    && typeof d.sound === 'boolean'
    && Array.isArray(d.held) && d.held.every((id) => typeof id === 'string')
    && isRecord(d.attempted) && Object.values(d.attempted).every(Number.isFinite)
    && isRecord(d.pos) && typeof d.pos.map === 'string'
    && Number.isFinite(d.pos.x) && Number.isFinite(d.pos.y)
    && [d.briefed, d.coached, d.voiceTaught, d.met, d.finished].every((v) => v === undefined || typeof v === 'boolean')
    && (d.read === undefined || Number.isInteger(d.read))
    && [d.petted, d.errand].every((v) => v === undefined || (Array.isArray(v) && v.every((id) => typeof id === 'string')))
    && (d.themes === undefined || (isRecord(d.themes) && Object.values(d.themes)
      .every((ids) => Array.isArray(ids) && ids.every((id) => typeof id === 'string'))));
}

/** Null when there is no save or it cannot be used. Never throws. */
export function load(storage: Storage): SaveData | null {
  try {
    const data: unknown = JSON.parse(storage.getItem(SAVE_KEY) ?? 'null');
    // One voice once, and a name that can be shown, whatever was put in the file.
    return isSaveData(data) ? { ...data, held: [...new Set(data.held)], name: sanitiseName(data.name, data.lang) } : null;
  } catch {
    return null;
  }
}

/** Storage that is full or blocked loses the save, not the game. */
export function save(storage: Storage, d: SaveData): void {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch {
    // keep playing
  }
}

export function clear(storage: Storage): void {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // keep playing
  }
}

/** What was typed, as plain text of at most 12 characters; empty when there is nothing to see in it. */
export function cleanName(raw: string): string {
  const plain = raw.replace(/[<>]/g, '').replace(/\p{Cc}+/gu, ' ').trim();
  const name = Array.from(plain).slice(0, NAME_LENGTH).join('').trim();
  return name.replace(/[\p{Cf}\s]/gu, '') !== '' ? name : '';
}

/** A name to show, even for a save without a usable one. Callers must still render it as text, never as markup. */
export function sanitiseName(raw: string, lang: Lang): string {
  return cleanName(raw) || DEFAULT_NAME[lang];
}
