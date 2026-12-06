// Every browser test also fails on an error the page raised or logged along the way.
import { expect, test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** `allowedErrors`: for a test that breaks something on purpose, the errors that breakage is meant to raise. */
// One pattern, not a list: Playwright would read a list of two as a value and its settings.
export const test = base.extend<{ allowedErrors: RegExp | null; quiet: void }>({
  allowedErrors: [null, { option: true }],
  quiet: [async ({ context, allowedErrors }, use) => {
    const errors: string[] = [];
    context.on('weberror', (e) => errors.push(`uncaught: ${e.error().message}`));
    context.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await use();
    expect(errors.filter((e) => !allowedErrors?.test(e)), 'errors raised or logged by the page').toEqual([]);
  }, { auto: true }],
});
