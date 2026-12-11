import { describe, expect, it } from 'vitest';
import { Temporal } from '@js-temporal/polyfill';
import { translations } from '../../src/i18n.js';
import { describeRule, getRepeatOptions } from '../../src/core/recurrenceText.js';
import { formatCurrentTitle } from '../../src/composables/useCalendarEventHelpers.js';

const placeholders = text => (text.match(/\{\w+\}/g) ?? []).sort();

describe('languages', () => {
  it.each(Object.keys(translations))('%s has every message, with the same placeholders', language => {
    expect(Object.keys(translations[language])).toEqual(Object.keys(translations.en));
    for (const [key, text] of Object.entries(translations[language])) {
      expect(placeholders(text), key).toEqual(placeholders(translations.en[key]));
    }
  });

  it('describes repeat rules in Spanish and Chinese', () => {
    expect(describeRule('FREQ=WEEKLY;BYDAY=WE', { locale: 'es-ES' })).toBe('Cada semana (miércoles)');
    expect(describeRule('FREQ=WEEKLY;BYDAY=WE', { locale: 'zh-CN' })).toBe('每周（星期三）');
    expect(getRepeatOptions('2026-01-21', { locale: 'es-ES' })[2].title).toBe('Cada mes el tercer miércoles');
    expect(getRepeatOptions('2026-01-21', { locale: 'zh-CN' })[2].title).toBe('每月第三个星期三');
    expect(getRepeatOptions('2026-01-21', { locale: 'zh-CN' })[3].title).toBe('每年1月21日');
  });

  it('writes the header title in the order of the language', () => {
    const date = Temporal.PlainDate.from('2026-01-21');
    expect(formatCurrentTitle('month', date, 'en-US')).toBe('January 2026');
    expect(formatCurrentTitle('week', date, 'es-ES')).toBe('enero 2026');
    expect(formatCurrentTitle('month', date, 'zh-CN')).toBe('2026年1月');
    expect(formatCurrentTitle('day', date, 'zh-CN', true, { compact: true })).toBe('2026年1月');
  });
});
