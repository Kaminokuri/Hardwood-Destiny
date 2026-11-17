import {
  careerEpilogue,
  careerHonours,
  careerScore,
  careerYears,
  duelSetup,
  groupHonours,
  type GameState,
} from '@hd/engine';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHonourLabel } from '../components/PalmaresPanel';
import { perGame } from '../lib/stats';
import { formatNumber } from '../lib/money';
import { SITE_URL, duelUrl } from './duelLink';
import { renderShareCard, type ShareCardData } from './shareCard';

/** Prestige d'un honneur, pour choisir les faits marquants de la carte. */
const PRESTIGE: [RegExp, number][] = [
  // Titres plus modestes d'abord : ils ressemblent aux grands titres (« …_champion »).
  [/^leaders_cup|^state_champion$|^conference_champion$/, 30],
  [/^nba_champion$|^olympics_gold$/, 100],
  [/^mvp$|^finals_mvp$|^world_cup_gold$|^euroleague_champion$/, 95],
  [/^eurobasket_gold$|^olympics_(silver|bronze)$|_final_four_mvp$/, 90],
  [/^league_title:(?!fr\.(elite2|nm|u|espoirs))|^euro_mvp|^all_nba$|^dpoy$|^world_cup_/, 85],
  [/^eurobasket_|^ncaa_champion$|^all_star$|^roy$|_champion$/, 75],
  [/^euro_(all_league|dpoy|all_star)|^all_star_mvp$|_contest$|^sixth_man$|_finals_mvp$/, 60],
  [/^u\d+_.*_gold$|^g_league_champion$|^league_title:fr\.elite2/, 45],
  [/^euro_young|^u\d+_|^leaders_cup|^conference_champion$|^league_title:/, 30],
];
function prestige(id: string): number {
  return PRESTIGE.find(([re]) => re.test(id))?.[1] ?? 20;
}

/** Contenu de la carte, du texte et du lien de partage d'une carrière terminée. */
export function useShareContent(state: GameState) {
  const { t } = useTranslation();
  const honourLabel = useHonourLabel();
  return useMemo(() => {
    const { identity, position } = state.player;
    const epilogue = careerEpilogue(state);
    const score = careerScore(state).total;
    const groups = groupHonours(careerHonours(state));
    const titles = groups.filter((g) => g.category === 'title' && !g.national);
    const awards = groups.filter((g) => g.category === 'award' && !g.national);
    const medals = groups.filter((g) => g.national && g.category === 'title');
    const count = (list: typeof groups) => list.reduce((sum, g) => sum + g.count, 0);
    const euroSeasons = state.career.seasons.filter(
      (s) => s.phase === 'euro_pro' && s.rank !== undefined,
    ).length;
    const line = epilogue.nbaTotals;
    const stats: [string, string][] =
      epilogue.nbaSeasons > 0
        ? [
            [t('share.stats.nbaSeasons'), String(epilogue.nbaSeasons)],
            [t('share.stats.nbaPoints'), formatNumber(line.pts)],
            [t('share.stats.average'), `${perGame(line, 'pts')} ${t('stats.pts')}`],
            [t('share.stats.titles'), String(count(titles))],
          ]
        : [
            [t('share.stats.euroSeasons'), String(euroSeasons)],
            [t('share.stats.titles'), String(count(titles))],
            [t('share.stats.awards'), String(count(awards))],
            [t('share.stats.medals'), String(count(medals))],
          ];
    // Faits marquants : les plus prestigieux d'abord (titre NBA, EuroLeague, MVP, or olympique…).
    const highlights = [...medals, ...titles, ...awards]
      .sort((a, b) => prestige(b.id) - prestige(a.id))
      .slice(0, 4)
      .map((g) => `${g.count > 1 ? `${g.count} × ` : ''}${honourLabel(g.id)}`);
    const name = `${identity.firstName} ${identity.lastName}`;
    const legacy = t(`end.legacy.${epilogue.legacy}`);
    // Défi du jour : tout le monde a déjà le même départ ; sinon, un lien de défi.
    const daily = !!state.meta.challenge;
    const url = daily
      ? SITE_URL
      : duelUrl({
          setup: duelSetup(state),
          seed: state.rng.seed,
          duel: { from: name, score, legacy: epilogue.legacy },
        });
    const card: ShareCardData = {
      title: 'HARDWOOD DESTINY',
      kicker: t('share.kicker'),
      firstName: identity.firstName,
      lastName: identity.lastName,
      subtitle: `${t(`geo:countries.${identity.nationality}`)} · ${t(`positions.${position.primary}.short`)} · ${careerYears(state).replace('-', '–')}`,
      legacy,
      stats,
      highlights,
      score: String(score),
      scoreLabel: t('share.points'),
      footer: t(daily ? 'share.footerDaily' : 'share.footerDuel'),
      url: SITE_URL.replace(/^https?:\/\//, ''),
    };
    const text = t(daily ? 'share.textDaily' : 'share.text', { name, legacy, score, url });
    return { card, text, url, daily, name };
  }, [state, t, honourLabel]);
}

/**
 * Partage en fin de carrière : la carte image (aperçu, partage depuis le téléphone ou
 * téléchargement), un texte prêt à coller et le lien de défi pour les amis.
 */
export function SharePanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const { card, text, url, daily, name } = useShareContent(state);
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [copied, setCopied] = useState<'link' | 'text' | null>(null);

  // La carte n'est redessinée que si son contenu change (et non à chaque rendu).
  const cardKey = JSON.stringify(card);
  useEffect(() => {
    let revoked: string | undefined;
    let cancelled = false;
    renderShareCard(JSON.parse(cardKey) as ShareCardData)
      .then((blob) => {
        if (cancelled) return;
        revoked = URL.createObjectURL(blob);
        setImage({ blob, url: revoked });
      })
      .catch(() => setImage(null));
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [cardKey]);

  const fileName = `hardwood-destiny-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  const file = image ? new File([image.blob], fileName, { type: 'image/png' }) : undefined;
  const canShareFile = !!file && !!navigator.canShare?.({ files: [file] });

  const share = async () => {
    try {
      if (file && canShareFile) await navigator.share({ files: [file], text, title: card.title });
      else await navigator.share({ text, url, title: card.title });
    } catch {
      // Partage annulé par le joueur : rien à faire.
    }
  };
  const copy = async (what: 'link' | 'text') => {
    try {
      await navigator.clipboard.writeText(what === 'link' ? url : text);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <section className="panel share-panel">
      <h3 className="season-summary-title">{t('share.title')}</h3>
      <p className="caption">{t(daily ? 'share.introDaily' : 'share.intro')}</p>
      {image ? (
        <img className="share-preview" src={image.url} alt={t('share.previewAlt', { name })} />
      ) : (
        <p className="notice">{t('share.rendering')}</p>
      )}
      <div className="share-actions">
        {'share' in navigator && (
          <button className="button" onClick={() => void share()}>
            📤 {t('share.share')}
          </button>
        )}
        {image && (
          <a className="button button-ghost" href={image.url} download={fileName}>
            🖼️ {t('share.download')}
          </a>
        )}
        <button className="button button-ghost" onClick={() => void copy('link')}>
          🔗{' '}
          {copied === 'link' ? t('share.copied') : t(daily ? 'share.copySite' : 'share.copyLink')}
        </button>
        <button className="button button-ghost" onClick={() => void copy('text')}>
          📝 {copied === 'text' ? t('share.copied') : t('share.copyText')}
        </button>
      </div>
    </section>
  );
}
