export type Lang = 'en' | 'ms';
export type L10n = { en: string; ms: string };
export type ReportId = 'orang-kita' | 'kosj-chinese' | 'kosj-indian';
export type Move = 'listen' | 'probe' | 'share' | 'reassure' | 'voice';

export interface BibleEntry {
  id: string; report: ReportId; section: string;
  pdfPage: number; printedPage: number;
  quote: string;            // verbatim, as printed
  framing: string;          // the report's own framing, paraphrased, English
  hard: boolean;            // voices resentment or a stereotype about another community
  about: ReportId | null;   // for hard quotes: the community spoken about
}
export interface Voice {
  id: string; bibleId: string; report: ReportId;
  printedPage: number; pdfPage: number; section: string;
  quote: string;                       // verbatim, as printed
  quoteLang: Lang;                     // the language the quote is printed in
  quoteGloss: string;                  // the game's own translation into the other language
  sectionGloss?: string;               // the game's BM translation of the section heading
  framing: L10n;
  character: { name: string; place: L10n; blurb: L10n; sprite: string; portrait: string };
  hard: boolean; pairId: string | null;
}
export interface Beat {
  line: L10n;                          // what the character says; carries the tell
  fits: Move;
  opensWith: string[];                 // voice ids that fit when fits === 'voice'
  replies: Record<Move, L10n>;         // the character's reply to each move
  says: Record<Move, L10n>;            // what the player says when picking each move here
  note: L10n;                          // field note: what the person seems to need
  wrongVoice?: L10n;                   // on a beat a voice opens: the reply to the wrong one
}
export interface InterviewScript {
  voiceId: string; guard: number; patience: number;
  opening: L10n;
  consent: { ask: L10n; answer: L10n }; // the player explains the study; the person agrees
  beats: Beat[];                       // at least 3
  politeAnswer: L10n; realStory: L10n;
  again?: L10n;                        // said when an approach that missed is tried again at once
}
export interface TownData {
  name: L10n;
  npcs: { voiceId: string; map: string; x: number; y: number; facing: 'up'|'down'|'left'|'right' }[];
}
export interface Briefing {
  pages: {
    id: string; title: L10n; body: L10n[];
    detail?: L10n[];                   // what the studies did, kept with the sources
    sources: { report: ReportId; printedPage: number; pdfPage: number }[];
  }[];
}
export const COACH_KEYS = ['from', 'consent', 'bars', 'cue', 'listen', 'probe', 'share', 'reassure', 'voice', 'won', 'lost'] as const;
export type Coach = Record<(typeof COACH_KEYS)[number], L10n>;

export type Facing = 'up' | 'down' | 'left' | 'right';
export interface Spot { id: string; map: string; x: number; y: number }
export interface World {
  doors: { map: string; x: number; y: number; to: { map: string; x: number; y: number; facing: Facing } }[];
  /** `behind`: a stall holder, drawn standing behind their counter. */
  people: (Spot & { facing: Facing; sprite: string; behind?: boolean })[];
  things: Spot[];                                        // the tile holds a visible object and blocks
  animals: (Spot & { sprite: string; roam: number })[];  // roam: tiles it may wander from x,y
  /** Everyday things the fieldworker has a thought about. One id may cover several tiles. */
  thoughts?: Spot[];
}
export interface Said { text: L10n; cite?: string }
export interface Townsfolk {
  people: Record<string, { name: L10n; lines: Said[] }>;
  things: Record<string, { title: L10n; body: Said[] }>;
  animals: Record<string, { line: L10n }>;
}
/** A finding the town may paraphrase: where it is printed, with no quote. */
export interface Citation {
  id: string; report: ReportId; section: string; printedPage: number; pdfPage: number; hard: boolean;
}

/** The person at the bus station who is not an interview: they greet the player and see the story through. */
export const CONTACT_ID = 'p-contact';
/** Voices held before the report can be written up. */
export const WRITE_UP_AT = 5;

export interface Source { report: ReportId; printedPage: number; pdfPage: number }
export interface Screen { title: L10n; body: L10n[]; sources: Source[] }
export interface Teller { name: L10n; portrait: string }
export interface Story {
  advert: Screen & { apply: L10n };
  hiring: { opening: L10n; questions: { ask: L10n; replies: { says: L10n; answer: L10n }[] }[]; closing: L10n };
  bus: Screen;
  lead: Teller;
  contact: Teller & { arrival: L10n[]; waiting: L10n; ready: L10n; after: L10n };
  /** Where to find each person, by voice id, in the order the story suggests them. */
  hints: Record<string, L10n>;
  /** The team lead writing to the player, once that many voices are held. */
  messages: { after: number; body: L10n[]; detail?: L10n[]; sources: Source[] }[];
  themes: { id: string; label: L10n }[];
  writeup: Screen & { pick: L10n; filed: L10n };
  report: { title: L10n; intro: L10n; shared: L10n; apart: L10n };
  ending: { lines: L10n[] };
}

/** The id of the hostel stairs among the thoughts: once the report is in, they lead up to the roof. */
export const STAIRS_ID = 'o-stairs';

/** The small things beside the story, and what opens once the report is written. */
export interface Extras {
  thoughts: Record<string, L10n>;
  /** One new line from each interviewee after the report, by voice id. */
  goodbyes: Record<string, L10n>;
  end: { title: L10n; safe: L10n; postcard: L10n[]; shelf: L10n };
  errand: {
    giver: string; ask: L10n[]; accept: L10n; waiting: L10n; thanks: L10n[]; after: L10n;
    /** What each person says when their order arrives, by person id. */
    takers: Record<string, L10n>;
  };
  friend: L10n;
  rooftop: { title: L10n; body: L10n[] };
  /** The goal line once the report is in. */
  farewell: L10n;
}
