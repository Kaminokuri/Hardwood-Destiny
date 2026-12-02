import {
  type MomentBoard,
  teamAmbition,
  ageOn,
  seasonStartDate,
  currencyOf,
  euroLeague,
  leagueOf,
  worldOf,
  type AcademyOffer,
  type EuroOffer,
  type FreeAgencyOffer,
  type YouthClubChoice,
  type SponsorOffer,
  type GameState,
  type OptionView,
  type TurnView as EngineTurnView,
  FAMILY_SPIRITS,
  NATURE_AFFINITY,
  type CharacterTag,
} from '@hd/engine';
import type { TFunction } from 'i18next';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../components/TeamLogo';
import { ContractFacts } from '../components/ContractFacts';
import { ChoiceList, type ChoiceOption } from '../components/ChoiceList';
import { ProfileBars } from '../components/ProfileBars';
import { formatMoney, formatNumber } from '../lib/money';
import { useSchoolName } from '../hooks/useSchoolName';
import { brandName, names, teamDisplayName } from '@hd/data';
import { useCollegeName } from '../hooks/useCollegeName';
import { useEventText } from '../hooks/useEventText';
import { useNationalTeam } from '../hooks/national';
import { useClubName, useLeagueName } from '../hooks/useClubName';
import { formatDecimal } from '../lib/locale';

interface TurnViewProps {
  state: GameState;
  view: Extract<EngineTurnView, { kind: 'event' }>;
  onChoose: (optionId: string) => void;
}

interface Labels {
  club: (id: string | undefined) => string;
  league: (id: string | undefined) => string;
}

export function contextLine(
  state: GameState,
  schoolYear: string | undefined,
  t: TFunction,
  labels: Labels,
) {
  const date = state.clock.date ?? seasonStartDate(state.clock.season);
  const age = ageOn(state.player.identity.birthDate, date);
  const year = schoolYear ? t(`schoolYears.${schoolYear}`) : '';
  if ((state.phase === 'fr_youth' || state.phase === 'euro_pro') && state.europe) {
    const club = labels.club(state.europe.clubId);
    return state.season
      ? t('formation.context', {
          year,
          club,
          league: labels.league(state.season.league ?? euroLeague(state)),
          role: t(`roles.${state.season.role}`),
          age,
        })
      : t('formation.contextPreseason', { year, club, season: state.clock.season, age });
  }
  if (state.phase === 'draft') {
    return t('pro.draftContext', { year: state.clock.date?.slice(0, 4) ?? '', age });
  }
  if (state.phase === 'nba' && state.pro.contract) {
    const team = teamDisplayName(state.pro.contract.teamId);
    return state.season
      ? t('pro.nbaContext', { team, role: t(`roles.${state.season.role}`), age })
      : t('pro.nbaContextPreseason', { team, season: state.clock.season, age });
  }
  if (state.phase === 'g_league' && state.pro.gLeagueTeamId) {
    const team = teamDisplayName(state.pro.gLeagueTeamId);
    return state.season
      ? t('pro.gLeagueContext', { team, role: t(`roles.${state.season.role}`), age })
      : t('pro.gLeagueContextPreseason', { team, season: state.clock.season, age });
  }
  if (state.phase === 'ncaa' && state.college) {
    const id = state.college.teamId;
    const college = id.startsWith('generic.')
      ? t(`colleges.generic.${id.slice('generic.'.length)}`)
      : (names.colleges[id]?.name ?? id);
    return state.season
      ? t('ncaa.context', { year, college, role: t(`roles.${state.season.role}`), age })
      : t('ncaa.contextPreseason', { year, college, season: state.clock.season, age });
  }
  if (!state.season) return t('game.contextPreseason', { year, season: state.clock.season, age });
  return t('game.context', {
    year,
    level: t(`levels.${state.season.level}`),
    role: t(`roles.${state.season.role}`),
    age,
  });
}

