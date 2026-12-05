// The walking town: one tile per step, people standing about, and meeting them.
import Phaser from 'phaser';
import { current, update } from '../state/store.ts';
import { isLocked, lock, takeAction, takeDir, unlock } from './control.ts';
import { canEnter, DIRS, dirTo, facingTile, findPath, SCREEN, step, type Dir, type Point } from './grid.ts';
import { solidGrid, spawnOf, type TiledMap } from './map.ts';
import { npcsOn, type Npc } from './npcs.ts';
import { playWipe } from './transition.ts';

const MAP = 'slice';
const STEP_MS = 170;
const T = SCREEN.tile;
/** Column of the standing frame for each facing; the two step frames follow it. */
const FACING_COLUMN: Record<Dir, number> = { down: 0, left: 3, right: 6, up: 9 };
const OVERHEAD = 10_000;
/** The night market sits in its own evening: a violet dusk over the car park, warm light under the bulbs. */
const MARKET = { x0: 14, y0: 19, x1: 39, y1: 28 };
const DUSK = 0xb4a4de, DUSK_EDGE = 0xd8cfee, LAMPLIGHT = 0xffb347;

function duskAt(x: number, y: number): number | null {
  if (x < MARKET.x0 || x > MARKET.x1 || y < MARKET.y0 || y > MARKET.y1) return null;
  return x === MARKET.x0 || y === MARKET.y0 ? DUSK_EDGE : DUSK;
}

interface Person { body: Phaser.GameObjects.Sprite; row: number }
type Standing = Npc & Person;

export class TownScene extends Phaser.Scene {
  private solid: boolean[][] = [];
  private npcs: Standing[] = [];
  private player!: Person;
  private pos: Point = { x: 0, y: 0 };
  private facing: Dir = 'down';
  private walking = false;
  private foot = 1;
  private path: Point[] = [];
  private wanted: Standing | null = null;

  constructor() {
    super('Town');
  }

  create(): void {
    this.npcs = [];
    this.path = [];
    this.wanted = null;
    this.walking = false;

    const data = this.cache.tilemap.get(MAP).data as TiledMap;
    this.solid = solidGrid(data);
    this.drawMap();

    const atlas = this.cache.json.get('atlas') as { sprites: Record<string, { row: number }> };
    for (const npc of npcsOn(MAP)) {
      const row = atlas.sprites[npc.sprite]?.row ?? 0;
      this.npcs.push({ ...npc, row, body: this.addPerson(npc, row, npc.facing) });
    }

    const saved = current().pos;
    const spawn = spawnOf(data);
    const usable = saved.map === MAP && canEnter(this.solid, this.npcs, saved.x, saved.y);
    this.pos = usable ? { x: saved.x, y: saved.y } : { x: spawn.x, y: spawn.y };
    this.facing = usable ? 'down' : spawn.facing;
    const row = atlas.sprites[`player${current().look}`]?.row ?? atlas.sprites.player0!.row;
    this.player = { row, body: this.addPerson(this.pos, row, this.facing) };
    this.remember();
    this.shade();

    const camera = this.cameras.main;
    camera.setBounds(0, 0, data.width * T, data.height * T);
    camera.startFollow(this.player.body, true, 1, 1, 0, 12);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.tap(pointer));

