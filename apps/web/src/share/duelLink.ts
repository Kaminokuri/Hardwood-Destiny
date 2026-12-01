import {
  DuelSchema,
  PlayerSetupSchema,
  legacyCreation,
  legacyEntourage,
  type Duel,
  type LegacyIdentity,
  type PlayerSetup,
} from '@hd/engine';

/** Adresse publique du jeu, utilisée sur la carte de partage et dans les liens de défi. */
export const SITE_URL = 'https://hardwood-destiny.matheo-fauvel.fr';

/** Paramètre d'adresse qui porte un défi : « ?defi=… ». */
export const DUEL_PARAM = 'defi';

/** Défi reçu : le joueur à rejouer, sa graine et le score à battre. */
export interface DuelInvite {
  setup: PlayerSetup;
  seed: string;
  duel: Duel;
}

const toBase64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (code: string) => {
  const base64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

/** Code compact d'un défi (version 2, depuis la 2.4 : parcours, adolescence, entourage, rêve). */
export function encodeDuel({ setup, seed, duel }: DuelInvite): string {
  const { identity } = setup;
  return toBase64Url(
    JSON.stringify({
      v: 2,
      s: seed,
      n: setup.nationality,
      p: setup.position,
      o: setup.origin,
      a: setup.adolescence,
      e: setup.entourage,
      ...(setup.dream ? { d: setup.dream } : {}),
      f: identity.firstName,
      ln: identity.lastName,
      r: identity.birthPlace.region,
      c: identity.birthPlace.cityId,
      h: identity.hand,
      from: duel.from,
      pts: duel.score,
      ...(duel.legacy ? { lg: duel.legacy } : {}),
    }),
  );
}

/** Lit un code de défi ; renvoie `undefined` s'il est invalide ou abîmé. */
export function decodeDuel(code: string): DuelInvite | undefined {
  try {
    const raw = JSON.parse(fromBase64Url(code)) as Record<string, unknown>;
    if ((raw.v !== 1 && raw.v !== 2) || typeof raw.s !== 'string' || raw.s.length > 40)
      return undefined;
    // Lien d'avant la 2.4 (version 1) : les anciens choix sont traduits, sans rêve de gosse.
    const creation =
      raw.v === 1
        ? {
            ...legacyCreation({
              background: raw.b as LegacyIdentity['background'],
              lifestyle: String(raw.l),
              entourage: String(raw.e),
            }),
            entourage: legacyEntourage(String(raw.e)),
          }
        : {
            origin: raw.o,
            adolescence: raw.a,
            entourage: raw.e,
            ...(raw.d ? { dream: raw.d } : {}),
          };
    const setup = PlayerSetupSchema.safeParse({
      nationality: raw.n,
      position: raw.p,
      ...creation,
      identity: {
        firstName: raw.f,
        lastName: raw.ln,
        birthPlace: { region: raw.r, cityId: raw.c },
        hand: raw.h,
      },
    });
    const duel = DuelSchema.safeParse({
      from: raw.from,
      score: raw.pts,
      ...(raw.lg ? { legacy: raw.lg } : {}),
    });
    if (!setup.success || !duel.success) return undefined;
    return { setup: setup.data, seed: raw.s, duel: duel.data };
  } catch {
    return undefined;
  }
}

/** Lien complet d'un défi. */
export function duelUrl(invite: DuelInvite): string {
  return `${SITE_URL}/?${DUEL_PARAM}=${encodeDuel(invite)}`;
}

/**
 * Défi présent dans l'adresse de la page (puis retiré de l'adresse) : le défi, « invalid » si le
 * lien est abîmé, `undefined` sans défi.
 */
export function readDuelFromLocation(): DuelInvite | 'invalid' | undefined {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get(DUEL_PARAM);
    if (!code) return undefined;
    params.delete(DUEL_PARAM);
    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    );
    return decodeDuel(code) ?? 'invalid';
  } catch {
    return undefined;
  }
}

const PENDING_KEY = 'hd:duel-invite';

/** Défi reçu mais pas encore lancé : gardé dans le navigateur pour survivre à un rechargement. */
export function savePendingDuel(invite: DuelInvite | undefined): void {
  try {
    if (invite) localStorage.setItem(PENDING_KEY, encodeDuel(invite));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    // Stockage indisponible (navigation privée) : le défi reste en mémoire pour cette visite.
  }
}

export function loadPendingDuel(): DuelInvite | undefined {
  try {
    const code = localStorage.getItem(PENDING_KEY);
    return code ? decodeDuel(code) : undefined;
  } catch {
    return undefined;
  }
}
