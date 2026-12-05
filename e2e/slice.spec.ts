// The built slice, played in a real browser.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { findPath, type Point } from '../src/game/grid.ts';
import { solidGrid, type TiledMap } from '../src/game/map.ts';

const json = <T>(path: string): T => JSON.parse(readFileSync(join(import.meta.dirname, '..', path), 'utf8')) as T;
const map = json<TiledMap>('public/maps/slice.json');
const npcs = json<{ npcs: (Point & { voiceId: string })[] }>('content/town.json').npcs;
const bible = json<{ id: string; quote: string }[]>('content/bible/bible.json');
const quoteOf = (id: string) => bible.find((e) => e.id === id)!.quote;
const solid = solidGrid(map);

const HUI_MIN = 'ch-wrong-logo', HAFIZ = 'ok-ptptn-debt', KAVITHA = 'in-matriculation-quota';

const readSave = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('orang-sini-save') ?? 'null'));

async function start(page: Page, lang: 'en' | 'ms' = 'en') {
  await page.goto('./');
  await page.click(`button[data-lang="${lang}"]`);
  await page.click('button.start');
  await page.click('.briefing button.skip');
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
    const next = findPath(solid, npcs, at, to)?.[0];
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
const move = (page: Page, name: string) => page.click(`.interview button[data-move="${name}"]`);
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
  await page.click('.dialog button.close');
  await expect(page.locator('.dialog')).toHaveCount(0);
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
      for (const b of await page.locator('#hud button').all()) await expect(b).toBeInViewport({ ratio: 1 });
      await meet(page, HUI_MIN, 'right');
      await expect(page.locator('.interview')).toBeVisible();
      await expect(page.locator('.wipe'), 'the town is uncovered once the interview is open').toHaveCount(0);
      await expect(page.locator('button.consent')).toBeInViewport({ ratio: 1 });
      await settle(page);
      await fits(page);
      await allMovesInView(page);
      await expect(page.locator('.field .cue'), 'what to notice stays on screen').toBeInViewport({ ratio: 1 });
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

for (const lang of ['en', 'ms'] as const) {
  test(`playthrough in ${lang}: all three voices, in order`, async ({ page, context }) => {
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

    await page.click('.notebook-button');
    await expect(page.locator('.notebook .pair')).toHaveCount(1);
    await expect(page.locator('.notebook .card')).toHaveCount(3);
    await expect(page.locator('.notebook .other-side')).toHaveCount(0);
    await fits(page);
    await closeSheet(page);

    const before = await readSave(page);
    expect(before.held).toEqual([HUI_MIN, HAFIZ, KAVITHA]);
    expect(requests, 'nothing is requested once the game has loaded').toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['orang-sini-save']);

    await page.reload();
    await page.click('button.continue');
    await expect(count(page)).toHaveText('3');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    expect((await readSave(page)).pos).toEqual(before.pos);
  });
}

test.describe('arrival', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test('the briefing fits a small phone, holds the town still, and can be read again', async ({ page }) => {
    await page.goto('./');
    await page.click('button[data-lang="ms"]');
    await page.click('button.start');
    const briefing = page.locator('.briefing');
    while (await briefing.locator('button.next').count()) {
      await fits(page);
      for (const b of await briefing.locator('footer button').all()) await expect(b).toBeInViewport({ ratio: 1 });
      await briefing.locator('button.next').click();
    }
    await briefing.locator('button.begin').click();
    await expect(briefing).toHaveCount(0);
    const before = await readSave(page);
    expect(before.briefed).toBe(true);
    await page.tap('button.read-briefing');
    await page.keyboard.press('ArrowLeft');
    await page.click('.briefing button.skip');
    expect((await readSave(page)).pos).toEqual(before.pos);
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
