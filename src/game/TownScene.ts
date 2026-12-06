// The walking town: one tile per step, people standing about, and meeting them.
import Phaser from 'phaser';
import { GLOW } from './drawing.ts';
import { current, update } from '../state/store.ts';
import { isLocked, lock, takeAction, takeDir, unlock } from './control.ts';
import { WORLD } from './content.ts';
import { CONTACT_ID } from '../content/types.ts';
import { festival } from './festival.ts';
import { inMarket, isLamp, spriteTint, tileTint, unlit } from './light.ts';
import { isFriend } from '../ui/story/extras.ts';
import type { Atlas } from '../ui/art.ts';
import { canEnter, DIRS, dirTo, SCREEN, step, type Dir, type Point } from './grid.ts';
import { solidGrid, spawnOf, type TiledMap } from './map.ts';
import { npcsOn, type Npc } from './npcs.ts';
import { bounds, doorAt, isMap, route, targetBeside, type Door, type MapId, type Target } from './places.ts';
import { playWipe } from './transition.ts';

const STEP_MS = 170;
const T = SCREEN.tile;
/** Column of the standing frame for each facing; the two step frames follow it. */
const FACING_COLUMN: Record<Dir, number> = { down: 0, left: 3, right: 6, up: 9 };
const OVERHEAD = 10_000;
const BEHIND = { rise: 6, shown: 18 };
/** The animal that comes along once all of them have been patted. */
const FRIEND = 'a-cat-stall';
/** The satay and drinks counters. */
const STEAMING = [{ x: 16, y: 20 }, { x: 22, y: 20 }, { x: 29, y: 25 }];

const LAMPLIGHT = 0xffb347;

interface Person { body: Phaser.GameObjects.Sprite; row: number }
/** Anyone who stands still and can be spoken to. */
type Standing = Target & Person;
interface Animal extends Target { body: Phaser.GameObjects.Sprite; row: number; home: Point; roam: number; kindOf: string; busy: boolean; hopped: number }

export interface Arrival { map: MapId; x: number; y: number; facing: Dir; lift: () => void }

const BACKDROP = '#1f1830';

export class TownScene extends Phaser.Scene {
  private map: MapId = 'slice';
  private solid: boolean[][] = [];
  private size = { w: 0, h: 0 };
  private doors: Door[] = [];
  /** People and things: they hold their tile. */
  private standing: Target[] = [];
  /** Everyday things already in the way, which can be wondered at. */
  private thoughts: Target[] = [];
  private night = false;
  /** The map's tile layers, and the single tiles hung above head height, kept so the light can change. */
  private layers: Phaser.Tilemaps.TilemapLayer[] = [];
  private overhead: Phaser.Tilemaps.TilemapLayer[] = [];
  private marker: Phaser.GameObjects.Container | null = null;
  private friend: Phaser.GameObjects.Sprite | null = null;
  private friendRow = 0;
  private people: Standing[] = [];
  private animals: Animal[] = [];
  private player!: Person;
  private pos: Point = { x: 0, y: 0 };
  private facing: Dir = 'down';
  private walking = false;
  private foot = 1;
  private path: Point[] = [];
  private wanted: Target | null = null;
  private arrival: Arrival | undefined;

  constructor() {
    super('Town');
  }

  init(data: Partial<Arrival>): void {
    this.arrival = data.map ? (data as Arrival) : undefined;
  }

