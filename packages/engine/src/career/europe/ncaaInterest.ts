import { balance } from '@hd/data';
import { ageOn } from '../../core/date';
import { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';
import { overallRating } from '../../player/overall';
import { prospectScore, starsFor } from '../../player/recruiting';
import { pickCollege, tierForStars } from '../us/college';

/** Une université qui s'intéresse au joueur : connue (nom révélé) ou seulement pressentie. */
export interface CollegeInterest {
  teamId: string;
  known: boolean;
}

/** Le joueur peut-il encore partir à l'université américaine (pas de contrat pro, 20 ans au plus) ? */
export function ncaaEligible(state: GameState): boolean {
  const europe = state.europe;
  if (!europe || (state.phase !== 'fr_youth' && state.phase !== 'euro_pro')) return false;
  if (state.flags.includes('signed_pro') || europe.contract?.kind === 'pro') return false;
  const age = ageOn(
    state.player.identity.birthDate,
    state.clock.date ?? `${state.clock.season.slice(0, 4)}-09-01`,
  );
  return age <= 20;
}

/**
 * Universités américaines qui suivent un jeune joueur européen. Plus le joueur progresse (niveau,
 * réputation, visite d'un recruteur), plus elles sont nombreuses et plus leur nom est révélé ;
 * en dessous d'un certain niveau, l'intérêt reste pressenti (« ? »). Stable sur une saison.
 */
export function ncaaInterest(state: GameState): CollegeInterest[] {
  if (!ncaaEligible(state)) return [];
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const age = ageOn(state.player.identity.birthDate, `${state.clock.season.slice(0, 4)}-09-01`);
  const scouted = state.flags.includes('ncaa_interest');
  const score =
    overall + Math.max(0, 18 - age) * 2 + state.status.reputation / 10 + (scouted ? 3 : 0);
  const threshold = balance.france.ncaaOverall;
  const count = [threshold - 6, threshold - 2, threshold + 2, threshold + 6].filter(
    (s) => score >= s,
  ).length;
  if (count === 0) return [];
  const stars = starsFor(prospectScore(state, overall, age, 0));
  const tier = tierForStars(Math.max(2, stars));
  const division =
    tier === 'power' || tier === 'mid_major' || tier === 'low_major' ? tier : 'low_major';
  const rng = Rng.fromSeed(`${state.rng.seed}:ncaa:${state.clock.season}`);
  const interest: CollegeInterest[] = [];
  for (let i = 0; i < count; i++) {
    const college = pickCollege(
      state,
      rng,
      division,
      interest.map((c) => c.teamId),
    );
    if (!college) break;
    // Les universités se dévoilent au fil des progrès : la première dès le niveau requis (ou après
    // la visite d'un recruteur), les autres quand le joueur devient une vraie cible.
    const known = i === 0 ? score >= threshold || scouted : score >= threshold + 4 + i * 2;
    interest.push({ teamId: college.id, known });
  }
  return interest;
}
