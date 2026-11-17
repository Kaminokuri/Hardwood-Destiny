const NBSP = '\u00a0';
const NNBSP = '\u202f';

/**
 * Espaces insécables de la typographie française : avant « : ; ! ? », à l'intérieur des guillemets
 * et entre un nombre et son unité (« 6 h », « 500 $ »), pour éviter les retours à la ligne disgracieux.
 */
export function frenchTypography(text: string): string {
  return text
    .replace(/ ([:;!?»])/g, `${NNBSP}$1`)
    .replace(/« /g, `«${NNBSP}`)
    .replace(/(\d) (h|km|kg|cm|\$|%)(?=[\s.,;:!?]|$)/g, `$1${NBSP}$2`)
    .replace(/(\d) (\d{3})/g, `$1${NNBSP}$2`);
}
