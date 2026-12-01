import { useTranslation } from 'react-i18next';

export function DiceButton({ onClick, label }: { onClick: () => void; label?: string }) {
  const { t } = useTranslation();
  const text = label ?? t('creation.dice');
  return (
    <button type="button" className="dice" onClick={onClick} title={text} aria-label={text}>
      <span>{text}</span>
    </button>
  );
}
