import { defineConfig } from 'vitest/config';
import { withPolicy } from './tools/csp.ts';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: { order: 'pre', handler: withPolicy },
  }],
  test: {
    include: ['tests/**/*.test.ts'],
    // Node's own localStorage global would otherwise shadow jsdom's.
    execArgv: ['--no-experimental-webstorage'],
  },
});
