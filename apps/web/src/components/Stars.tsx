import { useTranslation } from 'react-i18next';

/** Étoiles du recrutement : ★★★☆☆. */
export function Stars({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <span
      className="stars"
      aria-label={count > 0 ? t('recruiting.stars', { count }) : t('recruiting.unranked')}
    >
      {'★'.repeat(count)}
      <span className="stars-empty">{'★'.repeat(5 - count)}</span>
    </span>
  );
}
