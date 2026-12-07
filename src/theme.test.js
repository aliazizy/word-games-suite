import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, getSavedTheme, getSavedMode, resolveEffectiveMode } from './theme.js';

test('theme definitions contain all required themes with swatches', () => {
  const ids = THEMES.map(t => t.id);
  assert.deepEqual(ids, ['sage', 'ocean', 'sunset', 'amethyst', 'emerald', 'noir']);
  for (const theme of THEMES) {
    assert.ok(theme.name, 'Theme must have a name');
    assert.equal(theme.swatches.length, 3, 'Theme must have 3 light swatches');
    assert.equal(theme.darkSwatches.length, 3, 'Theme must have 3 dark swatches');
  }
});

test('resolveEffectiveMode returns exact light/dark or handles fallback', () => {
  assert.equal(resolveEffectiveMode('light'), 'light');
  assert.equal(resolveEffectiveMode('dark'), 'dark');
  assert.equal(resolveEffectiveMode('system'), 'light');
});

test('getSavedTheme and getSavedMode have safe fallbacks', () => {
  assert.equal(getSavedTheme(), 'ocean');
  assert.equal(getSavedMode(), 'light');
});
