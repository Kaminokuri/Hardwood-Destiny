import content from '../generated/content.json';
import locales from '../generated/locales.json';

export const DEFAULT_LANGUAGE = 'fr';

/** Ressources de traduction, au format i18next : { langue: { espaceDeNoms: { clé: texte } } }. */
export const resources = locales;

export type Language = keyof typeof locales;
export const languages = Object.keys(locales) as Language[];

/**
 * Langues proposées aux joueurs. Une langue n'y entre qu'une fois entièrement traduite (les tests
 * vérifient qu'elle a toutes les clés du français) : rien d'inachevé n'est montré.
 */
export const PUBLISHED_LANGUAGES: readonly string[] = ['fr', 'en'];

/**
 * Contenu narratif brut (calendrier + événements). Il est validé par le moteur
 * (`ContentPackSchema`) au démarrage et par les tests du paquet.
 */
export const rawContent: unknown = content;
