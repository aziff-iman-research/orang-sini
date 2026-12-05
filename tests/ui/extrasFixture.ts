import type { Extras } from '../../src/content/types.ts';

const l = (s: string) => ({ en: s, ms: `${s} ms` });

export const extras: Extras = {
  thoughts: { 'o-bus': l('a bus'), 'o-stairs': l('later') },
  goodbyes: { solo: l('bye now') },
  end: { title: l('The end'), safe: l('safe to close'), postcard: [l('card line')], shelf: l('read them') },
  errand: {
    giver: 'g', ask: [l('help?')], accept: l('sure'), waiting: l('still going'), thanks: [l('thank you')], after: l('anytime'),
    takers: { a: l('mine, thanks'), b: l('at last') },
  },
  friend: l('a cat follows'),
  rooftop: { title: l('Roof'), body: [l('lights below')] },
  farewell: l('say goodbye'),
};
