import { createContext } from 'react';
import { CAST_COLORS } from './cast';

/** Couleurs du maillot porté par le joueur (personnalisation achetée en boutique). */
export const JerseyContext = createContext(CAST_COLORS.player);
