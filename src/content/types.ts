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
}
export interface InterviewScript {
  voiceId: string; guard: number; patience: number;
  opening: L10n;
  consent: { ask: L10n; answer: L10n }; // the player explains the study; the person agrees
  beats: Beat[];                       // at least 3
  politeAnswer: L10n; realStory: L10n;
}
export interface TownData {
  name: L10n;
  npcs: { voiceId: string; map: string; x: number; y: number; facing: 'up'|'down'|'left'|'right' }[];
}
export interface Briefing {
  pages: {
    id: string; title: L10n; body: L10n[];
    sources: { report: ReportId; printedPage: number; pdfPage: number }[];
  }[];
}
export const COACH_KEYS = ['from', 'consent', 'bars', 'cue', 'listen', 'probe', 'share', 'reassure', 'voice', 'won', 'lost'] as const;
export type Coach = Record<(typeof COACH_KEYS)[number], L10n>;

export type Facing = 'up' | 'down' | 'left' | 'right';
export interface Spot { id: string; map: string; x: number; y: number }
export interface World {
  doors: { map: string; x: number; y: number; to: { map: string; x: number; y: number; facing: Facing } }[];
  people: (Spot & { facing: Facing; sprite: string })[];
  things: Spot[];                                        // the tile holds a visible object and blocks
  animals: (Spot & { sprite: string; roam: number })[];  // roam: tiles it may wander from x,y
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
