import type { InterviewScript } from '../../src/content/types.ts';
import { script } from './fixtures.ts';

export { voices } from './fixtures.ts';
const l = (s: string) => ({ en: s, ms: `${s} ms` });
const base = script('solo');

/** The second beat is opened by the voice "first"; anything else gets the wrong-voice line. */
export const scripts: InterviewScript = {
  ...base,
  again: l('said that already'),
  beats: base.beats.map((b, i) => (i === 1 ? { ...b, fits: 'voice', opensWith: ['first'], wrongVoice: l('not that one') } : b)),
};