/** Offre de free agency : équipe, salaire, durée, ambition — ou sortie de la NBA. */
function offerOption(
  id: OptionView['id'],
  offer: FreeAgencyOffer,
  t: TFunction,
  role?: OptionView['plannedRole'],
  outlook?: OptionView['outlook'],
): ChoiceOption<OptionView['id']> {
  if (!offer.contract) {
    const exit = offer.exit ?? 'overseas';
    return {
      id,
      prefix: id.toUpperCase(),
      title: t(`pro.exits.${exit}`),
      description: t(`pro.exitDetail.${exit}`),
    };
  }
  const { contract } = offer;
  // Carte de contrat (2.14) : salaire, durée, rôle prévu, ambition de l'équipe.
  return {
    id,
    prefix: id.toUpperCase(),
    title: teamDisplayName(contract.teamId),
    icon: <TeamLogo id={contract.teamId} label={teamDisplayName(contract.teamId)} size="sm" />,
    description: t(`pro.kinds.${contract.kind}`),
    extra: (
      <ContractFacts
        salary={contract.salary}
        currency="USD"
        years={contract.years}
        startSeason={contract.startSeason}
        role={role}
        outlook={outlook ?? teamAmbition(offer.teamStrength)}
        tags={contract.guaranteed ? [] : [{ label: t('contract.notGuaranteed'), tone: 'bad' }]}
      />
    ),
  };
}

/** Offre d'une marque : nom, catégorie, montant, durée, obligations — ou négociation. */
function sponsorOption(
  id: OptionView['id'],
  offer: SponsorOffer,
  t: TFunction,
): ChoiceOption<OptionView['id']> {
  if (!offer.contract) {
    return {
      id,
      prefix: id.toUpperCase(),
      title: t('sponsors.negotiate'),
      description: t('sponsors.negotiateDetail'),
    };
  }
  const { contract } = offer;
  return {
    id,
    prefix: id.toUpperCase(),
    title: `${brandName(contract.brandId)} · ${t(`sponsors.categories.${contract.category}`)}`,
    description: `${t('sponsors.offerDetail', {
      amount: formatMoney(contract.annual, contract.currency),
      count: contract.years,
    })} · ${t(`sponsors.obligations.${contract.obligations}`)}`,
    ...(contract.signature
      ? { badge: `${t('sponsors.signature')}`, badgeTone: 'favorable' as const }
      : contract.obligations === 'heavy'
        ? { badge: t('sponsors.obligations.heavy'), badgeTone: 'risky' as const }
        : {}),
  };
}

/** France, 14 ans : club de la saison (verrouillé si le niveau ne suffit pas). */
function youthClubOption(
  id: OptionView['id'],
  choice: YouthClubChoice,
  available: boolean,
  clubName: (id: string) => string,
  t: TFunction,
): ChoiceOption<OptionView['id']> {
  const named = choice.kind === 'top_club' || choice.kind === 'u15_elite';
  return {
    id,
    prefix: id.toUpperCase(),
    icon: <TeamLogo id={choice.clubId} label={clubName(choice.clubId)} size="sm" />,
    title: named
      ? `${t(`formation.kinds.${choice.kind}`)} · ${clubName(choice.clubId)}`
      : t(`formation.kinds.${choice.kind}`),
    description:
      choice.kind === 'home_club'
        ? `${clubName(choice.clubId)} · ${t(`formation.details.${choice.kind}`)}`
        : t(`formation.details.${choice.kind}`),
    disabled: !available,
    ...(available ? {} : { badge: t('formation.locked'), badgeTone: 'risky' as const }),
  };
}

