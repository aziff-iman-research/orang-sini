// What a bad connection, a browser without WebGL and a phone held sideways must still manage.
import { expect, test, type Page } from './fixtures.ts';

const SAVE = {
  version: 1, name: 'Aina', look: 0, lang: 'en', sound: false, held: [] as string[], attempted: {},
  pos: { map: 'slice', x: 11, y: 24 }, briefed: true,
};
const FIVE = ['ch-wrong-logo', 'ok-ptptn-debt', 'in-matriculation-quota', 'ch-association-not-die', 'ok-okay-on-the-surface'];

/** Into the town with a save already on the device. */
async function carryOn(page: Page, save: object = SAVE) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('orang-sini-save')) localStorage.setItem('orang-sini-save', s);
  }, JSON.stringify(save));
  await page.goto('./');
  await page.click('button.continue');
  await expect(page.locator('.notebook-button')).toBeVisible();
}
const meet = (page: Page, voiceId: string) =>
  page.evaluate((id) => { window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: id } })); }, voiceId);
const drawing = (page: Page) => page.evaluate(() => document.documentElement.dataset.draw);
const loads = (page: Page) => {
  const seen = { count: 0 };
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) seen.count++; });
  return seen;
};

test.describe('loading', () => {
  test('says so while the town is on its way, and stops once it is here', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((r) => { release = r; });
    await page.route('**/assets/tiles.png', async (route) => { await held; await route.continue(); });
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#loading')).toBeVisible();
    await expect(page.locator('#loading')).toContainText('Memuatkan');
    release();
    await expect(page.locator('.title')).toBeVisible();
    await expect(page.locator('#loading')).toHaveCount(0);
  });

  test('a slow download is waited for, with the town still drawn in full', async ({ page }) => {
    await page.route('**/assets/tiles.png', async (route) => {
      await new Promise((r) => setTimeout(r, 15_000));
      await route.continue();
    });
    const seen = loads(page);
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.title')).toBeVisible({ timeout: 30_000 });
    expect(seen.count).toBe(1);
    expect(await drawing(page)).toBe('webgl');
  });

  test.describe('when a file does not arrive', () => {
    test.use({ allowedErrors: /Failed to load resource|Failed to process file/ });
    for (const file of ['assets/atlas.json', 'assets/sprites.png', 'maps/slice.json']) {
      test(`${file}: says so and offers another try, which works`, async ({ page }) => {
        let down = true;
        await page.route(`**/${file}`, (route) => (down ? route.abort() : route.continue()));
        await page.goto('./');
        const notice = page.locator('.load-failed');
        await expect(notice).toBeVisible();
        await expect(notice).toContainText('Cuba lagi');
        await expect(page.locator('.title')).toHaveCount(0);
        await expect(page.locator('#loading')).toHaveCount(0);
        down = false;
        await notice.locator('button').click();
        await expect(page.locator('.title')).toBeVisible();
        expect(await drawing(page)).toBe('webgl');
      });
    }
  });
});

test.describe('a browser with no WebGL at all', () => {
  test('draws plainly, and knows that it does', async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type.includes('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof real;
    });
    await carryOn(page);
    expect(await drawing(page)).toBe('plain');
  });

  test.describe('asked for by hand where it fails', () => {
    test.use({ allowedErrors: /WebGL unsupported/ });
    test('is not loaded again and again', async ({ page }) => {
      await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext;
        let asked = 0;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          if (type.includes('webgl') && asked++ > 0) return null;
          return (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
        } as typeof real;
      });
      const seen = loads(page);
      await page.goto('./?draw=webgl');
      await page.waitForTimeout(3_000);
      expect(seen.count).toBe(1);
    });
  });
});

const HIRING = '.story.hiring';

/** True when the whole of `inner` shows inside the scrolling box `outer`, without scrolling it. */
const showsWithin = (page: Page, outer: string, inner: string) => page.evaluate(([o, i]) => {
  const a = document.querySelector(o!)!.getBoundingClientRect(), b = document.querySelector(i!)!.getBoundingClientRect();
  return b.height > 0 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1;
}, [outer, inner]);

for (const [width, height] of [[568, 320], [667, 375]] as const) {
  test.describe(`a phone held sideways, ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true });

    test('the hiring chat shows whole, with its replies', async ({ page }) => {
      await page.goto('./');
      await page.fill('input[name="fieldworker"]', 'Aina');
      await page.click('button.start');
      await page.click('.story.advert footer button.next');
      await expect(page.locator(`${HIRING} .chat`)).toBeVisible();
      expect(await showsWithin(page, `${HIRING} .briefing-body`, `${HIRING} .chat`), 'one thing to scroll, not two').toBe(true);
      expect(await page.locator(`${HIRING} .chat`).evaluate((c) => c.clientHeight)).toBeGreaterThanOrEqual(90);
      for (const reply of await page.locator(`${HIRING} footer button`).all()) await expect(reply).toBeInViewport({ ratio: 1 });
    });

    test('the first interview shows what is noticed at every step, with all five moves', async ({ page }) => {
      await carryOn(page);
      await meet(page, 'ch-wrong-logo');
      await page.click('.interview button.consent');
      let cues = 0;
      for (let step = 0; step < 6; step++) {
        if (await page.locator('.field .cue').count()) {
          expect(await showsWithin(page, '.guide', '.field .cue'), `the cue at step ${step}`).toBe(true);
          cues++;
        }
        if (!(await page.locator('.interview button.tip').count())) break;
        await page.click('.interview button.tip');
      }
      expect(cues).toBeGreaterThan(0);
      const moves = page.locator('.interview button[data-move]');
      await expect(moves).toHaveCount(5);
      for (const m of await moves.all()) await expect(m).toBeInViewport({ ratio: 1 });
      expect(await page.locator('.interview .chat').evaluate((c) => c.clientHeight)).toBeGreaterThanOrEqual(60);
    });

    for (const lang of ['en', 'ms']) test(`the write-up shows the quote and every theme together (${lang})`, async ({ page }) => {
      await carryOn(page, { ...SAVE, lang, held: FIVE, met: true, read: 5, coached: true });
      await page.evaluate(() => { window.dispatchEvent(new CustomEvent('os:look', { detail: { kind: 'person', id: 'p-contact' } })); });
      await page.click('.contact .write-now');
      await page.click('.writeup button.next');
      await expect(page.locator('.writeup blockquote').first()).toBeInViewport();
      const themes = page.locator('.writeup .theme');
      for (const theme of await themes.all()) await expect(theme).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.writeup footer button.next')).toBeInViewport({ ratio: 1 });
      expect(await page.locator('.writeup .briefing-body').evaluate((b) => b.clientHeight)).toBeGreaterThanOrEqual(170);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  });
}