  create(): void {
    const saved = current().pos;
    this.map = this.arrival?.map ?? (isMap(saved.map) ? saved.map : 'slice');
    this.people = [];
    this.animals = [];
    this.standing = [];
    this.path = [];
    this.wanted = null;
    this.walking = false;
    this.night = false;
    this.friend = null;
    this.marker = null;
    this.thoughts = (WORLD.thoughts ?? []).filter((s) => s.map === this.map).map((s): Target => ({ kind: 'thought', id: s.id, x: s.x, y: s.y }));

    const data = this.cache.tilemap.get(this.map).data as TiledMap;
    this.size = { w: data.width * T, h: data.height * T };
    this.solid = solidGrid(data);
    this.doors = WORLD.doors.filter((d) => d.map === this.map);
    this.drawMap();

    const atlas = this.cache.json.get('atlas') as Atlas;
    const stand = (at: Npc | (typeof WORLD.people)[number], kind: Target['kind'], id: string) => {
      const row = atlas.sprites[at.sprite]?.row ?? 0;
      const body = this.addPerson(at, row, at.facing);
      body.setTint(this.lit(at));
      this.people.push({ kind, id, x: at.x, y: at.y, row, body });
    };
    for (const npc of npcsOn(this.map)) stand(npc, 'meet', npc.voiceId);
    for (const p of WORLD.people.filter((p) => p.map === this.map)) {
      stand(p, 'person', p.id);
      if (p.behind) this.mind(this.people.at(-1)!.body);
    }
    if (this.map === 'slice' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const stall of STEAMING) this.steam(stall);
    }
    const things = WORLD.things.filter((t) => t.map === this.map).map((t): Target => ({ kind: 'thing', id: t.id, x: t.x, y: t.y }));
    this.standing = [...this.people, ...things];
    const contact = this.people.find((p) => p.id === CONTACT_ID);
    if (contact && !current().met) this.marker = this.mark(contact);
    for (const a of WORLD.animals.filter((a) => a.map === this.map)) this.addAnimal(a, atlas);
    // One asleep stays where it is, and is walked round like anything else.
    this.standing.push(...this.animals.filter((a) => a.roam === 0));

    const spawn = spawnOf(data);
    const usable = saved.map === this.map && canEnter(this.solid, this.standing, saved.x, saved.y);
    const start = this.arrival ?? (usable ? { x: saved.x, y: saved.y, facing: 'down' as Dir } : spawn);
    this.pos = { x: start.x, y: start.y };
    this.facing = start.facing;
    const row = atlas.sprites[`player${current().look}`]?.row ?? atlas.sprites.player0!.row;
    this.player = { row, body: this.addPerson(this.pos, row, this.facing) };
    this.remember();
    this.shade();

