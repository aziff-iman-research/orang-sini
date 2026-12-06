// Interface labels. The shared ones live in content/strings.json; the few the screens need beyond it are here.
import type { L10n } from '../content/types.ts';
import strings from '../../content/strings.json';
import { t } from '../i18n/i18n.ts';

const EXTRA = {
  'load.failed': { en: 'The town did not finish loading.', ms: 'Pekan ini tidak habis dimuatkan.' },
  'load.retry': { en: 'Try again', ms: 'Cuba lagi' },
  'title.unsaved': { en: 'Progress cannot be kept in this browser (a private window?). It will be lost when you close this page.', ms: 'Kemajuan tidak dapat disimpan dalam pelayar ini (tetingkap peribadi?). Ia akan hilang apabila halaman ini ditutup.' },
  'hud.label': { en: 'Controls', ms: 'Kawalan' },
  'ui.close': { en: 'Close', ms: 'Tutup' },
  'ui.back': { en: 'Back', ms: 'Kembali' },
  'ui.toTown': { en: 'Back to town', ms: 'Kembali ke pekan' },
  'ui.seeCard': { en: 'See the card', ms: 'Lihat kad' },
  'ui.chooseVoice': { en: 'Which voice do you bring up?', ms: 'Suara mana yang anda mahu gunakan?' },
  'ui.page': { en: 'p.', ms: 'hlm.' },
  'ui.framing': { en: 'What the report says around it', ms: 'Apa kata laporan di sekitar petikan ini' },
  'ui.beside': { en: 'Heard side by side with', ms: 'Didengar seiring dengan' },
  'ui.tagline': { en: "A fieldworker's walk through one town. Listen first.", ms: 'Seorang penyelidik lapangan menyusuri sebuah pekan. Dengar dahulu.' },
  'ui.credit': { en: 'An IMAN Research game, built from three published youth studies.', ms: 'Sebuah permainan IMAN Research, berasaskan tiga kajian belia yang telah diterbitkan.' },
  'ui.language': { en: 'Language', ms: 'Bahasa' },
  'ui.erase': { en: 'Starting again erases the voices in your notebook.', ms: 'Mula semula akan memadam suara dalam buku nota anda.' },
  'ui.eraseYes': { en: 'Yes, erase it', ms: 'Ya, padamkan' },
  'ui.eraseNo': { en: 'Keep it', ms: 'Simpan' },
  'ui.look': { en: 'Look', ms: 'Rupa' },
  'ui.talk': { en: 'Talk', ms: 'Borak' },
  'ui.cat': { en: 'A cat', ms: 'Seekor kucing' },
  'ui.dog': { en: 'A dog', ms: 'Seekor anjing' },
  'ui.chicken': { en: 'A chicken', ms: 'Seekor ayam' },
  'ui.mynah': { en: 'A mynah', ms: 'Seekor burung tiong' },
  'source.show': { en: 'Source', ms: 'Sumber' },
  'source.section': { en: 'Section', ms: 'Bahagian' },
  'finding.label': { en: 'Study finding, retold', ms: 'Dapatan kajian, diceritakan semula' },
  'story.skip': { en: 'Skip to the town', ms: 'Terus ke pekan' },
  'story.arrive': { en: 'Get off the bus', ms: 'Turun dari bas' },
  'story.writeNow': { en: 'Write up now', ms: 'Tulis laporan sekarang' },
  'story.later': { en: 'Later', ms: 'Nanti' },
  'story.finish': { en: 'See my report', ms: 'Lihat laporan saya' },
  'story.readReport': { en: 'Read your report', ms: 'Baca laporan anda' },
  'story.keepWalking': { en: 'Keep walking the town', ms: 'Terus meneroka pekan' },
  'story.toTitle': { en: 'Back to title', ms: 'Kembali ke skrin utama' },
  'friends.some': { en: 'Patted {n} of {total}. Pat them all and the orange cat will follow you once your report is in.', ms: 'Diusap: {n} daripada {total}. Usap semua, dan kucing oren akan ikut anda selepas laporan dihantar.' },
  'friends.waiting': { en: 'All {total} patted. File your report, and the orange cat will come along.', ms: 'Kesemua {total} sudah diusap. Hantar laporan anda, dan kucing oren akan ikut sama.' },
  'still.title': { en: 'Still to find in town', ms: 'Belum dijumpai di pekan' },
  'still.night': { en: 'Night has fallen on Seri Singgah. The hostel stairs now go up to the roof.', ms: 'Malam sudah tiba di Seri Singgah. Tangga asrama kini boleh dinaiki hingga ke bumbung.' },
  'still.cat': { en: 'Pat all {total} animals and the orange cat comes along. So far: {n} of {total}.', ms: 'Usap kesemua {total} haiwan dan kucing oren akan ikut anda. Setakat ini: {n} daripada {total}.' },
  'still.friend': { en: 'You patted all {total} animals. The orange cat is coming with you.', ms: 'Anda sudah usap kesemua {total} haiwan. Kucing oren akan ikut anda.' },
  'title.nameNote': { en: 'A nickname is fine. It stays on this device.', ms: 'Nama samaran pun boleh. Ia kekal dalam peranti ini.' },
  'title.nameNeeded': { en: 'Type a name to start.', ms: 'Taip nama untuk mula.' },
  'goal.meet': { en: 'Meet your contact at the bus station.', ms: 'Jumpa kenalan tempatan anda di stesen bas.' },
  'goal.write': { en: 'Enough heard. Write up with your contact.', ms: 'Sudah cukup. Tulis laporan bersama kenalan anda.' },
  'goal.walk': { en: 'Report written. The town is still yours.', ms: 'Laporan siap. Pekan ini masih milik anda.' },
  'story.end': { en: 'Finish', ms: 'Selesai' },
  'story.backToTown': { en: 'Back to the town', ms: 'Kembali ke pekan' },
  'hud.end': { en: 'End game', ms: 'Tamatkan permainan' },
  'ui.thought': { en: 'You think', ms: 'Anda terfikir' },
  'story.down': { en: 'Go back down', ms: 'Turun semula' },
  'errand.item': { en: 'Satay order', ms: 'Pesanan satay' },
  'chat.again': { en: '(You try the same approach again.)', ms: '(Anda cuba cara yang sama sekali lagi.)' },
  'chat.leave': { en: 'Leave', ms: 'Beredar' },
  'chat.leaveLong': { en: 'Leave: thank them and go', ms: 'Beredar: ucap terima kasih dan beredar' },
  'writeup.tagging': { en: 'You are filing this voice', ms: 'Anda sedang memfailkan suara ini' },
  'writeup.beside': { en: 'Heard beside it', ms: 'Didengar bersamanya' },
  'report.more': { en: 'Translation and background', ms: 'Terjemahan dan latar belakang' },
  'hud.controls': { en: 'Walk: arrow keys or click. Talk: Space.', ms: 'Jalan: kekunci anak panah atau klik. Borak: Space.' },
  'card.sectionGloss': { en: "The game's translation of the heading", ms: 'Terjemahan tajuk oleh permainan ini' },
  'ui.up': { en: 'Walk up', ms: 'Jalan ke atas' },
  'ui.down': { en: 'Walk down', ms: 'Jalan ke bawah' },
  'ui.left': { en: 'Walk left', ms: 'Jalan ke kiri' },
  'ui.right': { en: 'Walk right', ms: 'Jalan ke kanan' },
} satisfies Record<string, L10n>;

const ALL = { ...strings, ...EXTRA };
export type Word = keyof typeof ALL;

/** The label in both languages, for lines that must follow a change of language. */
export const word = (key: Word): L10n => ALL[key];

/** The label in the current language. */
export const say = (key: Word): string => t(ALL[key]);
