// Start-up: load the town's art, show the title, then hand the chosen save to the town and the overlay.
import Phaser from 'phaser';
import '../ui/styles.css';
import { getLang, onLangChange, setLang } from '../i18n/i18n.ts';
import type { SaveData } from '../state/save.ts';
import { current, replace, storage, update } from '../state/store.ts';
import { cutArt, type Atlas } from '../ui/art.ts';
import { mountChatter } from '../ui/chatter.ts';
import { showBriefing } from '../ui/briefing.ts';
import { mountHud } from '../ui/hud.ts';
import { mountInterviews } from '../ui/interviewPanel.ts';
import { publishStage, stageView } from '../ui/layout.ts';
import { play } from '../ui/sound.ts';
import { showTitle } from '../ui/title.ts';
import { BootScene } from './BootScene.ts';
import { BRIEFING, CITATIONS, COACH, SCRIPTS, TOWNSFOLK, VOICES } from './content.ts';
import { listenToKeyboard, lock, unlock } from './control.ts';
import { TownScene } from './TownScene.ts';

const stage = document.getElementById('stage')!;
const overlay = document.getElementById('overlay')!;
const view = () => stageView(document.documentElement.clientWidth, window.innerHeight);
const hasTouch = () => navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;

const markPage = () => { document.documentElement.lang = getLang(); };
onLangChange(markPage);

function begin(boot: Phaser.Scene, data: SaveData): void {
  replace(data);
  setLang(data.lang);
  onLangChange((lang) => update({ lang }));
  mountInterviews(overlay, { voices: VOICES, scripts: SCRIPTS, coach: COACH });
  mountChatter(overlay, { townsfolk: TOWNSFOLK, citations: CITATIONS });
  const brief = () => {
    lock('briefing');
    showBriefing(overlay, BRIEFING, () => {
      unlock('briefing');
      update({ briefed: true });
    });
  };
  mountHud(overlay, { voices: VOICES, touch: hasTouch(), brief });
  window.addEventListener('os:meet', () => play('meet'));
  window.addEventListener('os:voice', () => play('voice'));
  boot.scene.start('Town');
  if (!current().briefed) brief();
}

function ready(boot: Phaser.Scene): void {
  const sheet = (key: string) => boot.textures.get(key).getSourceImage() as HTMLImageElement;
  cutArt({ ui: sheet('ui'), portraits: sheet('portraits'), people: sheet('people') }, boot.cache.json.get('atlas') as Atlas);
  showTitle(overlay, { storage, begin: (data) => begin(boot, data) });
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: stage,
  width: view().w,
  height: view().h,
  pixelArt: true,
  banner: false,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.NONE, zoom: view().zoom },
  scene: [new BootScene(ready), TownScene],
});

const resize = () => {
  const { zoom, w, h } = view();
  game.scale.setZoom(zoom);
  game.scale.resize(w, h);
  publishStage(stage);
};
window.addEventListener('resize', resize);
game.events.once(Phaser.Core.Events.POST_RENDER, resize);
markPage();
listenToKeyboard();
