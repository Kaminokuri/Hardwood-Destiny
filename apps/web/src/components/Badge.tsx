interface BadgeProps {
  /** Partie colorée à gauche, ex. « CHOIX 07 ». */
  label: string;
  /** Titre à droite, ex. « PREMIER SNAP EN VARSITY ». */
  title: string;
}

/** Bandeau d'en-tête façon vidéo de référence : étiquette rouge + titre sur fond blanc. */
export function Badge({ label, title }: BadgeProps) {
  return (
    <div className="badge">
      <span className="badge-label">{label}</span>
      <span className="badge-title">{title}</span>
    </div>
  );
}
