// Everything written for the game, read from content/ and built into the page.
import type { InterviewScript, TownData, Voice } from '../content/types.ts';
import town from '../../content/town.json';
import voiceList from '../../content/voices.json';

const files = import.meta.glob<InterviewScript>('../../content/interviews/*.json', { eager: true, import: 'default' });

export const TOWN = town as TownData;
export const VOICES = voiceList as Voice[];
export const SCRIPTS: InterviewScript[] = Object.values(files);
