import type { Story } from '../../src/content/types.ts';

export const l = (s: string) => ({ en: s, ms: `${s} ms` });
export const screen = (name: string) => ({ title: l(name), body: [l(`${name} body`)], sources: [] });
export const story: Story = {
  advert: { ...screen('advert'), apply: l('Apply') },
  hiring: {
    opening: l('hello'),
    questions: [1, 2].map((n) => ({ ask: l(`ask${n}`), replies: [1, 2].map((r) => ({ says: l(`say${n}${r}`), answer: l(`answer${n}${r}`) })) })),
    closing: l('hired'),
  },
  bus: screen('bus'),
  lead: { name: l('Lead'), portrait: 'x' },
  contact: { name: l('Contact'), portrait: 'x', arrival: [l('welcome')], waiting: l('waiting'), ready: l('ready'), after: l('after') },
  hints: { solo: l('hint solo'), first: l('hint first'), second: l('hint second') },
  messages: [{ after: 1, body: [l('msg1')], sources: [] }, { after: 3, body: [l('msg3')], sources: [] }],
  themes: ['work', 'school', 'home', 'vote'].map((id) => ({ id, label: l(id) })),
  writeup: { ...screen('writeup'), pick: l('pick'), filed: l('filed') },
  report: { title: l('Report'), intro: l('intro'), shared: l('Shared'), apart: l('Apart') },
  ending: { lines: [l('well done')] },
};
