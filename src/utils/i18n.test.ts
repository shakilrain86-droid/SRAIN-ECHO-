import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LANGUAGE_OPTIONS,
  getLanguageDir,
  getTranslations,
  normalizeLanguage,
} from './i18n.ts';

test('LANGUAGE_OPTIONS exposes exactly 6 requested languages including Arabic and Roman Urdu', () => {
  assert.equal(LANGUAGE_OPTIONS.length, 6);
  const codes = LANGUAGE_OPTIONS.map((o) => o.code);
  assert.deepEqual(codes, ['en', 'ar', 'ne', 'ur', 'hi', 'roman']);
});

test('all 6 languages provide non-empty translations for every key', () => {
  const baseKeys = Object.keys(getTranslations('en'));
  for (const opt of LANGUAGE_OPTIONS) {
    const dict = getTranslations(opt.code);
    for (const key of baseKeys) {
      const value = dict[key as keyof typeof dict];
      assert.equal(typeof value, 'string', `${opt.code}.${key} should be string`);
      assert.ok(value.trim().length > 0, `${opt.code}.${key} should be non-empty`);
    }
  }
});

test('Arabic and Urdu use RTL direction while others use LTR', () => {
  assert.equal(getLanguageDir('ar'), 'rtl');
  assert.equal(getLanguageDir('ur'), 'rtl');
  for (const code of ['en', 'ne', 'hi', 'roman'] as const) {
    assert.equal(getLanguageDir(code), 'ltr');
  }
});

test('normalizeLanguage falls back safely for unknown values including removed ja and mai', () => {
  assert.equal(normalizeLanguage('ar'), 'ar');
  assert.equal(normalizeLanguage('ne'), 'ne');
  assert.equal(normalizeLanguage('ur'), 'ur');
  assert.equal(normalizeLanguage('hi'), 'hi');
  assert.equal(normalizeLanguage('roman'), 'roman');
  assert.equal(normalizeLanguage('mai'), 'en');
  assert.equal(normalizeLanguage('ja'), 'en');
  assert.equal(normalizeLanguage('invalid'), 'en');
  assert.equal(normalizeLanguage(undefined), 'en');
});
