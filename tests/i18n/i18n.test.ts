import { beforeEach, expect, test, vi } from 'vitest';
import { getLang, onLangChange, setLang, t } from '../../src/i18n/i18n.ts';

beforeEach(() => setLang('en'));

test('starts in English and looks up the current language', () => {
  expect(getLang()).toBe('en');
  expect(t({ en: 'a', ms: 'b' })).toBe('a');
  setLang('ms');
  expect(getLang()).toBe('ms');
  expect(t({ en: 'a', ms: 'b' })).toBe('b');
});

test('setLang calls every listener once, until it unsubscribes', () => {
  const first = vi.fn();
  const second = vi.fn();
  const stopFirst = onLangChange(first);
  const stopSecond = onLangChange(second);

  setLang('ms');
  expect(first).toHaveBeenCalledExactlyOnceWith('ms');
  expect(second).toHaveBeenCalledExactlyOnceWith('ms');

  stopFirst();
  setLang('en');
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(2);
  stopSecond();
});
