// Loads everything the town needs, once, before anything is shown.
import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor(private readonly ready: (scene: Phaser.Scene) => void) {
    super('Boot');
  }

  preload(): void {
    this.load.json('atlas', 'assets/atlas.json');
    this.load.image('tiles', 'assets/tiles.png');
    this.load.image('ui', 'assets/ui.png');
    this.load.image('portraits', 'assets/portraits.png');
    this.load.spritesheet('people', 'assets/sprites.png', { frameWidth: 16, frameHeight: 24 });
    this.load.tilemapTiledJSON('slice', 'maps/slice.json');
  }

  create(): void {
    this.ready(this);
  }
}
