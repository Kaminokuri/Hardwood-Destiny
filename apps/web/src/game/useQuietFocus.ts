import { useEffect, useRef } from 'react';

/**
 * Donne le focus à un élément dès son affichage (valider au clavier avec Entrée) sans faire
 * défiler la page jusqu'à lui : `autoFocus` ramenait la page en bas, sur le bouton « Continuer ».
 */
export function useQuietFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}
