// The built slice, played in a real browser.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIRS, step, type Point } from '../src/game/grid.ts';
import { solidGrid, type TiledMap } from '../src/game/map.ts';
import { MAPS, route, type MapId } from '../src/game/places.ts';
import type { InterviewScript, Story, World } from '../src/content/types.ts';
import { expect, test, type Page } from './fixtures.ts';

const json = <T>(path: string): T => JSON.parse(readFileSync(join(import.meta.dirname, '..', path), 'utf8')) as T;
const world = json<World>('content/world.json');
const grids = Object.fromEntries(MAPS.map((m) => [m, solidGrid(json<TiledMap>(`public/maps/${m}.json`))])) as Record<MapId, boolean[][]>;
const npcs = json<{ npcs: (Point & { voiceId: string; map: string })[] }>('content/town.json').npcs;
const story = json<Story>('content/story.json');
const scriptOf = (id: string) => json<InterviewScript>(`content/interviews/${id}.json`);
const bible = json<{ id: string; quote: string }[]>('content/bible/bible.json');
const quoteOf = (id: string) => bible.find((e) => e.id === id)!.quote;
/** Who and what holds a tile on a map. Animals do not. */
const holding = (map: string): Point[] => [
  ...npcs.filter((n) => n.map === map), ...world.people.filter((p) => p.map === map), ...world.things.filter((t) => t.map === map),
  ...world.animals.filter((a) => a.map === map && a.roam === 0),
];
const wayTo = (map: MapId, from: Point, to: Point) =>
  route(grids[map], holding(map), world.doors.filter((d) => d.map === map), from, to);

const HUI_MIN = 'ch-wrong-logo', HAFIZ = 'ok-ptptn-debt', KAVITHA = 'in-matriculation-quota';
const ASSOCIATION = 'ch-association-not-die', MARKET = 'ok-okay-on-the-surface', STATION = 'in-happy-and-sad';

const readSave = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('orang-sini-save') ?? 'null'));

/** The opening cannot be skipped: it is read through, answering the lead as it goes. */
async function readOpening(page: Page) {
  const screen = page.locator('.briefing');
  await expect(screen.first()).toBeVisible();
  for (let i = 0; i < 20 && (await screen.count()); i++) {
    await screen.locator('footer button.reply, footer button.next, footer button.begin').first().click();
  }
  await expect(screen).toHaveCount(0);
}

/** Off the bus, the contact speaks first. */
const greeted = async (page: Page) => {
  await page.click('.contact button.close');
  await expect(page.locator('.dialog')).toHaveCount(0);
};

/** The game asks for a name before it starts. */
const enterName = async (page: Page) => {
  await page.fill('input[name="fieldworker"]', 'Aina');
  await page.click('button.start');
};

async function start(page: Page, lang: 'en' | 'ms' = 'en') {
  await page.goto('./');
  await page.click(`button[data-lang="${lang}"]`);
  await enterName(page);
  await readOpening(page);
  await greeted(page);
  await expect(page.locator('.notebook-button')).toBeVisible();
  await expect.poll(async () => (await readSave(page))?.pos.map).toBe('slice');
}

const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' } as const;

/**
 * Walks with the arrow keys, planning again from wherever each press leaves the player: on a busy
 * machine a key-up can arrive late enough for the held key to carry them a second tile.
 */
async function walkTo(page: Page, to: Point) {
  const here = async (): Promise<Point> => { const { x, y } = (await readSave(page)).pos; return { x, y }; };
  for (let presses = 0; presses < 200; presses++) {
    const at = await here();
    if (at.x === to.x && at.y === to.y) return;
    const next = wayTo((await readSave(page)).pos.map, at, to)?.[0];
    expect(next, `a way from ${at.x},${at.y} to ${to.x},${to.y}`).toBeDefined();
    await page.keyboard.press(KEY[`${next!.x - at.x},${next!.y - at.y}` as keyof typeof KEY]);
    await expect.poll(async () => { const p = await here(); return p.x !== at.x || p.y !== at.y; }, { intervals: [20] })
      .toBe(true);
    await page.waitForTimeout(200); // let the step finish before reading where it ended
  }
  throw new Error(`did not reach ${to.x},${to.y}`);
}

async function meet(page: Page, voiceId: string, from: 'below' | 'right') {
  const npc = npcs.find((n) => n.voiceId === voiceId)!;
  await walkTo(page, from === 'below' ? { x: npc.x, y: npc.y + 1 } : { x: npc.x + 1, y: npc.y });
  await page.keyboard.press('Space');
}

