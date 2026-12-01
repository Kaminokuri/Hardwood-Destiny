import { describe, expect, it } from 'vitest';
import { EMPTY_LINE, Rng, newGame, type GameState } from '../../src';
import {
  euroOffers,
  acceptEuroOffer,
  loanCandidate,
  loanOffers,
  needsContractDecision,
} from '../../src/career/europe/contracts';
import {
  cupLine,
  finalFourMvp,
  euroAllStarSelection,
  euroAwards,
  hasEuroAllStar,
  simulateCup,
} from '../../src/career/europe/europeSeason';
import {
  appeal,
  interestedBrands,
  sponsorIncome,
  sponsorOffers,
} from '../../src/career/pro/sponsors';
import { clubCoach } from '../../src/career/europe/staff';
import { endOfYear } from '../../src/career/transitions';
import { frGameOptions } from '../fixtures';

/** Joueur français pro, d'un niveau donné, dans un club donné. */
function pro(overall: number, clubId = 'eu.nancy', age = 25): GameState {
  const s = newGame({ ...frGameOptions, seed: `PRO-${overall}-${clubId}` });
  s.phase = 'euro_pro';
  s.clock.season = `${2026 + (age - 14)}-${String((27 + age - 14) % 100).padStart(2, '0')}`;
  s.world!.season = s.clock.season;
  for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
    s.player.attributes[id] = overall;
  }
  s.europe = {
    ...s.europe!,
    track: 'academy',
    clubId,
    level: 'pro',
    proSeasons: 3,
    contract: { kind: 'pro', clubId, startSeason: s.clock.season, years: 1, salary: 80_000 },
  };
  return s;
}

describe('coupes d’Europe', () => {
  it('va plus loin avec une équipe plus forte', () => {
    const rounds = (rating: number) => {
      const rng = Rng.fromSeed(`cup-${rating}`);
      let total = 0;
      for (let i = 0; i < 400; i++) {
        const order = ['groups', 'playoffs', 'semi', 'final', 'champion'];
        total += order.indexOf(simulateCup('euroleague', rating, rng).round);
      }
      return total;
    };
    expect(rounds(76)).toBeGreaterThan(rounds(66));
  });

  it('donne une ligne de stats cohérente, plus longue quand on va loin', () => {
    const season = {
      games: 30,
      min: 900,
      pts: 450,
      fgm: 170,
      fga: 360,
      tpm: 40,
      tpa: 110,
      ftm: 70,
      fta: 90,
      reb: 150,
      ast: 90,
      stl: 30,
      blk: 15,
      tov: 50,
    };
    const rng = Rng.fromSeed('cup-line');
    const groups = cupLine({ id: 'euroleague', round: 'groups' }, season, rng);
    const champion = cupLine({ id: 'euroleague', round: 'champion' }, season, rng);
    expect(champion.games).toBeGreaterThan(groups.games);
    for (const line of [groups, champion]) {
      expect(line.pts).toBe(2 * line.fgm + line.tpm + line.ftm);
      expect(line.fgm).toBeLessThanOrEqual(line.fga);
      expect(line.tpm).toBeLessThanOrEqual(line.tpa);
      // Opposition plus relevée qu'en championnat : moins de points par match.
      expect(line.pts / line.games).toBeLessThan(15 * 1.2);
    }
  });
});

