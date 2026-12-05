// Everything written for the game, read from content/ and built into the page.
import type { Briefing, Citation, Coach, Extras, InterviewScript, Story, TownData, Townsfolk, Voice, World } from '../content/types.ts';
import briefing from '../../content/briefing.json';
import citations from '../../content/citations.json';
import coach from '../../content/coach.json';
import extras from '../../content/extras.json';
import story from '../../content/story.json';
import town from '../../content/town.json';
import townsfolk from '../../content/townsfolk.json';
import voiceList from '../../content/voices.json';
import world from '../../content/world.json';

const files = import.meta.glob<InterviewScript>('../../content/interviews/*.json', { eager: true, import: 'default' });

export const TOWN = town as TownData;
export const VOICES = voiceList as Voice[];
export const SCRIPTS: InterviewScript[] = Object.values(files);
export const BRIEFING = briefing as Briefing;
export const STORY = story as Story;
export const EXTRAS = extras as Extras;
export const COACH = coach as Coach;
export const WORLD = world as World;
export const TOWNSFOLK = townsfolk as Townsfolk;
export const CITATIONS = citations as Citation[];
