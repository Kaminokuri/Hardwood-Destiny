import { describe, expect, it } from 'vitest';
import { frenchTypography } from './typography';

describe('typographie française', () => {
  it('insère les espaces insécables', () => {
    expect(frenchTypography('Ouvert à 6 h. Prix : 500 $ !')).toBe(
      'Ouvert à 6\u00a0h. Prix\u202f: 500\u00a0$\u202f!',
    );
    expect(frenchTypography('« Salut »')).toBe('«\u202fSalut\u202f»');
    expect(frenchTypography('200 000 vues')).toBe('200\u202f000 vues');
  });
});
