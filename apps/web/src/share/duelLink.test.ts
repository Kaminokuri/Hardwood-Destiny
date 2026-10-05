import { describe, expect, it } from 'vitest';
import { SITE_URL, decodeDuel, duelUrl, encodeDuel, type DuelInvite } from './duelLink';

const invite: DuelInvite = {
  setup: {
    nationality: 'FR',
    position: 'PG',
    background: 'modest',
    lifestyle: 'gym_rat',
    entourage: 'involved_parents',
    identity: {
      firstName: 'Élie',
      lastName: 'Okobo-Mbappé',
      birthPlace: { region: 'IDF', cityId: 'idf.saint-denis' },
      hand: 'left',
    },
  },
  seed: 'K7Q2M9XA',
  duel: { from: 'Élie Okobo-Mbappé', score: 182, legacy: 'euro_star' },
};

describe('lien de défi', () => {
  it('fait l’aller-retour sans rien perdre, accents compris', () => {
    expect(decodeDuel(encodeDuel(invite))).toEqual(invite);
  });

  it('produit un lien vers le site, sans caractère à échapper', () => {
    const url = duelUrl(invite);
    expect(url.startsWith(`${SITE_URL}/?defi=`)).toBe(true);
    expect(url.split('defi=')[1]).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('refuse un lien abîmé ou trafiqué', () => {
    expect(decodeDuel('pas-un-code')).toBeUndefined();
    const code = encodeDuel(invite);
    expect(decodeDuel(code.slice(0, -6))).toBeUndefined();
    const forged = encodeDuel({ ...invite, setup: { ...invite.setup, position: 'XX' as never } });
    expect(decodeDuel(forged)).toBeUndefined();
  });
});
