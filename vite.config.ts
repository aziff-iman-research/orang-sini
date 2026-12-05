import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  test: {
    include: ['tests/**/*.test.ts'],
    // Node's own localStorage global would otherwise shadow jsdom's.
    execArgv: ['--no-experimental-webstorage'],
  },
});
