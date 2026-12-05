// Interface labels. The shared ones live in content/strings.json; the few the screens need beyond it are here.
import type { L10n } from '../content/types.ts';
import strings from '../../content/strings.json';
import { t } from '../i18n/i18n.ts';

const EXTRA = {
  'ui.close': { en: 'Close', ms: 'Tutup' },
  'ui.back': { en: 'Back', ms: 'Kembali' },
  'ui.toTown': { en: 'Back to town', ms: 'Kembali ke pekan' },
  'ui.seeCard': { en: 'See the card', ms: 'Lihat kad' },
  'ui.chooseVoice': { en: 'Which voice do you bring up?', ms: 'Suara mana yang anda mahu bawa?' },
  'ui.page': { en: 'p.', ms: 'hlm.' },
  'ui.framing': { en: 'What the report says around it', ms: 'Apa kata laporan di sekelilingnya' },
  'ui.beside': { en: 'Heard side by side with', ms: 'Didengar bersebelahan dengan' },
  'ui.tagline': { en: "A fieldworker's walk through one town. Listen first.", ms: 'Seorang penyelidik lapangan meronda sebuah pekan. Dengar dahulu.' },
  'ui.credit': { en: 'An IMAN Research game, built from three published youth studies.', ms: 'Permainan IMAN Research, dibina daripada tiga kajian belia yang diterbitkan.' },
  'ui.language': { en: 'Language', ms: 'Bahasa' },
  'ui.erase': { en: 'Starting again erases the voices in your notebook.', ms: 'Mula semula akan memadam suara dalam buku nota anda.' },
  'ui.eraseYes': { en: 'Yes, erase it', ms: 'Ya, padam' },
  'ui.eraseNo': { en: 'Keep it', ms: 'Simpan' },
  'ui.look': { en: 'Look', ms: 'Rupa' },
  'ui.talk': { en: 'Talk', ms: 'Borak' },
  'ui.up': { en: 'Walk up', ms: 'Jalan ke atas' },
  'ui.down': { en: 'Walk down', ms: 'Jalan ke bawah' },
  'ui.left': { en: 'Walk left', ms: 'Jalan ke kiri' },
  'ui.right': { en: 'Walk right', ms: 'Jalan ke kanan' },
  'ui.howtoTouch': {
    en: 'Walk with the pad, or tap where you want to go. Stand beside someone to talk.',
    ms: 'Jalan guna pad, atau ketik tempat dituju. Berdiri sebelah orang untuk borak.',
  },
  'ui.howto': {
    en: 'Walk with the arrow keys, or click where you want to go. To talk, stand beside someone and press Space.',
    ms: 'Jalan dengan kekunci anak panah, atau klik tempat yang anda mahu tuju. Untuk berborak, berdiri di sebelah seseorang dan tekan Space.',
  },
} satisfies Record<string, L10n>;

const ALL = { ...strings, ...EXTRA };
export type Word = keyof typeof ALL;

/** The label in the current language. */
export const say = (key: Word): string => t(ALL[key]);
