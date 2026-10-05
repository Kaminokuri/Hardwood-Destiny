import type { GameState } from '../core/state';
import type { SeasonRecord } from '../season/types';

/** Palmarès : titres collectifs, distinctions, sélections et jalons de la carrière. */
export type HonourCategory = 'title' | 'award' | 'selection' | 'milestone';

export interface Honour {
  category: HonourCategory;
  /** Identifiant (clé de traduction) : « nba_champion », « mvp », « drafted »… */
  id: string;
  season?: string;
  teamId?: string;
  /** Précisions affichées (rang de draft, nombre d'étoiles…). */
  detail?: Record<string, string | number>;
  /** Honneur gagné en sélection nationale (section dédiée du palmarès). */
  national?: boolean;
}

const phaseOf = (s: SeasonRecord) => s.phase ?? 'high_school';

/** Titre collectif d'une saison selon la phase. */
const TITLE: Record<string, string> = {
  high_school: 'state_champion',
  ncaa: 'ncaa_champion',
  g_league: 'g_league_champion',
};

/** Palmarès complet, dans l'ordre chronologique, du lycée à la fin de carrière. */
export function careerHonours(state: GameState): Honour[] {
  const honours: Honour[] = [];
  const seasons = state.career.seasons;
  const first = seasons[0];
  if (first && phaseOf(first) === 'high_school' && first.level === 'varsity') {
    honours.push({ category: 'milestone', id: 'varsity_freshman', season: first.season });
  }
  if (state.recruiting.stars >= 4) {
    honours.push({ category: 'milestone', id: 'stars', detail: { stars: state.recruiting.stars } });
  }
  const mcdonalds = state.log.find((l) => l.eventId === 'y.mcdonalds');
  if (mcdonalds) honours.push({ category: 'selection', id: 'mcdonalds' });

  let nbaDebut = false;
  for (const s of seasons) {
    const phase = phaseOf(s);
    if (phase === 'ncaa' && s.conferenceChampion) {
      honours.push({
        category: 'title',
        id: 'conference_champion',
        season: s.season,
        teamId: s.teamId,
      });
    }
    if (s.playoffs.champion) {
      // Europe : titre de la ligue de la saison (« league_title:fr.betclic »).
      const european = phase === 'fr_youth' || phase === 'euro_pro';
      const id =
        phase === 'nba'
          ? 'nba_champion'
          : european && s.league
            ? `league_title:${s.league}`
            : TITLE[phase];
      if (id) honours.push({ category: 'title', id, season: s.season, teamId: s.teamId });
    }
    if (phase === 'nba' && !nbaDebut) {
      nbaDebut = true;
      honours.push({ category: 'milestone', id: 'nba_debut', season: s.season, teamId: s.teamId });
    }
    for (const award of s.awards ?? []) {
      if (award === 'champion') continue;
      // Coupe d'Europe gagnée : un titre ; distinction d'une ligue européenne : précisée par la ligue.
      if (award.endsWith('_champion')) {
        honours.push({ category: 'title', id: award, season: s.season, teamId: s.teamId });
      } else {
        const id = award.startsWith('euro_') && s.league ? `${award}:${s.league}` : award;
        honours.push({ category: 'award', id, season: s.season, teamId: s.teamId });
      }
    }
  }
  // Sauvegardes d'avant la 2.0.4 : les concours de l'All-Star Weekend gagnés n'étaient pas inscrits
  // au bilan de la saison. Le k-ième week-end des étoiles correspond à la k-ième sélection All-Star.
  const allStarSeasons = seasons.filter(
    (s) => phaseOf(s) === 'nba' && s.awards?.includes('all_star'),
  );
  state.log
    .filter((l) => l.eventId === 'n.all_star_weekend')
    .forEach((entry, i) => {
      const award = { a: 'dunk_contest', b: 'three_point_contest' }[entry.optionId];
      const season = allStarSeasons[i];
      if (!award || !entry.success || !season || season.awards?.includes(award)) return;
      honours.push({ category: 'award', id: award, season: season.season, teamId: season.teamId });
    });
  const draft = state.pro.draft;
  if (draft) {
    honours.push({
      category: 'milestone',
      id: 'drafted',
      season: draft.season,
      teamId: draft.teamId,
      detail: { round: draft.round, pick: draft.pick },
    });
  }
  // Sélections nationales : un tournoi joué, avec sa médaille éventuelle.
  for (const t of state.international?.tournaments ?? []) {
    honours.push({
      category: t.medal ? 'title' : 'selection',
      id: t.medal ? `${t.id}_${t.medal}` : `${t.id}_selection`,
      season: String(t.year),
      national: true,
    });
  }
  // Sauvegardes d'avant la 1.2 : l'ancien événement « Team USA ».
  for (const entry of state.log.filter((l) => l.eventId === 'n.team_usa')) {
    if (entry.optionId === 'a' && entry.success)
      honours.push({ category: 'selection', id: 'olympic_gold', national: true });
    else if (entry.optionId !== 'b' && entry.optionId !== 'd') {
      honours.push({ category: 'selection', id: 'team_usa', national: true });
    }
  }
  if (state.flags.includes('fr_capped'))
    honours.push({ category: 'milestone', id: 'fr_capped', national: true });
  if (state.sponsors.signatureShoe) {
    honours.push({
      category: 'milestone',
      id: 'signature_shoe',
      season: state.sponsors.signatureShoe.season,
    });
  }
  // Ordre chronologique ; les honneurs sans saison (étoiles, sélections) restent en tête, dans l'ordre.
  return honours
    .map((h, i) => ({ h, i }))
    .sort((a, b) => (a.h.season ?? '').localeCompare(b.h.season ?? '') || a.i - b.i)
    .map(({ h }) => h);
}

/** Ligne du palmarès regroupé. */
export interface HonourGroup {
  id: string;
  category: HonourCategory;
  count: number;
  seasons: string[];
  /** Gagné en sélection nationale. */
  national?: boolean;
}

/** Palmarès regroupé : « 3 × Champion NBA (2040-41, 2042-43…) ». */
export function groupHonours(honours: readonly Honour[]): HonourGroup[] {
  const groups = new Map<string, HonourGroup>();
  for (const h of honours) {
    if (h.category === 'milestone') continue;
    const g = groups.get(h.id) ?? {
      id: h.id,
      category: h.category,
      count: 0,
      seasons: [],
      ...(h.national ? { national: true } : {}),
    };
    g.count += 1;
    if (h.season) g.seasons.push(h.season);
    groups.set(h.id, g);
  }
  const order: HonourCategory[] = ['title', 'award', 'selection'];
  return [...groups.values()].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
}