/** France, 15 ans : une proposition du carrefour. */
function academyOption(
  id: OptionView['id'],
  offer: AcademyOffer,
  names: {
    clubName: (id: string | undefined) => string;
    schoolName: (school: NonNullable<AcademyOffer['school']>) => string;
  },
  t: TFunction,
): ChoiceOption<OptionView['id']> {
  const base = { id, prefix: id.toUpperCase() };
  switch (offer.kind) {
    case 'insep':
      return {
        ...base,
        title: t('formation.offers.insep'),
        icon: <TeamLogo id="eu.cfbb" label={t('formation.offers.insep')} size="sm" />,
        description: t('formation.offers.insepDetail'),
      };
    case 'academy':
      return {
        ...base,
        title: names.clubName(offer.clubId),
        icon: <TeamLogo id={offer.clubId} label={names.clubName(offer.clubId)} size="sm" />,
        description: t('formation.offers.academyDetail', {
          amount: formatMoney(offer.contract?.salary ?? 0, 'EUR'),
        }),
      };
    case 'prep_school':
      return {
        ...base,
        title: `${t('formation.offers.prep_school')} · ${offer.school ? names.schoolName(offer.school) : ''}`,
        description: t('formation.offers.prepDetail'),
      };
    case 'trials':
      return {
        ...base,
        title: t('formation.offers.trials'),
        description: t('formation.offers.trialsDetail'),
      };
    case 'stay':
      return {
        ...base,
        title: t('formation.offers.stay', { club: names.clubName(offer.clubId) }),
        icon: <TeamLogo id={offer.clubId} label={names.clubName(offer.clubId)} size="sm" />,
        description: t('formation.offers.stayDetail'),
      };
  }
}

/** Europe : une proposition de contrat (pro, stagiaire, bourse NCAA, amateur, prêt, rester). */
function euroOption(
  id: OptionView['id'],
  offer: EuroOffer,
  formationClubId: string | undefined,
  labels: {
    clubName: (id: string | undefined) => string;
    leagueName: (id: string | undefined) => string;
    collegeName: (id: string | undefined) => string;
    clubLeague: (id: string | undefined) => string | undefined;
  },
  t: TFunction,
  /** Proposition de prêt : « rester » veut dire se battre pour sa place. */
  loanContext = false,
): ChoiceOption<OptionView['id']> {
  const club = labels.clubName(offer.clubId);
  const logoId = offer.kind === 'ncaa' || offer.kind === 'nba' ? offer.teamId : offer.clubId;
  const base = {
    id,
    prefix: id.toUpperCase(),
    ...(offer.kind !== 'retire'
      ? { icon: <TeamLogo id={logoId} label={labels.clubName(logoId)} size="sm" /> }
      : {}),
  };
  const salary = formatMoney(offer.contract?.salary ?? 0, 'EUR');
  const formation =
    offer.clubId && offer.clubId === formationClubId
      ? { badge: t('formation.euro.formationClub'), badgeTone: 'favorable' as const }
      : {};
  switch (offer.kind) {
    case 'pro':
      return {
        ...base,
        title: club,
        description: t('formation.euro.proDetail', {
          amount: salary,
          count: offer.contract?.years ?? 1,
          league: labels.leagueName(labels.clubLeague(offer.clubId)),
        }),
        ...formation,
      };
    case 'stagiaire':
      return {
        ...base,
        title: club,
        description: t('formation.euro.stagiaireDetail', { amount: salary }),
        ...formation,
      };
    case 'ncaa':
      return {
        ...base,
        title: offer.teamId
          ? `${t('formation.euro.ncaaTitle')} · ${labels.collegeName(offer.teamId)}`
          : t('formation.euro.ncaaTitle'),
        description: t(`colleges.tiers.${offer.tier ?? 'low_major'}`),
      };
    case 'amateur':
      return {
        ...base,
        title: club,
        description: t('formation.euro.amateurDetail', {
          league: labels.leagueName(`fr.${offer.level ?? 'nm2'}`),
        }),
      };
    case 'nba':
      return {
        ...base,
        title: labels.clubName(offer.teamId),
        description: t('formation.euro.nbaDetail'),
        badge: 'NBA',
        badgeTone: 'favorable',
      };
    case 'loan':
      return {
        ...base,
        title: t('formation.euro.loanTitle', { club }),
        description: t('formation.euro.loanDetail', {
          league: labels.leagueName(labels.clubLeague(offer.clubId)),
        }),
        badge: t('formation.euro.loanBadge'),
        badgeTone: 'favorable',
      };
    case 'retire':
      return {
        ...base,
        title: t('formation.euro.retire'),
        description: t('formation.euro.retireDetail'),
      };
    case 'stay':
      if (loanContext) {
        return {
          ...base,
          title: t('formation.euro.stayLoan', { club }),
          description: t('formation.euro.stayLoanDetail'),
        };
      }
      return offer.level === 'espoirs'
        ? {
            ...base,
            title: t('formation.euro.stayEspoirs', { club }),
            description: t('formation.euro.stayEspoirsDetail'),
          }
        : {
            ...base,
            title: t('formation.euro.stayPro', { club }),
            description: t('formation.euro.proDetail', {
              amount: salary,
              count: offer.contract?.years ?? 1,
              league: labels.leagueName(labels.clubLeague(offer.clubId)),
            }),
          };
  }
}

