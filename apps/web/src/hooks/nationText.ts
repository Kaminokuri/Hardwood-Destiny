import { useTranslation } from 'react-i18next';

/**
 * Traduction adaptée à la nation du joueur : `byNation.<nation>.<clé>` si elle existe (un éducateur
 * de quartier plutôt qu'un coach AAU pour un Français), sinon la clé commune.
 */
export function useNationText(nation: string) {
  const { t, i18n } = useTranslation();
  return (key: string, options?: Record<string, unknown>): string => {
    const specific = `byNation.${nation}.${key}`;
    return i18n.exists(specific) ? t(specific, options) : t(key, options);
  };
}

/** Nom d'une région de naissance (État américain, région française…). */
export function useRegionName() {
  const { t } = useTranslation();
  return (nation: string, code: string): string =>
    t(nation === 'FR' ? `geo:frRegions.${code}` : `geo:usStates.${code}`);
}
