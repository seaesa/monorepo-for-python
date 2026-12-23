import { functionalUpdate, useTable, type SortingState, type Updater } from '@tanstack/react-table';
import { useMemo } from 'react';

import { usePreferencesStore } from '@repo/core/preferences';
import { useTranslation } from '@repo/i18n';

import { DataTableHeader } from '@/components/design-system/data-table/data-table';
import { dataGridFeatures } from '@/components/ui/data-grid/data-grid';
import type { DataColumn, DataTableInstance, ServerSort } from '@/lib/data-table';

interface DataTableOptions<TData extends object, TSort extends string> {
  /** Names the table where its column choices are remembered. */
  id: string;
  columns: DataColumn<TData>[];
  data: TData[];
  getRowId: (row: TData) => string;
  /** Column ids hidden until the user shows them. */
  hiddenColumns?: readonly string[];
  /** `rows`: headers sort the rows on screen, for tables that hold every row. A paged list gives
   * the server's order instead, or leaves this out so headers do not sort one page alone. */
  sorting?: 'rows' | ServerSort<TSort>;
}

/** A table instance for `DataTable`: translated headers, remembered column choices and client or
 * server sorting. Every row in `data` shows: paging belongs to the list that loads it. */
export function useDataTable<TData extends object, TSort extends string = string>({
  id,
  columns,
  data,
  getRowId,
  hiddenColumns = [],
  sorting,
}: DataTableOptions<TData, TSort>): DataTableInstance<TData> {
  const { t } = useTranslation();
  const saved = usePreferencesStore((state) => state.columnVisibility[id]);
  const setColumnVisibility = usePreferencesStore((state) => state.setColumnVisibility);
  const serverSort = typeof sorting === 'object' ? sorting : undefined;
  const columnVisibility =
    saved ?? Object.fromEntries(hiddenColumns.map((column) => [column, false]));
  const sortedColumn = serverSort
    ? Object.entries(serverSort.byColumn).find(([, value]) => value === serverSort.value)?.[0]
    : undefined;
  const serverSorting: SortingState = sortedColumn ? [{ id: sortedColumn, desc: false }] : [];
  const byColumn = serverSort?.byColumn;
  const shown = useMemo(
    () =>
      columns.map((column) => ({
        ...column,
        header: DataTableHeader,
        meta: { ...column.meta, headerTitle: t(column.label) },
        ...(sorting !== 'rows' && { enableSorting: byColumn?.[column.id] !== undefined }),
      })),
    [columns, sorting, byColumn, t],
  );

  return useTable({
    features: dataGridFeatures,
    columns: shown,
    data,
    getRowId,
    getRowCanExpand: () => true,
    manualPagination: true,
    manualSorting: Boolean(serverSort),
    state: serverSort ? { columnVisibility, sorting: serverSorting } : { columnVisibility },
    onColumnVisibilityChange: (updater) =>
      setColumnVisibility(id, functionalUpdate(updater, columnVisibility)),
    ...(serverSort && {
      onSortingChange: (updater: Updater<SortingState>) => {
        const [next] = functionalUpdate(updater, serverSorting);
        // The server has one order per column, so the second click (descending) goes back.
        const value = next && !next.desc ? serverSort.byColumn[next.id] : undefined;
        serverSort.onChange(value ?? serverSort.fallback);
      },
    }),
  });
}
