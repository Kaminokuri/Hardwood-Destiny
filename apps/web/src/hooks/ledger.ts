import type { GameState, LedgerEntry } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useEventText } from './useEventText';

/**
 * Raison lisible d'un mouvement d'argent : salaire, kiné, sponsors… ou l'événement concerné
 * (« Achat · Les dépenses d'un rookie », « Gain · Le camp d'été »).
 */
export function useLedgerLabel(state: GameState) {
  const { t, i18n } = useTranslation();
  const text = useEventText(state);
  return (entry: LedgerEntry): string => {
    const [kind, eventId] = entry.label.split(':');
    if (eventId) {
      const title = i18n.exists(`${eventId}.title`) ? text(`${eventId}.title`) : '';
      const reason = t(`finances.reasons.${kind}`);
      return title ? `${reason} · ${title}` : reason;
    }
    const key = `finances.labels.${entry.label}`;
    return i18n.exists(key) ? t(key) : t('finances.labels.other');
  };
}
