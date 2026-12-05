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
}
export interface InterviewScript {
  voiceId: string; guard: number; patience: number;
  opening: L10n; beats: Beat[];        // at least 3
  politeAnswer: L10n; realStory: L10n;
}
export interface TownData {
  name: L10n;
  npcs: { voiceId: string; map: string; x: number; y: number; facing: 'up'|'down'|'left'|'right' }[];
}
