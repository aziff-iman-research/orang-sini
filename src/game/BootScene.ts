// Loads everything the town needs, once, before anything is shown.
import Phaser from 'phaser';
import { PICTURES } from '../ui/art.ts';
import { MAPS } from './places.ts';

export class BootScene extends Phaser.Scene {
  constructor(private readonly ready: (scene: Phaser.Scene) => void) {
    super('Boot');
  }

  preload(): void {
    this.load.json('atlas', 'assets/atlas.json');
    this.load.image('tiles', 'assets/tiles.png');
    this.load.image('ui', 'assets/ui.png');
    for (const picture of PICTURES) this.load.image(picture, `assets/${picture}.png`);
    this.load.image('portraits', 'assets/portraits.png');
    this.load.spritesheet('people', 'assets/sprites.png', { frameWidth: 16, frameHeight: 24 });
    this.load.spritesheet('animals', 'assets/animals.png', { frameWidth: 16, frameHeight: 16 });
    for (const map of MAPS) this.load.tilemapTiledJSON(map, `maps/${map}.json`);
  }

  create(): void {
    this.ready(this);
  }
}
