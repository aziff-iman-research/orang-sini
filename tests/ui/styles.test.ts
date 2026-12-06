import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Chromium does not show this fault, so the rule itself is pinned: see the note beside it.
test('sheets sized to their content size their body from it too', () => {
  const css = readFileSync(new URL('../../src/ui/styles.css', import.meta.url), 'utf8');
  const sized = [...css.matchAll(/^([^{}\n]+)\{[^}]*(?<!-)height: max-content/gm)]
    .flatMap((m) => m[1]!.split(',').map((s) => s.trim())).filter((s) => /^\.(notice|card-sheet|chatter)$/.test(s));
  expect(sized.length).toBeGreaterThan(0);
  const rule = css.match(/^([^{}\n]*\.dialog-body[^{}\n]*)\{ flex: 0 1 auto; \}/m)?.[1] ?? '';
  for (const sheet of sized) expect(rule).toContain(`${sheet} .dialog-body`);
});

const css = readFileSync(new URL('../../src/ui/styles.css', import.meta.url), 'utf8');
const colour = (name: string) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))![1]!;
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test('a bar can be told from its track by every reader: 3 to 1 at least', () => {
  const track = css.match(/\.bar-track \{[^}]*background: var\(--(\w+)\)/)![1]!;
  expect(contrast(colour('teal'), colour(track))).toBeGreaterThanOrEqual(3);
  expect(contrast('#f78ea4', colour(track))).toBeGreaterThanOrEqual(3);
  expect(contrast(colour('amber'), colour(track))).toBeGreaterThanOrEqual(3);
});

test('a button lights under a pointer only where there is one to hover', () => {
  expect(css).toMatch(/@media \(hover: hover\) \{ button:hover:not\(:disabled\)/);
  expect(css.replace(/@media \(hover: hover\) \{[^\n]*\n/, '')).not.toMatch(/^button:hover/m);
});

test('buttons do not wait to see whether a tap is a double tap, and the page does not bounce', () => {
  expect(css).toMatch(/touch-action: manipulation/);
  expect(css).toMatch(/overscroll-behavior: none/);
  expect(css).toMatch(/text-size-adjust: 100%/);
});