/** Gets a coached first interview as far as the five moves. */
async function settle(page: Page) {
  await expect(page.locator('.interview')).toBeVisible();
  if (await page.locator('.interview button.consent').count()) await page.click('.interview button.consent');
  while (await page.locator('.interview button.tip').count()) await page.click('.interview button.tip');
}
/** Taps hard on the heels of a move are ignored, so the playthrough waits as a person would. */
const settled = (page: Page) => expect(page.locator('.interview .menu[data-settling]')).toHaveCount(0);
const move = async (page: Page, name: string) => { await settled(page); await page.click(`.interview button[data-move="${name}"]`); };
/** After a move the talk shows the newest exchange from its start, or has no further to scroll. */
const newestFromTop = (page: Page) => expect.poll(() => page.locator('.interview .chat').evaluate((chat) => {
  const said = [...chat.querySelectorAll('.turn.you')].at(-1)!;
  const gap = said.getBoundingClientRect().top - chat.getBoundingClientRect().top;
  const atEnd = chat.scrollTop + chat.clientHeight >= chat.scrollHeight - 2;
  return atEnd || (gap >= 0 && gap < 24);
}), { message: 'the newest exchange is brought up' }).toBe(true);
async function bring(page: Page, voiceId: string) {
  await move(page, 'voice');
  await page.click(`button[data-voice="${voiceId}"]`);
}
const finish = (page: Page) => page.click('.interview button.finish');
const closeSheet = async (page: Page) => {
  const sheet = (await page.locator('.dialog').first().elementHandle())!;
  await page.click('.dialog button.close');
  // Another may follow at once: the team lead writing after a card is put away.
  await expect.poll(() => sheet.evaluate((el) => el.isConnected)).toBe(false);
  await expect(page.locator('.wipe')).toHaveCount(0);
};
const count = (page: Page) => page.locator('.notebook-button .count');

async function fits(page: Page) {
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: innerWidth }));
  expect(scroll, 'no horizontal scroll').toBeLessThanOrEqual(inner);
}

/** CSS pixels per game pixel, across the town window. */
const scaleOf = (page: Page) => page.locator('#stage canvas')
  .evaluate((c) => c.getBoundingClientRect().width / (c as HTMLCanvasElement).width);

async function wholeScale(page: Page) {
  await expect.poll(async () => {
    const scale = await scaleOf(page);
    return Number.isInteger(scale) && scale >= 2;
  }, { message: 'canvas is shown at a whole-number scale of at least 2' }).toBe(true);
}

async function allMovesInView(page: Page) {
  const buttons = page.locator('.interview button[data-move]');
  await expect(buttons).toHaveCount(5);
  for (const b of await buttons.all()) await expect(b).toBeInViewport({ ratio: 1 });
}

const SIZES = [
  { width: 320, height: 568, touch: true },
  { width: 390, height: 844, touch: true },
  { width: 1280, height: 800, touch: false },
];

for (const { width, height, touch } of SIZES) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: touch });

    test('title, town and interview fit the screen', async ({ page }) => {
      await page.goto('./');
      await expect(page.locator('.title')).toBeVisible();
      await fits(page);
      await expect(page.locator('button.start')).toBeInViewport();
      await start(page, 'ms');
      await fits(page);
      await wholeScale(page);
      for (const b of await page.locator('#hud button:visible').all()) await expect(b).toBeInViewport({ ratio: 1 });
      await meet(page, HUI_MIN, 'right');
      await expect(page.locator('.interview')).toBeVisible();
      await expect(page.locator('.wipe'), 'the town is uncovered once the interview is open').toHaveCount(0);
      await expect(page.locator('button.consent')).toBeInViewport({ ratio: 1 });
      await settle(page);
      await fits(page);
      await allMovesInView(page);
      await expect(page.locator('.field .cue'), 'what to notice stays on screen').toBeInViewport({ ratio: 1 });
      await expect.poll(() => page.locator('.interview .chat').evaluate((chat) => {
        const last = chat.lastElementChild!.getBoundingClientRect(), box = chat.getBoundingClientRect();
        return last.top >= box.top - 1 && (last.bottom <= box.bottom + 1 || last.top <= box.top + 24);
      }), { message: 'the line being answered is in view once the notes are read' }).toBe(true);
    });
  });
}

