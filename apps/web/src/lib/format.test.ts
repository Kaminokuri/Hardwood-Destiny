import { describe, expect, it } from 'vitest';
import {
  formatHeight,
  formatHeightImperial,
  formatHeightShort,
  formatWeightImperial,
} from './format';

describe('formats', () => {
  it('affiche les tailles', () => {
    expect(formatHeightShort(178.4)).toBe('1M78');
    expect(formatHeightShort(205)).toBe('2M05');
    expect(formatHeight(178.4)).toBe('1,78 m');
    expect(formatHeightImperial(178)).toBe(`5'10"`);
    expect(formatHeightImperial(213.4)).toBe(`7'0"`);
  });

  it('affiche les poids', () => {
    expect(formatWeightImperial(100)).toBe('220 lbs');
  });
});
