// Keys and doors, in the built game.
import { expect, test, type Page } from './fixtures.ts';

const SAVE = {
  version: 1, name: 'Aina', look: 0, lang: 'en', sound: false, held: [] as string[], attempted: {},
  pos: { map: 'slice', x: 11, y: 24 }, briefed: true, coached: true,
};

async function carryOn(page: Page, save: object = SAVE) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('orang-sini-save')) localStorage.setItem('orang-sini-save', s);
  }, JSON.stringify(save));
  await page.goto('./');
  await page.click('button.continue');
  await expect(page.locator('.notebook-button')).toBeVisible();
}

test('mashing Enter on a move spends one turn, not one a press', async ({ page }) => {
  await carryOn(page);
  await page.evaluate(() => { window.dispatchEvent(new CustomEvent('os:meet', { detail: { voiceId: 'ch-wrong-logo' } })); });
  const patience = page.locator('.bar[data-bar="patience"] .bar-value');
  const start = Number(await patience.textContent());
  await page.focus('.interview button[data-move="share"]');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
  expect(Number(await patience.textContent())).toBe(start - 1);
  // Once things have settled, the next press counts.
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  expect(Number(await patience.textContent())).toBe(start - 2);
});

test('a reload while the door is being walked through never lands on the doorway', async ({ page }) => {
  await carryOn(page, { ...SAVE, pos: { map: 'slice', x: 6, y: 20 } });
  const seen = page.evaluate(() => new Promise<string[]>((done) => {
    const spots: string[] = [];
    const t0 = performance.now();
    const look = () => {
      const p = JSON.parse(localStorage.getItem('orang-sini-save')!).pos;
      spots.push(`${p.map} ${p.x},${p.y}`);
      if (performance.now() - t0 < 2500) requestAnimationFrame(look); else done(spots);
    };
    look();
  }));
  await page.keyboard.press('ArrowUp');
  const spots = await seen;
  expect(spots).not.toContain('slice 6,19');
  expect(spots.at(-1)).toMatch(/^kopitiam /);
});

test('a page that says what it may load', async ({ page }) => {
  await page.goto('./');
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(policy).toContain("default-src 'none'");
  expect(policy).not.toContain('unsafe');
});

test('after a sheet opened by a click is put away, Space talks to the town, not the button that was clicked', async ({ page }) => {
  await carryOn(page);
  await page.click('.notebook-button');
  await expect(page.locator('.notebook')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  await page.keyboard.press('Space');
  await expect(page.locator('.dialog')).toHaveCount(0);
});

test('a sheet opened from the keyboard gives the keyboard back to the button it came from', async ({ page }) => {
  await carryOn(page);
  await page.focus('.notebook-button');
  await page.keyboard.press('Tab'); // out of the page's own first stop and back, so the focus is the keyboard's
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.notebook')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.className)).toContain('notebook-button');
});