test.describe('a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('turned on its side keeps a whole-number window, no sideways scroll and all five moves', async ({ page }) => {
    await start(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await fits(page);
    await wholeScale(page);
    await meet(page, HUI_MIN, 'right');
    await settle(page);
    await allMovesInView(page);
    await fits(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await wholeScale(page);
    await allMovesInView(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await wholeScale(page);
    await fits(page);
    await allMovesInView(page);
  });

  test('can be played with the pad and the talk button', async ({ page }) => {
    await start(page);
    for (const x of [10, 9]) {
      await page.tap('button[data-dir="left"]');
      await expect.poll(async () => (await readSave(page)).pos.x).toBe(x);
    }
    await page.tap('button.act');
    await expect(page.locator('.interview')).toBeVisible();
  });

  test('tapping a person walks up to them and starts talking', async ({ page }) => {
    await start(page);
    // Hui Min stands three tiles left of the start; the camera is centred on the player.
    const scale = await scaleOf(page);
    const box = (await page.locator('#stage canvas').boundingBox())!;
    await page.locator('#stage canvas').tap({ position: { x: box.width / 2 - 48 * scale, y: box.height / 2 + 2 * scale } });
    await expect(page.locator('.interview .who-name')).toHaveText('Hui Min');
  });
});

/** The team lead's message for that many voices, if there is one, read with the space bar. */
async function readMessage(page: Page, held: number) {
  if (!story.messages.some((m) => m.after === held)) return;
  await expect(page.locator('.message')).toBeVisible();
  await page.locator('.message').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.dialog')).toHaveCount(0);
}

/** Walks to someone and answers every beat with what fits, through to their card. */
async function interview(page: Page, voiceId: string) {
  await visit(page, npcs.find((n) => n.voiceId === voiceId)!);
  await expect(page.locator('.interview')).toBeVisible();
  const script = scriptOf(voiceId);
  for (let turn = 0; turn < script.patience; turn++) {
    if (await page.locator('.interview button.finish').count()) break;
    const beat = script.beats[Number(await page.locator('.interview').getAttribute('data-beat'))]!;
    if (beat.fits === 'voice') await bring(page, beat.opensWith[0]!);
    else await move(page, beat.fits);
  }
  await finish(page);
  await expect(page.locator('.card-sheet blockquote')).toHaveText(quoteOf(voiceId));
  await closeSheet(page);
}

