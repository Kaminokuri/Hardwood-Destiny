import { rawContent } from '@hd/content';
import { ContentPackSchema } from '@hd/engine';

/** Contenu narratif validé une fois au démarrage : une erreur de contenu est détectée immédiatement. */
export const content = ContentPackSchema.parse(rawContent);
