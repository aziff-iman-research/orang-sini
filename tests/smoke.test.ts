import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('index.html carries the preview guard rails and mount points', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  expect(html).toContain('noindex');
  expect(html).toContain('id="preview-banner"');
  expect(html).toContain('id="stage"');
  expect(html).toContain('id="overlay"');
});
