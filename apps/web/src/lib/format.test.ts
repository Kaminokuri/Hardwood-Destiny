import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import {
  formatHeight,
  formatHeightImperial,
  formatHeightShort,
  formatWeightImperial,
} from './format';

describe('formats', () => {
  // La langue du test ne dépend pas de celle de la machine.
  beforeEach(async () => {
    await i18n.changeLanguage('fr');
  });

  it('affiche les tailles', () => {
    expect(formatHeightShort(178.4)).toBe('1M78');
    expect(formatHeightShort(205)).toBe('2M05');
    expect(formatHeight(178.4)).toBe('1,78 m');
    void i18n.changeLanguage('en');
    expect(formatHeight(178.4)).toBe('1.78 m');
    void i18n.changeLanguage('fr');
    expect(formatHeightImperial(178)).toBe(`5'10"`);
    expect(formatHeightImperial(213.4)).toBe(`7'0"`);
  });

  it('affiche les poids', () => {
    expect(formatWeightImperial(100)).toBe('220 lbs');
  });
});
