import { useTranslation } from '@repo/i18n';

import type { DataGridI18nLabels } from '@/components/ui/data-grid/data-grid-i18n';

/** Every text the grid can show, so a feature switched on later is already translated. */
export function useGridLabels(): Partial<DataGridI18nLabels> {
  const { t } = useTranslation();
  return {
    sortAscending: t('table.sortAscending'),
    sortDescending: t('table.sortDescending'),
    pinColumnStart: t('table.pinLeft'),
    pinColumnEnd: t('table.pinRight'),
    moveColumnStart: t('table.moveLeft'),
    moveColumnEnd: t('table.moveRight'),
    columnsMenu: t('table.columns'),
    unpinColumn: (title) => t('table.unpinColumn', { title }),
    toggleColumns: t('table.showColumns'),
    rowCreate: t('table.addRow'),
    pinRow: t('table.pinRow'),
    unpinRow: t('table.unpinRow'),
    selectRow: t('table.selectRow'),
    selectAll: t('table.selectAll'),
    expandRow: t('table.expand'),
    collapseRow: t('table.collapse'),
    dragToReorder: t('table.dragToReorder'),
    dragToReorderRow: t('table.dragToReorder'),
    reorderingUnavailable: t('table.reorderUnavailable'),
    loading: t('table.loading'),
    empty: t('table.empty'),
    allRowsLoaded: t('table.allLoaded'),
    rowsPerPage: t('table.rowsPerPage'),
    paginationInfo: (info) => t('table.pageInfo', info),
    previousPage: t('table.previousPage'),
    nextPage: t('table.nextPage'),
    goToPage: (page) => t('table.goToPage', { page }),
    filterSelectedCount: (total) => t('table.filterSelected', { total }),
    filterNoResults: t('table.filterNoResults'),
    filterClear: t('table.filterClear'),
  };
}