/** Écran « CHOIX n » : bandeau, contexte, scène, narration et options A–D. */
/** Carte du mercato (2.8) : le rôle prévu dans l'équipe, sous l'offre. */
function withRole(
  option: ChoiceOption<OptionView['id']>,
  role: OptionView['plannedRole'],
): ChoiceOption<OptionView['id']> {
  if (!role) return option;
  return {
    ...option,
    extra: (
      <>
        {option.extra}
        <PlannedRole role={role} />
      </>
    ),
  };
}

function PlannedRole({ role }: { role: NonNullable<OptionView['plannedRole']> }) {
  const { t } = useTranslation();
  return (
    <span className={`planned-role role-${role}`}>
      {t('sequel.plannedRole', { role: t(`roles.${role}`) })}
    </span>
  );
}

/** Tableau d'affichage d'un moment décisif : le score, le temps restant, l'enjeu. */
function MomentBoardView({ board }: { board: MomentBoard }) {
  const { t } = useTranslation();
  const time = `0:${String(board.seconds).padStart(2, '0')}`;
  return (
    <div className="moment-board">
      <span className="moment-label">{t('moment.title')}</span>
      <div className="moment-score">
        <span className="moment-side">
          <small>{t('moment.us')}</small>
          <strong>{board.team}</strong>
        </span>
        <span className="moment-clock">{time}</span>
        <span className="moment-side">
          <small>{t('moment.them')}</small>
          <strong>{board.opponent}</strong>
        </span>
      </div>
      <span className="moment-stakes">
        {t(`moment.kinds.${board.kind}`)} · {t(`moment.stakes.${board.stakes}`)}
      </span>
    </div>
  );
}

