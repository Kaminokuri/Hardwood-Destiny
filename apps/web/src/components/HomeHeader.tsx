import { PUBLISHED_LANGUAGES } from '@hd/content';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { rememberLanguage } from '../lib/language';
import { flagEmoji } from '../lib/flags';

/** Drapeau de chaque langue (les drapeaux sont les seuls emojis du jeu). */
const LANGUAGE_FLAG: Record<string, string> = { fr: 'FR', en: 'GB' };

interface HomeHeaderProps {
  /** Lignes du panneau de profil : libellé, détail éventuel, action. */
  entries: { id: string; label: string; detail?: string; onClick: () => void }[];
}

/**
 * Barre du haut de l'accueil : la langue à gauche (dès qu'une deuxième langue est proposée), le
 * profil à droite, qui ouvre un panneau vers le vestiaire, les badges, les quêtes et la boutique.
 */
export function HomeHeader({ entries }: HomeHeaderProps) {
  const { t, i18n } = useTranslation();
  const [panel, setPanel] = useState(false);
  const [languages, setLanguages] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);

  // Échap ferme ce qui est ouvert ; un clic à côté referme le choix de la langue.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPanel(false);
      setLanguages(false);
    };
    const onClick = (e: MouseEvent) => {
      if (!languageRef.current?.contains(e.target as Node)) setLanguages(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, []);

  const choose = (language: string) => {
    void i18n.changeLanguage(language);
    rememberLanguage(language);
    setLanguages(false);
  };
  const current = i18n.resolvedLanguage ?? i18n.language;

  return (
    <header className="home-header">
      <div className="home-header-side" ref={languageRef}>
        {PUBLISHED_LANGUAGES.length > 1 && (
          <>
            <button
              type="button"
              className="header-pill"
              aria-haspopup="listbox"
              aria-expanded={languages}
              aria-label={t('header.language')}
              onClick={() => setLanguages((open) => !open)}
            >
              <GlobeIcon />
              {current.toUpperCase()}
            </button>
            {languages && (
              <ul className="language-menu" role="listbox" aria-label={t('header.language')}>
                {PUBLISHED_LANGUAGES.map((language) => (
                  <li key={language}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={language === current}
                      className={language === current ? 'is-current' : ''}
                      onClick={() => choose(language)}
                    >
                      <span aria-hidden="true">{flagEmoji(LANGUAGE_FLAG[language] ?? 'FR')}</span>
                      {t(`header.languages.${language}`)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <div className="home-header-side is-end">
        <button
          type="button"
          className="header-round"
          aria-label={t('header.profile')}
          aria-haspopup="dialog"
          onClick={() => setPanel(true)}
        >
          <MenuIcon />
        </button>
      </div>

      {panel && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setPanel(false)}>
          <div
            className="profile-panel"
            role="dialog"
            aria-modal="true"
            aria-label={t('header.profile')}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="button button-ghost back-button"
              onClick={() => setPanel(false)}
              autoFocus
            >
              ← {t('home.back')}
            </button>
            <p className="profile-panel-intro">{t('header.intro')}</p>
            <ul className="profile-panel-list">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="profile-panel-entry"
                    onClick={() => {
                      setPanel(false);
                      entry.onClick();
                    }}
                  >
                    {entry.label}
                  </button>
                  {entry.detail && <small>{entry.detail}</small>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