    const resume = () => unlock('meet');
    window.addEventListener('os:interview-closed', resume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('os:interview-closed', resume);
      unlock('meet');
    });
  }

  override update(): void {
    if (this.walking || isLocked()) return;
    if (takeAction()) {
      const ahead = facingTile(this.pos, this.facing);
      const npc = this.npcAt(ahead) ?? this.npcBeside();
      if (npc) void this.meet(npc);
      return;
    }
    const dir = takeDir();
    if (dir) {
      this.path = [];
      this.wanted = null;
      this.walk(dir);
      return;
    }
    const next = this.path.shift();
    if (next) {
      const toward = dirTo(this.pos, next);
      if (toward) this.walk(toward);
    } else if (this.wanted) {
      const npc = this.wanted;
      this.wanted = null;
      if (dirTo(this.pos, npc)) void this.meet(npc);
    }
  }

  private drawMap(): void {
    const map = this.make.tilemap({ key: MAP });
    const tiles = map.addTilesetImage('tiles', 'tiles')!;
    const ground = map.createLayer('ground', tiles)!.setDepth(-3);
    const objects = map.createLayer('objects', tiles)!.setDepth(-1);
    for (const layer of [ground, objects]) {
      layer.forEachTile((tile) => { tile.tint = duskAt(tile.x, tile.y) ?? 0xffffff; });
    }
    // Anything drawn on a tile you can walk onto hangs above head height: bulbs, tree crowns.
    objects.forEachTile((tile) => {
      if (tile.index < 0 || this.solid[tile.y]?.[tile.x]) return;
      const lifted = map.createBlankLayer(`over-${tile.x}-${tile.y}`, tiles, tile.pixelX, tile.pixelY, 1, 1)!;
      lifted.putTileAt(tile.index, 0, 0);
      lifted.setDepth(OVERHEAD);
      if (duskAt(tile.x, tile.y) !== null) this.glow(tile.pixelX + T / 2, tile.pixelY + T);
      objects.removeTileAt(tile.x, tile.y);
    });
  }

  /** A pool of lamplight on the ground under a string of bulbs. */
  private glow(x: number, y: number): void {
    for (const [w, h] of [[26, 20], [16, 12]] as const) {
      this.add.ellipse(x, y, w, h, LAMPLIGHT, 0.09).setBlendMode(Phaser.BlendModes.ADD).setDepth(-2);
    }
  }

  private addPerson(at: Point, row: number, facing: Dir): Phaser.GameObjects.Sprite {
    return this.add.sprite(at.x * T + T / 2, (at.y + 1) * T, 'people', row * 12 + FACING_COLUMN[facing])
      .setOrigin(0.5, 1)
      .setDepth((at.y + 1) * T);
  }

  private pose(person: Person, facing: Dir, frame = 0): void {
    person.body.setFrame(person.row * 12 + FACING_COLUMN[facing] + frame);
  }

  private walk(dir: Dir): void {
    this.facing = dir;
    this.pose(this.player, dir);
    const next = step(this.pos, dir);
    if (!canEnter(this.solid, this.npcs, next.x, next.y)) {
      this.path = [];
      return;
    }
    this.walking = true;
    this.pos = next;
    this.remember();
    this.shade();
    this.foot = this.foot === 1 ? 2 : 1;
    this.pose(this.player, dir, this.foot);
    this.time.delayedCall(STEP_MS / 2, () => this.pose(this.player, this.facing));
    this.tweens.add({
      targets: this.player.body,
      x: next.x * T + T / 2,
      y: (next.y + 1) * T,
      duration: STEP_MS,
      onUpdate: () => this.player.body.setDepth(this.player.body.y),
      onComplete: () => { this.walking = false; },
    });
  }

  /** The player takes the light of the place they stand in; faces stay a shade brighter than the ground. */
  private shade(): void {
    this.player.body.setTint(duskAt(this.pos.x, this.pos.y) === null ? 0xffffff : DUSK_EDGE);
  }

  private remember(): void {
    update({ pos: { map: MAP, x: this.pos.x, y: this.pos.y } });
  }

  private npcAt(p: Point): Standing | undefined {
    return this.npcs.find((n) => n.x === p.x && n.y === p.y);
  }

  /** Someone on any side: the action button should not demand that the player turn first. */
  private npcBeside(): Standing | undefined {
    return DIRS.map((d) => this.npcAt(step(this.pos, d))).find((n) => n !== undefined);
  }

  private tap(pointer: Phaser.Input.Pointer): void {
    if (isLocked()) return;
    const at = { x: Math.floor(pointer.worldX / T), y: Math.floor(pointer.worldY / T) };
    // A person is taller than their tile, so a tap on their head means them too.
    const npc = this.npcAt(at) ?? this.npcAt({ x: at.x, y: at.y + 1 });
    this.wanted = null;
    if (!npc) {
      this.path = findPath(this.solid, this.npcs, this.pos, at) ?? [];
      return;
    }
    if (dirTo(this.pos, npc) && !this.walking) {
      void this.meet(npc);
      return;
    }
    const ways = DIRS.map((d) => findPath(this.solid, this.npcs, this.pos, step(npc, d)))
      .filter((p) => p !== null)
      .sort((a, b) => a.length - b.length);
    if (!ways[0]) return;
    this.path = ways[0];
    this.wanted = npc;
  }

  private async meet(npc: Standing): Promise<void> {
    lock('meet');
    this.path = [];
    this.facing = dirTo(this.pos, npc)!;
    this.pose(this.player, this.facing);
    this.pose(npc, dirTo(npc, this.pos)!);
    const lift = await playWipe(this.game.canvas.parentElement!);
    window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: npc.voiceId } }));
    lift(); // the overlay is up: the town shows again around it
  }
}
