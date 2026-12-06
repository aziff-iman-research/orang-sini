// Start-up: load the town's art, show the title, then hand the chosen save to the town and the overlay.
import Phaser from 'phaser';
import '../ui/styles.css';
import { getLang, onLangChange, setLang } from '../i18n/i18n.ts';
import type { SaveData } from '../state/save.ts';
import { current, replace, storage, storageKept, update } from '../state/store.ts';
import { cutArt, PICTURES, type Atlas, type Sheets } from '../ui/art.ts';
import { mountChatter } from '../ui/chatter.ts';
import { showBriefing } from '../ui/briefing.ts';
import { CONTACT_ID } from '../content/types.ts';
import { openEnd } from '../ui/story/end.ts';
import { mountExtras } from '../ui/story/extras.ts';
import { mountStory } from '../ui/story/mount.ts';
import { showPrologue } from '../ui/story/prologue.ts';
import { mountHud } from '../ui/hud.ts';
import { mountInterviews } from '../ui/interviewPanel.ts';
import { publishStage, stageView } from '../ui/layout.ts';
import { loaded, showLoadFailure } from '../ui/loading.ts';
import { armSound, play } from '../ui/sound.ts';
import { showTitle } from '../ui/title.ts';
import { BootScene } from './BootScene.ts';
import { BRIEFING, CITATIONS, COACH, EXTRAS, SCRIPTS, STORY, TOWNSFOLK, VOICES, WORLD } from './content.ts';
import { listenToKeyboard, lock, unlock } from './control.ts';
import { fallBack, renderType, watchDrawing } from './drawing.ts';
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
  mountInterviews(overlay, { voices: VOICES, scripts: SCRIPTS, coach: COACH, goodbyes: EXTRAS.goodbyes });
  const animals = WORLD.animals.map((a) => a.id);
  // Before the town talk, so that it can take what has become part of life after the report.
  mountExtras(overlay, { extras: EXTRAS, townsfolk: TOWNSFOLK, animals });
  mountChatter(overlay, { townsfolk: TOWNSFOLK, citations: CITATIONS, thoughts: EXTRAS.thoughts, animals });
  const ending = { extras: EXTRAS, toTitle: () => location.reload() };
  mountStory(overlay, { story: STORY, voices: VOICES, scripts: SCRIPTS, ...ending, animals });
  const end = () => {
    lock('end');
    openEnd(overlay, STORY, EXTRAS, {
      title: ending.toTitle,
      town: () => { unlock('end'); window.dispatchEvent(new CustomEvent('os:interview-closed')); },
    }, animals);
  };
  const arrived = () => {
    unlock('briefing');
    update({ briefed: true });
  };
  const brief = (from?: string) => {
    lock('briefing');
    showBriefing(overlay, BRIEFING, arrived, true, from);
  };
  /** Off the bus: the contact speaks first, so nobody has to guess who they are. */
  const greeted = () => {
    arrived();
    lock('meet');
    window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: 'person', id: CONTACT_ID } }));
  };
  mountHud(overlay, { voices: VOICES, touch: hasTouch(), brief: () => brief('how'), story: STORY, end, farewell: EXTRAS.farewell, scripts: SCRIPTS });
  armSound();
  window.addEventListener('os:meet', () => play('meet'));
  window.addEventListener('os:voice', () => play('voice'));
  boot.scene.start('Town');
  // Someone already carrying voices is not sent back to answer the advert.
  if (!current().briefed) {
    if (current().held.length) brief();
    else {
      lock('briefing');
      showPrologue(overlay, STORY, BRIEFING, greeted);
    }
  }
}

function failed(): void {
  drawn();
  loaded();
  showLoadFailure(overlay, () => location.reload());
}

function ready(boot: Phaser.Scene): void {
  drawn();
  loaded();
  const sheet = (key: string) => boot.textures.get(key).getSourceImage() as HTMLImageElement;
  const names = ['ui', 'portraits', 'people', ...PICTURES] as const;
  cutArt(Object.fromEntries(names.map((n) => [n, sheet(n)])) as Sheets, boot.cache.json.get('atlas') as Atlas);
  showTitle(overlay, { storage, kept: storageKept, begin: (data) => begin(boot, data) });
}

function startGame(): Phaser.Game {
  try {
    return new Phaser.Game({
      type: renderType,
      parent: stage,
      width: view().w,
      height: view().h,
      pixelArt: true,
      banner: false,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE, zoom: view().zoom },
      scene: [new BootScene(ready, failed), TownScene],
  });
  } catch (error) {
    // The game can fail the moment it asks for WebGL; the page then loads again to draw plainly.
    fallBack();
    throw error;
  }
}

const game = startGame();

const drawn = watchDrawing(game);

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