    const camera = this.cameras.main;
    camera.setBackgroundColor(BACKDROP);
    const fit = () => {
      const x = bounds(this.size.w, this.scale.width), y = bounds(this.size.h, this.scale.height);
      camera.setBounds(x.start, y.start, x.size, y.size);
    };
    fit();
    this.scale.on(Phaser.Scale.Events.RESIZE, fit);
    camera.startFollow(this.player.body, true, 1, 1, 0, 12);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.tap(pointer));

    const resume = () => unlock('meet');
    window.addEventListener('os:interview-closed', resume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('os:interview-closed', resume);
      this.scale.off(Phaser.Scale.Events.RESIZE, fit);
      unlock('meet');
    });
    // Only an arrival has a lock to give back; giving it back also drops any key pressed meanwhile.
    if (this.arrival) {
      unlock('door');
      this.arrival.lift();
    }
  }

  override update(time: number): void {
    if (this.marker && current().met) {
      this.marker.destroy();
      this.marker = null;
    }
    this.afterwards(time);
    this.stir(time);
    if (this.walking || isLocked()) return;
    if (takeAction()) {
      const near = targetBeside(this.targets(), this.pos, this.facing);
      if (near) void this.engage(near);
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
      const want = this.wanted;
      this.wanted = null;
      // An animal may have wandered off while the player was on the way.
      if (dirTo(this.pos, want)) void this.engage(want);
    }
  }

  /** What changes once the report is in: night falls, the market stays up late, and a patted-enough cat comes along. */
  private afterwards(time: number): void {
    if (!current().finished) return;
    if (!this.night) this.nightfall();
    if (!this.friend && isFriend(current().petted, WORLD.animals.map((a) => a.id))) {
      // The cat leaves its post by the stalls for good.
      const posted = this.animals.findIndex((a) => a.id === FRIEND);
      if (posted >= 0) this.animals.splice(posted, 1)[0]!.body.destroy();
      const atlas = this.cache.json.get('atlas') as Atlas;
      this.friendRow = atlas.animals.cat_orange?.row ?? 0;
      this.friend = this.add.sprite(this.pos.x * T + T / 2, (this.pos.y + 1) * T, 'animals', this.friendRow * 4)
        .setOrigin(0.5, 1).setDepth((this.pos.y + 1) * T - 2).setTint(this.lit(this.pos));
    }
    this.friend?.setFrame(this.friendRow * 4 + (this.walking ? 2 : 0) + (Math.floor(time / (this.walking ? 85 : 600)) % 2));
  }

  /** It walks where the player has just been. */
  private follow(to: Point, dir: Dir): void {
    if (!this.friend) return;
    if (dir === 'left' || dir === 'right') this.friend.setFlipX(dir === 'right');
    this.tweens.add({
      targets: this.friend, x: to.x * T + T / 2, y: (to.y + 1) * T, duration: STEP_MS,
      onUpdate: () => this.friend?.setDepth(this.friend.y - 2),
    });
  }

  private targets(): Target[] {
    return [...this.standing, ...this.animals.filter((a) => a.roam > 0 && !a.busy), ...this.thoughts];
  }

  /** An animal underfoot gets out of the way: to any free tile near, or past the player if cornered. */
  private shoo(from: Point, to: Point): void {
    for (const animal of this.animals) {
      if (animal.x !== to.x || animal.y !== to.y) continue;
      const free = DIRS.map((d) => ({ d, at: step(animal, d) })).find(({ at }) =>
        (at.x !== from.x || at.y !== from.y)
        && canEnter(this.solid, [...this.standing, ...this.animals, ...this.doors], at.x, at.y));
      this.tweens.killTweensOf(animal.body);
      if (free) this.move(animal, free.at, free.d, STEP_MS);
      else this.move(animal, from, dirTo(animal, from) ?? 'left', STEP_MS);
    }
  }

  private drawMap(): void {
    const map = this.make.tilemap({ key: this.map });
    const tiles = map.addTilesetImage('tiles', 'tiles')!;
    const ground = map.createLayer('ground', tiles)!.setDepth(-3);
    const objects = map.createLayer('objects', tiles)!.setDepth(-1);
    this.layers = [ground, objects];
    this.overhead = [];
    for (const layer of this.layers) {
      layer.forEachTile((tile) => { tile.tint = tileTint(this.map, tile.x, tile.y, false); });
    }
    // Anything drawn on a tile you can walk onto hangs above head height: bulbs, tree crowns.
    // Doors and mats are the exception: they lie where the feet go.
    objects.forEachTile((tile) => {
      if (tile.index < 0 || this.solid[tile.y]?.[tile.x] || doorAt(this.doors, tile)) return;
      const lifted = map.createBlankLayer(`over-${tile.x}-${tile.y}`, tiles, tile.pixelX, tile.pixelY, 1, 1)!;
      lifted.putTileAt(tile.index, 0, 0);
      lifted.setDepth(OVERHEAD);
      this.overhead.push(lifted);
      if (inMarket(this.map, tile.x, tile.y)) this.glow(tile.pixelX + T / 2, tile.pixelY + T);
      objects.removeTileAt(tile.x, tile.y);
    });
  }

  /** Night over the whole town: everything takes the dark, lamps and doorways shine, and the market stays up. */
  private nightfall(): void {
    this.night = true;
    const atlas = this.cache.json.get('atlas') as Atlas;
    const names = new Map(Object.entries(atlas.tiles).map(([name, index]) => [index + 1, name]));
    for (const layer of this.layers) {
      layer.forEachTile((tile) => {
        const name = names.get(tile.index);
        tile.tint = tileTint(this.map, tile.x, tile.y, true, name);
        if (layer !== this.layers[0] && isLamp(name) && !unlit(this.map, tile.x, tile.y)) this.shine(tile.pixelX + T / 2, tile.pixelY + T / 2);
      });
    }
    for (const lifted of this.overhead) {
      lifted.forEachTile((tile) => {
        // The market's bulbs hang above head height and stay lit.
        if (tile.index >= 0 && !inMarket(this.map, tile.x, tile.y)) tile.tint = tileTint(this.map, tile.x, tile.y, true, names.get(tile.index));
      });
    }
    if (this.map === 'slice') {
      for (const door of this.doors) if (!unlit(this.map, door.x, door.y)) this.shine(door.x * T + T / 2, door.y * T + T);
      festival(this, OVERHEAD);
    }
    for (const person of this.people) person.body.setTint(this.lit(person));
    for (const animal of this.animals) animal.body.setTint(this.lit(animal));
    this.shade();
  }

  /** A warm round of light from a lamp, a pane or an open door. */
  private shine(x: number, y: number): void {
    for (const [size, strength] of [[46, 0.1], [28, 0.12], [14, 0.14]] as const) {
      this.add.ellipse(x, y, size, size * 0.8, LAMPLIGHT, strength).setBlendMode(GLOW).setDepth(OVERHEAD + 1);
    }
  }

  /** A pool of lamplight on the ground under a string of bulbs. */
  private glow(x: number, y: number): void {
    for (const [w, h] of [[26, 20], [16, 12]] as const) {
      this.add.ellipse(x, y, w, h, LAMPLIGHT, 0.09).setBlendMode(GLOW).setDepth(-2);
    }
  }

  private addPerson(at: Point, row: number, facing: Dir): Phaser.GameObjects.Sprite {
    return this.add.sprite(at.x * T + T / 2, (at.y + 1) * T, 'people', row * 12 + FACING_COLUMN[facing])
      .setOrigin(0.5, 1)
      .setDepth((at.y + 1) * T);
  }

  /** A bobbing mark over the one to go to first. */
  private mark(at: Point): Phaser.GameObjects.Container {
    const x = at.x * T + T / 2, y = at.y * T - 12;
    const sign = this.add.container(x, y, [
      this.add.rectangle(0, 0, 9, 12, 0xf5ac1f).setStrokeStyle(1, 0x1f1830),
      this.add.rectangle(0, -2, 2, 5, 0x1f1830),
      this.add.rectangle(0, 3, 2, 2, 0x1f1830),
    ]).setDepth(OVERHEAD + 3);
    this.tweens.add({ targets: sign, y: y - 3, duration: 450, yoyo: true, repeat: -1 });
    return sign;
  }

  /** A stall holder stands behind the counter: raised, cut off at the waist, and shifting their weight. */
  private mind(body: Phaser.GameObjects.Sprite): void {
    body.y -= BEHIND.rise;
    body.setCrop(0, 0, body.width, BEHIND.shown);
    this.tweens.add({ targets: body, y: body.y - 1, duration: 700, delay: Math.random() * 900, yoyo: true, repeat: -1, ease: 'Stepped' });
  }

  /** Puffs rising off a counter. */
  private steam(at: Point): void {
    for (let i = 0; i < 3; i++) {
      const puff = this.add.rectangle(at.x * T + 3 + i * 5, at.y * T + 5, 3, 3, 0xffffff, 0.55).setDepth(OVERHEAD);
      this.tweens.add({ targets: puff, y: puff.y - 14, x: puff.x + 3, alpha: 0, duration: 1600, delay: i * 530, repeat: -1 });
    }
  }

  private addAnimal(a: (typeof WORLD.animals)[number], atlas: Atlas): void {
    const row = atlas.animals[a.sprite]?.row ?? 0;
    const body = this.add.sprite(a.x * T + T / 2, (a.y + 1) * T, 'animals', row * 4)
      .setOrigin(0.5, 1)
      .setDepth((a.y + 1) * T - 1)
      .setTint(this.lit(a));
    this.animals.push({
      kind: 'animal', id: a.id, x: a.x, y: a.y, home: { x: a.x, y: a.y }, roam: a.roam, kindOf: a.sprite,
      row, body, busy: false, hopped: 0,
    });
  }

  /** The animals breathe, wander a little round their own spot, and mind their own business. */
  private stir(time: number): void {
    for (const [i, animal] of this.animals.entries()) {
      if (animal.busy) continue;
      animal.body.setFrame(animal.row * 4 + (Math.floor((time + i * 370) / 600) % 2));
      if (animal.roam === 0 || isLocked()) continue;
      const near = Math.abs(animal.x - this.pos.x) + Math.abs(animal.y - this.pos.y) <= 1;
      // A bird starts away from someone arriving beside it, but only now and then, so it can be caught up with.
      const startled = animal.kindOf === 'mynah' && near && time - animal.hopped > 8000;
      if (!startled && (near || Math.random() > 0.006)) continue;
      const free = DIRS.map((d) => ({ d, at: step(animal, d) })).filter(({ at }) =>
        Math.abs(at.x - animal.home.x) <= animal.roam && Math.abs(at.y - animal.home.y) <= animal.roam
        && canEnter(this.solid, [...this.standing, ...this.animals, ...this.doors, this.pos], at.x, at.y));
      const pick = free[Math.floor(Math.random() * free.length)];
      if (startled) animal.hopped = time;
      if (pick) this.move(animal, pick.at, pick.d, startled ? 220 : 520);
    }
  }

  private move(animal: Animal, to: Point, dir: Dir, duration: number): void {
    animal.busy = true;
    animal.x = to.x;
    animal.y = to.y;
    if (dir === 'left' || dir === 'right') animal.body.setFlipX(dir === 'right');
    animal.body.setFrame(animal.row * 4 + 2).setTint(this.lit(to));
    this.time.delayedCall(duration / 2, () => animal.body.setFrame(animal.row * 4 + 3));
    this.tweens.add({
      targets: animal.body,
      x: to.x * T + T / 2,
      y: (to.y + 1) * T,
      duration,
      onComplete: () => {
        animal.body.setDepth(animal.body.y - 1);
        animal.busy = false;
      },
    });
  }

  private pose(person: Person, facing: Dir, frame = 0): void {
    person.body.setFrame(person.row * 12 + FACING_COLUMN[facing] + frame);
  }

  private walk(dir: Dir): void {
    this.facing = dir;
    this.pose(this.player, dir);
    const next = step(this.pos, dir);
    if (!canEnter(this.solid, this.standing, next.x, next.y)) {
      this.path = [];
      return;
    }
    this.walking = true;
    this.follow(this.pos, dir);
    this.shoo(this.pos, next);
    this.pos = next;
    // A doorway is only passed through: a page closed in the doorway comes back on the street outside.
    if (!doorAt(this.doors, next)) this.remember();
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
      onComplete: () => {
        this.walking = false;
        const door = doorAt(this.doors, this.pos);
        if (door) void this.enter(door);
      },
    });
  }

  /** Through a doorway: the screen is woven over, and unpicked on the other side. */
  private async enter(door: Door): Promise<void> {
    lock('door');
    this.path = [];
    this.wanted = null;
    const lift = await playWipe(this.game.canvas.parentElement!);
    const { map, x, y, facing } = door.to;
    this.scene.restart({ map: map as MapId, x, y, facing, lift } satisfies Arrival);
  }

  /** The player takes the light of the place they stand in; faces stay a shade brighter than the ground. */
  private shade(): void {
    this.player.body.setTint(this.lit(this.pos));
    this.friend?.setTint(this.lit(this.pos));
  }

  private lit(at: Point): number {
    return spriteTint(this.map, at.x, at.y, this.night);
  }

  private remember(): void {
    update({ pos: { map: this.map, x: this.pos.x, y: this.pos.y } });
  }

  private tap(pointer: Phaser.Input.Pointer): void {
    if (isLocked()) return;
    const at = { x: Math.floor(pointer.worldX / T), y: Math.floor(pointer.worldY / T) };
    const targets = this.targets();
    const on = (p: Point) => targets.find((t) => t.x === p.x && t.y === p.y);
    // A person is taller than their tile, so a tap on their head means them too.
    const below = on({ x: at.x, y: at.y + 1 });
    const target = on(at) ?? (below && (below.kind === 'meet' || below.kind === 'person') ? below : undefined);
    this.wanted = null;
    if (!target) {
      this.path = route(this.solid, this.standing, this.doors, this.pos, at) ?? [];
      return;
    }
    if (dirTo(this.pos, target) && !this.walking) {
      void this.engage(target);
      return;
    }
    const ways = DIRS.map((d) => route(this.solid, this.standing, this.doors, this.pos, step(target, d)))
      .filter((p) => p !== null)
      .sort((a, b) => a.length - b.length);
    if (!ways[0]) return;
    this.path = ways[0];
    this.wanted = target;
  }

  /** Turns to whoever or whatever it is, and hands over to the web layer. */
  private async engage(target: Target): Promise<void> {
    lock('meet');
    this.path = [];
    this.facing = dirTo(this.pos, target) ?? this.facing;
    this.pose(this.player, this.facing);
    const person = this.people.find((p) => p.id === target.id);
    if (person) this.pose(person, dirTo(person, this.pos)!);
    if (target.kind !== 'meet') {
      window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: target.kind, id: target.id } }));
      return;
    }
    const lift = await playWipe(this.game.canvas.parentElement!);
    window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: target.id } }));
    lift(); // the overlay is up: the town shows again around it
  }
}