for (const lang of ['en', 'ms'] as const) {
  test(`playthrough in ${lang}: six voices and the field report`, async ({ page, context }) => {
    // every new screen is waited on while it settles, and a shared runner is slower still
    test.setTimeout(420_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, lang);
    const requests: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('data:')) requests.push(r.url()); });
    await expect(page.locator('html')).toHaveAttribute('lang', lang);

    // the tutorial, at the bus station
    await meet(page, HUI_MIN, 'right');
    await expect(page.locator('.chat .turn.you')).toHaveCount(0);
    await settle(page);
    await expect(page.locator('.chat .turn.you')).toHaveCount(1);
    for (const m of ['listen', 'reassure', 'probe']) {
      await move(page, m);
      await newestFromTop(page);
    }
    await expect(page.locator('.chat .turn.you')).toHaveCount(4);
    await finish(page);
    await expect(page.locator('.card-sheet blockquote')).toHaveText(quoteOf(HUI_MIN));
    await closeSheet(page);
    await expect(count(page)).toHaveText('1');
    await readMessage(page, 1);

    // outside admissions, without the voice that opens her: every other way ends politely
    await meet(page, KAVITHA, 'below');
    await move(page, 'listen');
    await bring(page, HUI_MIN);
    for (const m of ['listen', 'probe', 'share', 'reassure', 'listen', 'share']) {
      if (await page.locator('.interview button.finish').count()) break;
      await move(page, m);
    }
    await finish(page);
    await expect(page.locator('.interview')).toHaveCount(0);
    await expect(page.locator('.card-sheet')).toHaveCount(0);
    await expect(count(page)).toHaveText('1');
    // and she will not start again until something new has been heard
    await page.keyboard.press('Space');
    await expect(page.locator('.notice')).toBeVisible();
    await expect(page.locator('.interview')).toHaveCount(0);
    await closeSheet(page);

    // the hostel noticeboard
    await meet(page, HAFIZ, 'below');
    for (const m of ['listen', 'share', 'probe']) await move(page, m);
    await finish(page);
    await expect(page.locator('.card-sheet blockquote')).toHaveText(quoteOf(HAFIZ));
    await expect(page.locator('.card-sheet blockquote')).toHaveAttribute('lang', 'ms');
    await expect(page.locator('.card-sheet .gloss')).toHaveCount(lang === 'en' ? 1 : 0);
    await closeSheet(page);
    await expect(count(page)).toHaveText('2');
    await readMessage(page, 2);

    // back to admissions, bringing his words
    await meet(page, KAVITHA, 'below');
    await move(page, 'listen');
    await bring(page, HAFIZ);
    await move(page, 'probe');
    await finish(page);
    await expect(page.locator('.card-sheet .pair > .card')).toHaveCount(2);
    await expect(page.locator(`.card-sheet [data-voice-id="${KAVITHA}"] blockquote`)).toHaveText(quoteOf(KAVITHA));
    await closeSheet(page);
    await expect(count(page)).toHaveText('3');
    await readMessage(page, 3);

    // the three met on the second day
    await goThrough(page, 'slice', 'kopitiam');
    await interview(page, ASSOCIATION);
    await readMessage(page, 4);
    await goThrough(page, 'kopitiam', 'slice');
    await interview(page, MARKET);
    await readMessage(page, 5);
    await interview(page, STATION);
    await readMessage(page, 6);
    await expect(count(page)).toHaveText('6');

    // the evening's work and the report
    await visit(page, world.people.find((p) => p.id === 'p-contact')!);
    await page.click('.contact .write-now');
    await page.click('.writeup button.next');
    for (let i = 0; i < 6; i++) {
      await fits(page);
      await page.locator('.writeup .theme').nth(i % 3).click();
      await expect(page.locator('.writeup .filed')).toBeVisible();
      await page.click('.writeup button.next');
    }
    await expect(page.locator('.field-report [data-voice-id]')).toHaveCount(6);
    await fits(page);
    for (const b of await page.locator('.field-report footer button').all()) await expect(b).toBeInViewport({ ratio: 1 });
    await page.click('.field-report button.finish-story');
    await expect(page.locator('.the-end .shelf li')).toHaveCount(3);
    await expect(page.locator('.the-end .still li')).toHaveCount(2);
    await fits(page);
    for (const b of await page.locator('.the-end footer button').all()) await expect(b).toBeInViewport({ ratio: 1 });
    await page.click('.the-end button.keep');
    // the new friend, if the patting is done, then life after the report
    await expect(page.locator('button.end-game')).toBeVisible();
    await visit(page, world.thoughts!.find((s) => s.id === 'o-bus-sign')!);
    await expect(page.locator('.chatter.thought')).toBeVisible();
    await closeSheet(page);
    await goThrough(page, 'slice', 'hostel');
    await visit(page, world.thoughts!.find((s) => s.id === 'o-stairs')!);
    await expect(page.locator('.rooftop .picture')).toBeVisible();
    await fits(page);
    await page.click('.rooftop button.down');
    await goThrough(page, 'hostel', 'slice');
    await page.click('button.end-game');
    await page.click('.the-end button.keep');
    const satay = world.people.find((p) => p.id === 'v-stall-1')!;
    // a holder stands behind the counter and is spoken to from the front
    await walkTo(page, { x: satay.x, y: satay.y + 1 });
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Space');
    await page.click('.errand button.accept');
    await expect(page.locator('.errand')).toHaveCount(0);
    for (const id of ['v-stall-4', 'v-stall-5', 'p-dancer']) {
      const taker = world.people.find((p) => p.id === id)!;
      if (taker.behind) {
        await walkTo(page, { x: taker.x, y: taker.y + 1 });
        await page.keyboard.press('ArrowUp');
        await page.keyboard.press('Space');
      } else await visit(page, taker);
      await expect(page.locator('.errand')).toBeVisible();
      await closeSheet(page);
    }
    expect((await readSave(page)).errand).toHaveLength(3);

    await page.click('.notebook-button');
    await expect(page.locator('.notebook .pair')).toHaveCount(1);
    await expect(page.locator('.notebook .card')).toHaveCount(6);
    await expect(page.locator('.notebook .other-side')).toHaveCount(0);
    await fits(page);
    await closeSheet(page);

    const before = await readSave(page);
    expect(before.held).toEqual([HUI_MIN, HAFIZ, KAVITHA, ASSOCIATION, MARKET, STATION]);
    expect(before.finished).toBe(true);
    expect(requests, 'nothing is requested once the game has loaded').toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['orang-sini-save']);

    await page.reload();
    await page.click('button.continue');
    await expect(count(page)).toHaveText('6');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    expect((await readSave(page)).pos).toEqual(before.pos);
  });
}

