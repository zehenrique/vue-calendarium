import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEME_PRESETS, isDarkTheme, mergeTheme } from '../../src/config/theme.js';

describe('isDarkTheme', () => {
  it('is light for the default theme and the light presets', () => {
    expect(isDarkTheme(DEFAULT_THEME)).toBe(false);
    expect(isDarkTheme(THEME_PRESETS.highContrast)).toBe(false);
  });

  it('is dark for the dark preset', () => {
    expect(isDarkTheme(THEME_PRESETS.dark)).toBe(true);
  });

  it('reads #rgb and #rrggbb backgrounds', () => {
    expect(isDarkTheme({ '--calendar-bg': '#000' })).toBe(true);
    expect(isDarkTheme({ '--calendar-bg': '#FFF' })).toBe(false);
    expect(isDarkTheme({ '--calendar-bg': '#121212' })).toBe(true);
  });

  it('counts an unreadable background as light', () => {
    expect(isDarkTheme({ '--calendar-bg': 'rgb(0, 0, 0)' })).toBe(false);
    expect(isDarkTheme(undefined)).toBe(false);
  });

  it('works on a user theme merged over the defaults', () => {
    expect(isDarkTheme(mergeTheme(null))).toBe(false);
    expect(isDarkTheme(mergeTheme({ '--calendar-bg': '#1e1e1e' }))).toBe(true);
  });
});