describe('All-Star Game européen', () => {
  it('existe en Betclic ÉLITE seulement', () => {
    expect(hasEuroAllStar('fr.betclic')).toBe(true);
    expect(hasEuroAllStar('fr.elite2')).toBe(false);
  });

  it('sélectionne plus souvent un joueur meilleur et plus productif', () => {
    const line = (pts: number) => ({
      games: 18,
      min: 540,
      pts: pts * 18,
      fgm: 0,
      fga: 0,
      tpm: 0,
      tpa: 0,
      ftm: 0,
      fta: 0,
      reb: 0,
      ast: 0,
      stl: 0,
      blk: 0,
      tov: 0,
    });
    const count = (overall: number, pts: number) => {
      const s = pro(overall);
      const rng = Rng.fromSeed(`asg-${overall}`);
      let picks = 0;
      for (let i = 0; i < 200; i++) if (euroAllStarSelection(s, line(pts), 66, rng)) picks++;
      return picks;
    };
    expect(count(72, 16)).toBeGreaterThan(count(60, 6));
    const s = pro(90);
    expect(euroAllStarSelection(s, { ...line(20), games: 6 }, 66, Rng.fromSeed('x'))).toBe(false);
  });
});

describe('distinctions européennes', () => {
  it('récompense un joueur dominant plus facilement dans une ligue plus faible', () => {
    const s = pro(90);
    const season = {
      totals: {
        games: 30,
        min: 900,
        pts: 600,
        fgm: 220,
        fga: 420,
        tpm: 50,
        tpa: 130,
        ftm: 110,
        fta: 130,
        reb: 180,
        ast: 150,
        stl: 40,
        blk: 20,
        tov: 60,
      },
      wins: 22,
      losses: 8,
      role: 'star',
    };
    const count = (roster: number) => {
      const rng = Rng.fromSeed(`awards-${roster}`);
      let mvps = 0;
      for (let i = 0; i < 200; i++)
        if (euroAwards(s, season, roster, rng).includes('euro_mvp')) mvps++;
      return mvps;
    };
    expect(count(62)).toBeGreaterThan(count(74));
  });
});

describe('contrats en Europe', () => {
  it('propose une prolongation, et la retraite après 32 ans', () => {
    const offers = euroOffers(pro(70, 'eu.nancy', 33), Rng.fromSeed('vieux'));
    expect(offers.some((o) => o.kind === 'retire')).toBe(true);
    expect(offers.at(-1)!.id).toBe('d');
  });

  it('attire les grands clubs, y compris étrangers, vers un joueur de très haut niveau', () => {
    const s = pro(82, 'eu.asvel');
    s.career.seasons.push({
      season: s.clock.season,
      schoolYear: 'pro',
      level: 'varsity',
      role: 'star',
      wins: 20,
      losses: 10,
      totals: {
        games: 30,
        min: 0,
        pts: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        tov: 0,
      },
      playoffs: { qualified: true, roundReached: 1, champion: false },
    });
    const offers = euroOffers(s, Rng.fromSeed('star'));
    expect(offers.some((o) => o.kind === 'pro' && o.clubId !== 'eu.asvel')).toBe(true);
  });

  it('ne fait pas monter de deux divisions un joueur qui n’était pas titulaire', () => {
    const s = pro(78, 'eu.cfbb');
    s.world!.leagues['fr.nm1']!.push('eu.cfbb');
    s.career.seasons.push({
      season: s.clock.season,
      schoolYear: 'pro',
      level: 'varsity',
      role: 'bench',
      wins: 10,
      losses: 20,
      totals: {
        games: 30,
        min: 0,
        pts: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        tov: 0,
      },
      playoffs: { qualified: false, roundReached: 0, champion: false },
    });
    const offers = euroOffers(s, Rng.fromSeed('banc'));
    const betclic = s.world!.leagues['fr.betclic']!;
    expect(offers.some((o) => o.kind === 'pro' && betclic.includes(o.clubId!))).toBe(false);
  });

  it('applique la décision à la saison suivante', () => {
    const s = pro(70);
    expect(needsContractDecision(s)).toBe(true);
    const offer = euroOffers(s, Rng.fromSeed('choix')).find((o) => o.kind === 'stay')!;
    acceptEuroOffer(s, offer);
    endOfYear(s, Rng.fromSeed('fin'));
    expect(s.europe!.clubId).toBe('eu.nancy');
    expect(s.europe!.contract?.startSeason).toBe(s.clock.season);
    expect(s.europe!.proSeasons).toBe(4);
  });

  it('prend sa retraite quand le joueur le décide', () => {
    const s = pro(65, 'eu.nancy', 35);
    acceptEuroOffer(s, { id: 'c', kind: 'retire' });
    endOfYear(s, Rng.fromSeed('retraite'));
    expect(s.phase).toBe('retired');
  });
});

