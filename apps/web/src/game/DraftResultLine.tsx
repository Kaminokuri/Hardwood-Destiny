import { teamDisplayName } from '@hd/data';
import type { DraftResult } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/** « 1er tour, 7e choix · Boston Celtics » ou « Non drafté ». */
export function DraftResultLine({ draft }: { draft: DraftResult | { undrafted: true } }) {
  const { t } = useTranslation();
  if ('undrafted' in draft) return <>{t('pro.undrafted')}</>;
  const team = teamDisplayName(draft.teamId);
  if (draft.pick === 1) return <>{t('pro.draftResultFirst', { team })}</>;
  return (
    <>
      {t('pro.draftResult', {
        round: t(draft.round === 1 ? 'pro.round1' : 'pro.round2'),
        pick: draft.pick,
        team,
      })}
    </>
  );
}