test.describe('arrival', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test('the opening fits a small phone, arrives in town, and the briefing can be read again', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.title')).toBeVisible();
    const requests: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('data:')) requests.push(r.url()); });
    await page.click('button[data-lang="ms"]');
    await page.click('button.start');
    await expect(page.locator('.name-needed')).toBeVisible();
    await fits(page);
    await enterName(page);
    const screen = page.locator('.briefing');
    for (let i = 0; i < 20 && (await screen.count()); i++) {
      await fits(page);
      for (const b of await screen.locator('footer button').all()) await expect(b).toBeInViewport({ ratio: 1 });
      await screen.locator('footer button.reply, footer button.next, footer button.begin').first().click();
    }
    await expect(screen).toHaveCount(0);
    const before = await readSave(page);
    expect(before.briefed).toBe(true);
    // the contact speaks first, has the most to say, and stays on the screen under the banner
    await expect(page.locator('.contact')).toBeVisible();
    const box = (await page.locator('.contact').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(20);
    expect(box.y + box.height).toBeLessThanOrEqual(568);
    await closeSheet(page);
    await expect.poll(async () => (await readSave(page)).met).toBe(true);
    expect(requests, 'the bus window was loaded with everything else').toEqual([]);
    const stood = (await readSave(page)).pos;
    await page.tap('button.read-briefing');
    await page.keyboard.press('ArrowLeft');
    await page.click('.briefing button.skip');
    expect((await readSave(page)).pos).toEqual(stood);
    expect(before.pos.map).toBe('slice');
  });

  test('a save from the last release is not sent back to the advert', async ({ page }) => {
    await page.goto('./');
    await page.evaluate((held) => localStorage.setItem('orang-sini-save', JSON.stringify({
      version: 1, name: 'Aina', look: 3, lang: 'en', sound: false, held, attempted: {}, pos: { map: 'slice', x: 11, y: 24 }, briefed: true, coached: true,
    })), [HUI_MIN, HAFIZ, KAVITHA]);
    await page.reload();
    await page.click('button.continue');
    await expect(page.locator('.briefing')).toHaveCount(0);
    await expect(count(page)).toHaveText('3');
  });

  test('a save from the first release carries on', async ({ page }) => {
    await page.goto('./');
    await page.evaluate((id) => localStorage.setItem('orang-sini-save', JSON.stringify({
      version: 1, name: 'Aina', look: 1, lang: 'en', sound: false, held: [id], attempted: {}, pos: { map: 'slice', x: 11, y: 24 },
    })), HUI_MIN);
    await page.reload();
    await page.click('button.continue');
    await page.click('.briefing button.skip');
    await expect(count(page)).toHaveText('1');
    await meet(page, HAFIZ, 'below');
    await expect(page.locator('button.consent')).toHaveCount(0);
    await expect(page.locator('button[data-move]')).toHaveCount(5);
  });
});

/** Walks to a free tile beside something and uses the action key, facing it. */
async function visit(page: Page, spot: Point & { map: string }) {
  const here = (await readSave(page)).pos;
  expect(here.map).toBe(spot.map);
  const beside = DIRS.map((d) => ({ d, at: step(spot, d) }))
    .map((s) => ({ ...s, way: wayTo(spot.map as MapId, here, s.at) }))
    .filter((s) => s.way && !world.doors.some((door) => door.map === spot.map && door.x === s.at.x && door.y === s.at.y))
    .sort((a, b) => a.way!.length - b.way!.length)[0]!;
  await walkTo(page, beside.at);
  const toward = { x: spot.x - beside.at.x, y: spot.y - beside.at.y };
  await page.keyboard.press(KEY[`${toward.x},${toward.y}` as keyof typeof KEY]); // turns to it
  await page.waitForTimeout(100); // the turn is taken before the talk key, as it is by hand
  await page.keyboard.press('Space');
}

const mapOf = async (page: Page) => (await readSave(page)).pos.map;