describe('prêts', () => {
  /** Jeune de 20 ans sous contrat pro de trois ans à l'ASVEL, trop juste pour jouer. */
  function young(): GameState {
    const s = pro(62, 'eu.asvel', 20);
    s.europe!.contract = { ...s.europe!.contract!, years: 3 };
    return s;
  }

  it('propose des clubs d’ÉLITE 2 ou de NM1 où le joueur serait titulaire, ou de rester', () => {
    const s = young();
    const offers = loanOffers(s, Rng.fromSeed('pret'));
    const loans = offers.filter((o) => o.kind === 'loan');
    expect(loans.length).toBeGreaterThan(0);
    const lower = [...(s.world!.leagues['fr.elite2'] ?? []), ...(s.world!.leagues['fr.nm1'] ?? [])];
    for (const loan of loans) expect(lower).toContain(loan.clubId);
    expect(offers.at(-1)).toMatchObject({ id: 'd', kind: 'stay', clubId: 'eu.asvel' });
  });

  it('envoie le joueur une saison en prêt, puis le ramène dans son club', () => {
    const s = young();
    const loan = loanOffers(s, Rng.fromSeed('pret')).find((o) => o.kind === 'loan')!;
    acceptEuroOffer(s, loan);
    endOfYear(s, Rng.fromSeed('fin-1'));
    expect(s.europe!.clubId).toBe(loan.clubId);
    expect(s.europe!.loan).toMatchObject({ parentClubId: 'eu.asvel' });
    expect(s.europe!.contract?.clubId).toBe('eu.asvel');
    expect(s.flags).toContain('on_loan');
    // En prêt, le club prêteur garde la main : pas de mercato pour le joueur.
    expect(needsContractDecision(s)).toBe(false);
    endOfYear(s, Rng.fromSeed('fin-2'));
    expect(s.europe!.clubId).toBe('eu.asvel');
    expect(s.europe!.loan).toBeUndefined();
    expect(s.flags).toContain('back_from_loan');
    expect(s.flags).not.toContain('on_loan');
    expect(s.flags).not.toContain('new_club');
  });
});

describe('prêts de stagiaires', () => {
  /** Stagiaire de 19 ans en Espoirs à l'ASVEL, convention de trois ans. */
  function prospect(): GameState {
    const s = pro(60, 'eu.asvel', 19);
    s.europe!.level = 'espoirs';
    s.europe!.contract = {
      kind: 'stagiaire',
      clubId: 'eu.asvel',
      startSeason: s.clock.season,
      years: 3,
      salary: 12_000,
    };
    return s;
  }

  it('propose d’abord la NM1 à un stagiaire, puis le ramène en Espoirs', () => {
    const s = prospect();
    expect(loanCandidate(s)).toBe(true);
    const offers = loanOffers(s, Rng.fromSeed('stagiaire'));
    const loan = offers.find((o) => o.kind === 'loan')!;
    expect(offers.at(-1)).toMatchObject({ kind: 'stay', level: 'espoirs' });
    acceptEuroOffer(s, loan);
    endOfYear(s, Rng.fromSeed('pret-1'));
    expect(s.europe).toMatchObject({ clubId: loan.clubId, level: 'pro' });
    expect(s.europe!.loan).toEqual({ parentClubId: 'eu.asvel', parentLevel: 'espoirs' });
    endOfYear(s, Rng.fromSeed('pret-2'));
    expect(s.europe).toMatchObject({ clubId: 'eu.asvel', level: 'espoirs' });
    expect(s.europe!.contract?.kind).toBe('stagiaire');
  });

  it('ne fait pas d’un titulaire de Betclic ÉLITE un candidat au prêt', () => {
    const s = pro(62, 'eu.asvel', 20);
    s.europe!.contract = { ...s.europe!.contract!, years: 3 };
    expect(loanCandidate(s)).toBe(false); // pas de saison en cours : aucun rôle de remplaçant
  });
});

