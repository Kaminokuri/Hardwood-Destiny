import { useTranslation } from 'react-i18next';

/**
 * En-tête des pages du profil (2.11.3) : retour à gauche, puis l'emoji, le titre et le sous-titre
 * au centre, comme les étapes de la création.
 */
export function PageHeader({
  emoji,
  title,
  subtitle,
  onBack,
  backLabel,
}: {
  emoji?: string;
  title: string;
  subtitle?: string;
  onBack: () => void;
  backLabel?: string;
}) {
  const { t } = useTranslation();
  return (
    <header className="page-header">
      <button type="button" className="button button-ghost page-header-back" onClick={onBack}>
        ← {backLabel ?? t('home.back')}
      </button>
      <div className="page-header-titles">
        <h2 className="page-header-title">
          {emoji && (
            <span className="page-header-emoji" aria-hidden="true">
              {emoji}
            </span>
          )}
          {title}
        </h2>
        {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
      </div>
    </header>
  );
}
