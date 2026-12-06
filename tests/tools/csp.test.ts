import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { POLICY, withPolicy } from '../../tools/csp.ts';

const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('the built page carries the policy, once, ahead of anything it loads', () => {
  const built = withPolicy(page);
  expect(built.match(/Content-Security-Policy/g)).toHaveLength(1);
  expect(built.indexOf('Content-Security-Policy')).toBeLessThan(built.indexOf('<script'));
});

test('the policy allows nothing from elsewhere and no inline code', () => {
  expect(POLICY).toContain("default-src 'none'");
  expect(POLICY).not.toMatch(/unsafe|https?:|\*/);
  expect(POLICY).toContain("script-src 'self'");
});
