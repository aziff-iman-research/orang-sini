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