describe('MVP du Final Four', () => {
  const line = (pts: number) => ({ ...EMPTY_LINE, games: 4, pts: pts * 4, reb: 20, ast: 12 });
  const count = (role: string, pts: number) => {
    const rng = Rng.fromSeed(`ff-${role}-${pts}`);
    let n = 0;
    for (let i = 0; i < 400; i++) if (finalFourMvp(role, line(pts), rng)) n++;
    return n;
  };

  it('récompense surtout un leader productif', () => {
    expect(count('star', 18)).toBeGreaterThan(count('starter', 18));
    expect(count('starter', 18)).toBeGreaterThan(count('bench', 18));
    expect(count('star', 18)).toBeGreaterThan(count('star', 8));
  });
});

describe('entraîneurs', () => {
  it('met le vrai entraîneur en poste les premières saisons, puis génère ses successeurs', () => {
    expect(clubCoach('eu.asvel', '2026-27')).toEqual({ personId: 'p.tony-parker' });
    const later = clubCoach('eu.asvel', '2035-36');
    expect(later && 'firstName' in later).toBe(true);
    expect(clubCoach('eu.real-madrid', '2026-27')).toBeUndefined();
  });
});

describe('sponsors en Europe', () => {
  /** Star de Betclic ÉLITE réputée, après une saison récompensée. */
  function star(): GameState {
    const s = pro(78, 'eu.asvel');
    s.status.reputation = 70;
    s.finances.currency = 'EUR';
    s.career.seasons.push({
      season: '2034-35',
      schoolYear: 'pro',
      phase: 'euro_pro',
      teamId: 'eu.asvel',
      league: 'fr.betclic',
      rank: 1,
      level: 'varsity',
      role: 'star',
      wins: 24,
      losses: 6,
      totals: { ...EMPTY_LINE, games: 30, pts: 540 },
      playoffs: { qualified: true, roundReached: 3, champion: true },
      awards: ['euro_mvp'],
    });
    return s;
  }

  it('attire des marques européennes, en euros et sans modèle signature', () => {
    const s = star();
    expect(appeal(s)).toBeGreaterThan(50);
    const brands = interestedBrands(s).map((b) => b.id);
    expect(brands.length).toBeGreaterThan(0);
    expect(brands).not.toContain('brand.state_farm');
    const offers = sponsorOffers(s, Rng.fromSeed('euro-sponsors'), s.clock.season);
    const contracts = offers.flatMap((o) => (o.contract ? [o.contract] : []));
    expect(contracts.length).toBeGreaterThan(0);
    for (const c of contracts) {
      expect(c.currency).toBe('EUR');
      expect(c.signature).toBe(false);
      // Bien loin des montants de la NBA.
      expect(c.annual).toBeLessThan(400_000);
    }
  });

  it('ne suit pas un joueur de NM1 inconnu', () => {
    const s = pro(55, 'eu.nancy');
    s.europe!.level = 'u18';
    expect(appeal(s)).toBe(0);
  });

  it('continue de verser un contrat en euros une fois en NBA, converti en dollars', () => {
    const s = star();
    s.sponsors.contracts.push({
      brandId: 'brand.puma',
      category: 'shoes',
      startSeason: s.clock.season,
      years: 2,
      annual: 100_000,
      currency: 'EUR',
      obligations: 'standard',
      signature: false,
    });
    expect(sponsorIncome(s).contracts).toBe(100_000);
    s.finances.currency = 'USD';
    expect(sponsorIncome(s).contracts).toBe(115_000);
  });
});