export function TurnView({ state, view, onChoose }: TurnViewProps) {
  const { t, i18n } = useTranslation();
  const nationalTeam = useNationalTeam(state);
  const text = useEventText(state);
  const schoolName = useSchoolName(state);
  const collegeName = useCollegeName();
  const clubName = useClubName();
  const leagueName = useLeagueName();
  const { event } = view;
  // Carrefour des 15 ans sans aucune proposition : le texte d'introduction change.
  const quiet =
    event.dynamic === 'academy_offers' &&
    !view.options.some((o) => o.academyOffer && !['trials', 'stay'].includes(o.academyOffer.kind));

  // Raccourcis clavier : A-D choisissent directement l'option correspondante.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const option = view.options.find((o) => o.id === e.key.toLowerCase() && o.available);
      if (option) onChoose(option.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view.options, onChoose]);
  const age = ageOn(
    state.player.identity.birthDate,
    state.clock.date ?? seasonStartDate(state.clock.season),
  );

  // Moment décisif (2.8) : tableau d'affichage au-dessus du récit.
  const board = event.moment ? state.pending?.moment : undefined;

  // Convocation en sélection : l'événement propose de disputer le tournoi de l'été.
  const convocation = event.options.some((o) => o.effects.some((e) => 'nationalTeam' in e));

  return (
    <section className={`turn turn-card ${board ? 'is-moment' : ''}`}>
      {board && <MomentBoardView board={board} />}
      {state.pending?.sequelOf && (
        <p className="sequel-line">
          {t('sequel.of', { title: text(`${state.pending.sequelOf}.title`) })}
        </p>
      )}
      <header className="turn-header">
        {text(`${event.id}.title`)} · {t('card.ageShort', { age })}
      </header>
      <p className="context-line">
        {contextLine(state, view.step.schoolYear, t, { club: clubName, league: leagueName })}
      </p>
      {state.season?.objective && !state.season.playoffs && (
        <p className="objective-line">
          {t('objectives.title')} :{' '}
          {t(`objectives.${state.season.objective.kind}`, {
            target: formatDecimal(state.season.objective.target, 1, 0),
          })}
        </p>
      )}
      {convocation && state.international?.invite && (
        <p className="convocation-banner">
          {t('international.convocation', { team: nationalTeam })} ·{' '}
          {t(`international.tournaments.${state.international.invite.id}`)}{' '}
          {state.international.invite.year}
        </p>
      )}
      <p className="turn-text">
        {quiet
          ? text(`${event.id}.textQuiet`)
          : i18n.exists(`events:${event.id}.variants.${view.step.schoolYear}`)
            ? text(`${event.id}.variants.${view.step.schoolYear}`)
            : text(`${event.id}.text`)}
      </p>
      {event.dynamic === 'free_agency' && !view.options.some((o) => o.offer?.contract) && (
        <p className="notice notice-error">{t('pro.noOffer')}</p>
      )}
      <ChoiceList
        value={undefined}
        onChange={onChoose}
        options={view.options.map((o): ChoiceOption<OptionView['id']> => {
          if (o.school) {
            return {
              id: o.id,
              prefix: o.id.toUpperCase(),
              title: schoolName(o.school),
              description: [
                t(`schools.types.${o.school.type}`),
                o.school.tuition === 0
                  ? t('schools.free')
                  : o.scholarship
                    ? `${t('schools.scholarship')} (${t('schools.tuition', { amount: formatNumber(o.school.tuition) })})`
                    : t('schools.tuition', { amount: formatNumber(o.school.tuition) }),
              ].join(' · '),
              extra: <ProfileBars profile={o.school.profile} />,
              disabled: !o.available,
              badge:
                o.locked === 'tuition'
                  ? t('schools.lockedTuition')
                  : o.locked
                    ? t('schools.locked')
                    : undefined,
              badgeTone: o.locked ? 'risky' : undefined,
            };
          }
          if (o.commit) {
            const college = o.commitTeam ? (names.colleges[o.commitTeam] ?? undefined) : undefined;
            return {
              id: o.id,
              prefix: o.id.toUpperCase(),
              title: college ? collegeName(o.commitTeam) : t(`tiers.${o.commit}`),
              ...(college
                ? {
                    icon: (
                      <TeamLogo id={o.commitTeam} label={collegeName(o.commitTeam)} size="sm" />
                    ),
                  }
                : {}),
              description: college ? `${college.mascot} · ${t(`tiers.${o.commit}`)}` : undefined,
            };
          }
          if (o.offer) return offerOption(o.id, o.offer, t, o.plannedRole, o.outlook);
          if (o.nature) {
            // Nature (2.12) : ce qu'elle sert, ce qu'elle coûte.
            const { favors, costs } = NATURE_AFFINITY[o.nature];
            const words = (families: CharacterTag[]) =>
              families.flatMap((f) => FAMILY_SPIRITS[f].map((w) => t(`spirits.${w}`))).join(', ');
            return {
              id: o.id,
              prefix: o.id.toUpperCase(),
              title: t(`natures.${o.nature}.name`),
              description: t(`natures.${o.nature}.pitch`),
              extra: (
                <span className="nature-lines">
                  <span className="nature-favors">
                    {t('natures.favors', { list: words(favors) })}
                  </span>
                  <span className="nature-costs">{t('natures.costs', { list: words(costs) })}</span>
                </span>
              ),
            };
          }
          if (o.playStyle) {
            // Identité de jeu : la première proposition est celle qui colle le mieux au profil.
            return {
              id: o.id,
              prefix: o.id.toUpperCase(),
              title: t(`personality.styles.${o.playStyle}.name`),
              description: t(`personality.styles.${o.playStyle}.describe`),
              ...(o.id === 'a'
                ? { badge: t('personality.styleFit'), badgeTone: 'favorable' as const }
                : {}),
            };
          }
          if (o.youthClub) return youthClubOption(o.id, o.youthClub, o.available, clubName, t);
          if (o.euroOffer) {
            const offer = o.euroOffer;
            const loan = view.event.dynamic === 'loan_offers';
            const clubLeague = (id: string | undefined) =>
              id ? leagueOf(worldOf(state), id) : undefined;
            const option = euroOption(
              o.id,
              offer,
              state.europe?.formationClubId,
              { clubName, leagueName, collegeName, clubLeague },
              t,
              loan,
            );
            // Carte de contrat (2.14) : contrat pro, convention stagiaire ou prolongation.
            const contract = offer.contract;
            const withContract =
              contract &&
              (offer.kind === 'pro' ||
                offer.kind === 'stagiaire' ||
                (offer.kind === 'stay' && offer.level !== 'espoirs' && !loan));
            if (!withContract) return withRole(option, o.plannedRole);
            const tags: { label: string; tone?: 'good' | 'bad' }[] = [];
            if (offer.clubId && offer.clubId === state.europe?.formationClubId)
              tags.push({ label: t('formation.euro.formationClub'), tone: 'good' });
            if (contract.nbaOut) tags.push({ label: t('contract.nbaOut'), tone: 'good' });
            else if (contract.buyout)
              tags.push({
                label: t('contract.buyout', { amount: formatMoney(contract.buyout, 'EUR') }),
              });
            return {
              ...option,
              badge: undefined,
              badgeTone: undefined,
              description: leagueName(clubLeague(offer.clubId)),
              extra: (
                <ContractFacts
                  salary={contract.salary}
                  currency="EUR"
                  years={contract.years}
                  startSeason={contract.startSeason}
                  role={o.plannedRole}
                  outlook={o.outlook}
                  tags={tags}
                />
              ),
            };
          }
          if (o.academyOffer) {
            return academyOption(o.id, o.academyOffer, { clubName, schoolName }, t);
          }
          if (o.sponsorOffer) return sponsorOption(o.id, o.sponsorOffer, t);
          if (view.event.dynamic === 'transfer_portal') {
            return o.transfer
              ? {
                  id: o.id,
                  prefix: o.id.toUpperCase(),
                  title: collegeName(o.transfer.teamId),
                  icon: (
                    <TeamLogo
                      id={o.transfer.teamId}
                      label={collegeName(o.transfer.teamId)}
                      size="sm"
                    />
                  ),
                  description: t(`colleges.tiers.${o.transfer.tier}`),
                  extra: <ProfileBars profile={o.transfer.profile} />,
                }
              : {
                  id: o.id,
                  prefix: o.id.toUpperCase(),
                  title: t('colleges.stay', { college: collegeName(state.college?.teamId) }),
                };
          }
          return {
            id: o.id,
            prefix: o.id.toUpperCase(),
            title: text(`${event.id}.options.${o.id}.label`),
            disabled: !o.available,
            // Esprit du choix (2.12) : seulement quand il sert ou dessert la nature du joueur.
            ...(o.spirit
              ? { tag: { id: `spirit-${o.spirit.stance}`, label: t(`spirits.${o.spirit.word}`) } }
              : {}),
            ...(o.followUp ? { sequel: t('sequel.badge') } : {}),
            badge: !o.available ? t('game.unavailable') : undefined,
            ...(o.cost
              ? {
                  badge: formatMoney(o.cost, currencyOf(state.finances)),
                  badgeTone: state.finances.cash >= o.cost ? undefined : ('risky' as const),
                }
              : {}),
            ...(o.exhausted && o.available
              ? { badge: `${t('game.exhausted')}`, badgeTone: 'risky' as const }
              : {}),
          };
        })}
      />
    </section>
  );
}
