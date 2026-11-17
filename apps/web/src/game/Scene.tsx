import type { SceneDescriptor } from '@hd/engine';
import { PlayerFigure } from '../components/PlayerFigure';
import { CAST_COLORS } from '../theme/cast';
import { useNationText } from '../hooks/nationText';

/**
 * Contrat d'un rendu de scène : il reçoit un descripteur produit par le moteur. Le rendu 2D
 * ci-dessous et le futur rendu 3D sont deux implémentations interchangeables.
 */
export type SceneRenderer = (props: { scene: SceneDescriptor }) => React.ReactElement;

/** Rendu 2D : un décor selon le lieu, et les silhouettes des personnages. */
export const Scene2D: SceneRenderer = ({ scene }) => {
  const nt = useNationText(scene.nation);
  return (
    <div className={`scene scene-${scene.location} mood-${scene.mood}`}>
      <div className="scene-cast">
        {scene.actors.map((actor) => {
          // Le joueur porte son maillot (boutique) ; les autres personnages, leur tenue.
          const colors = actor.role === 'player' ? undefined : CAST_COLORS[actor.role];
          return (
            <figure key={actor.role} className="scene-actor">
              <PlayerFigure
                heightCm={actor.heightCm}
                weightKg={actor.weightKg}
                jerseyColor={colors?.jersey}
                trimColor={colors?.trim}
              />
              <figcaption>{actor.name ?? nt(`cast.${actor.role}`)}</figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
};

/** Rendu de scène utilisé par le jeu (à remplacer par le rendu 3D le moment venu). */
export const Scene = Scene2D;
