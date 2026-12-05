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