async function goThrough(page: Page, from: MapId, to: MapId) {
  const door = world.doors.find((d) => d.map === from && d.to.map === to)!;
  const here: Point = (await readSave(page)).pos;
  const isDoor = (p: Point) => world.doors.some((d) => d.map === from && d.x === p.x && d.y === p.y);
  const beside = DIRS.map((d) => step(door, d)).filter((p) => !isDoor(p))
    .map((p) => ({ p, way: wayTo(from, here, p) }))
    .filter((s) => s.way !== null)
    .sort((a, b) => a.way!.length - b.way!.length)[0]!.p;
  await walkTo(page, beside);
  await page.keyboard.press(KEY[`${door.x - beside.x},${door.y - beside.y}` as keyof typeof KEY]);
  await expect.poll(() => mapOf(page)).toBe(to);
  await expect(page.locator('.wipe')).toHaveCount(0);
}

test.describe('the town', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  for (const inside of ['kopitiam', 'hostel', 'admissions'] as const) {
    test(`the ${inside} can be entered, looked round, reloaded in and left`, async ({ page }) => {
      test.setTimeout(150_000);
      await start(page);
      await goThrough(page, 'slice', inside);
      await wholeScale(page);
      await fits(page);
      const things = world.things.filter((t) => t.map === inside);
      const people = world.people.filter((p) => p.map === inside);
      for (const spot of [...people, ...things]) {
        await visit(page, spot);
        await expect(page.locator('.chatter')).toBeVisible();
        await fits(page);
        await closeSheet(page);
      }
      await page.reload();
      await page.click('button.continue');
      await expect(page.locator('.notebook-button')).toBeVisible();
      expect(await mapOf(page)).toBe(inside);
      await goThrough(page, inside, 'slice');
    });
  }

  test('a passer-by, a notice and an animal outdoors', async ({ page }) => {
    test.setTimeout(150_000);
    await start(page);
    for (const id of ['p-job-seeker', 'p-bus-traveller', 't-timetable']) {
      await visit(page, [...world.people, ...world.things].find((s) => s.id === id)!);
      await expect(page.locator('.chatter')).toBeVisible();
      await closeSheet(page);
    }
    await visit(page, world.animals.find((a) => a.id === 'a-dog')!);
    await expect(page.locator('.chatter.animal')).toBeVisible();
  });

  test('a saved spot that someone now stands on puts the player back at the start', async ({ page }) => {
    const taken = world.people.find((p) => p.map === 'slice')!;
    await page.goto('./');
    await page.evaluate((pos) => localStorage.setItem('orang-sini-save', JSON.stringify({
      version: 1, name: 'A', look: 0, lang: 'en', sound: false, held: [], attempted: {}, pos, briefed: true,
    })), { map: 'slice', x: taken.x, y: taken.y });
    await page.reload();
    await page.click('button.continue');
    await expect.poll(async () => { const p = (await readSave(page)).pos; return `${p.x},${p.y}`; }).toBe('11,24');
  });
});

test.describe('a browser whose WebGL fails', () => {
  const drawing = (page: Page) => page.evaluate(() => document.documentElement.dataset.draw);

  test('the town can be drawn on a plain canvas', async ({ page }) => {
    await page.goto('./?draw=plain');
    await expect(page.locator('.title')).toBeVisible();
    expect(await drawing(page)).toBe('plain');
    await page.click('button[data-lang="en"]');
    await enterName(page);
    await readOpening(page);
    await greeted(page);
    await expect(page.locator('.notebook-button')).toBeVisible();
  });

  test('a context lost in town loads the game again, drawn plainly, with the save kept', async ({ page }) => {
    await start(page);
    expect(await drawing(page)).toBe('webgl');
    await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('#stage canvas')!;
      canvas.getContext('webgl')!.getExtension('WEBGL_lose_context')!.loseContext();
    });
    await expect(page.locator('button.continue')).toBeVisible({ timeout: 10_000 });
    expect(await drawing(page)).toBe('plain');
    expect((await readSave(page)).name).toBe('Aina');
  });

  test.describe('from the first moment', () => {
    // The engine's own throw is what sends the page to plain drawing.
    test.use({ allowedErrors: /WebGL unsupported/ });

    test('a context that never arrives starts the game drawn plainly', async ({ page }) => {
      // The first request is the engine's own check that WebGL exists; the game's request is refused.
      await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext;
        let asked = 0;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          if (type.includes('webgl') && asked++ > 0) return null;
          return (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
        } as typeof real;
      });
      await page.goto('./');
      await expect(page.locator('.title')).toBeVisible();
      expect(await drawing(page)).toBe('plain');
    });
  });
});
