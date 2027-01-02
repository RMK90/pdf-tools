import type { PageNotice } from './pages.ts';
import { useLanguage } from './text.tsx';

/** What became of the pages, for people who do not see it. */
export function PageNoticeText({ change, isRemoval }: { change: PageNotice; isRemoval: boolean }) {
  const { t } = useLanguage();
  switch (change.type) {
    case 'chosen': {
      const { page, isChosen } = change;
      if (isRemoval) return <>{t(isChosen ? 'pages.marked' : 'pages.unmarked', { page })}</>;
      const count = t('pages.chosenCount', { count: change.count });
      return <>{`${t(isChosen ? 'pages.chosen' : 'pages.unchosen', { page })} ${count}`}</>;
    }
    case 'chosen-many':
      return (
        <>{t(isRemoval ? 'pages.markedCount' : 'pages.chosenCount', { count: change.count })}</>
      );
    case 'rotated':
      return <>{t('pages.rotated', { page: change.page, degrees: change.rotation })}</>;
    case 'rotated-many':
      return <>{t('pages.rotatedMany', { count: change.count })}</>;
    case 'moved': {
      const { page, position, total } = change;
      return <>{t('pages.moved', { page, position, total })}</>;
    }
    case 'moved-many':
      return <>{t('pages.movedMany', { count: change.count, position: change.position })}</>;
    case 'removed':
      if (change.page !== undefined) {
        const { page, isRemoved } = change;
        return <>{t(isRemoved ? 'pages.marked' : 'pages.unmarked', { page })}</>;
      }
      return (
        <>{t(change.isRemoved ? 'pages.removed' : 'pages.restored', { count: change.count })}</>
      );
    case 'last-page':
      return <>{t('pages.keepOne')}</>;
    case 'part-page': {
      const { page, part, isAdded, moved = 0 } = change;
      const said = t(isAdded ? 'parts.added' : 'parts.taken', { page, part });
      return <>{moved > 0 ? `${said} ${t('parts.fromOthers', { count: moved })}` : said}</>;
    }
    case 'part-pages': {
      const said = t('parts.run', { count: change.count, part: change.part });
      const { moved } = change;
      return <>{moved > 0 ? `${said} ${t('parts.fromOthers', { count: moved })}` : said}</>;
    }
    case 'part-new': {
      const said = t('parts.new', { part: change.part });
      const { moved } = change;
      return <>{moved > 0 ? `${said} ${t('parts.fromOthers', { count: moved })}` : said}</>;
    }
    case 'part-active':
      return <>{t('parts.activeNow', { part: change.part })}</>;
    case 'part-deleted':
      return <>{t('parts.deleted', { part: change.part })}</>;
    case 'part-placed':
      return <>{t('parts.placed', { part: change.part, position: change.position })}</>;
    case 'parts-made':
      return <>{t('parts.made', { count: change.count })}</>;
    case 'parts-cleared':
      return <>{t('parts.cleared')}</>;
    case 'cuts-removed':
      return <>{t('parts.cutsRemoved')}</>;
    case 'undone':
      return <>{t('pages.undone')}</>;
    case 'redone':
      return <>{t('pages.redone')}</>;
    case 'reset':
      return <>{t('pages.wasReset')}</>;
  }
}
