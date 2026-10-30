import {
  functionalUpdate,
  useTable,
  type RowData,
  type SortingState,
  type Updater,
} from '@tanstack/react-table';

import { usePreferencesStore } from '@repo/core/preferences';

import {
  dataTableFeatures,
  type DataColumn,
  type DataTableInstance,
  type ServerSort,
} from '@/lib/data-table';

interface DataTableOptions<TData extends RowData, TSort extends string> {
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

/** A table instance for `DataTable`: remembered column choices and client or server sorting. Screens declare columns and pass data; the table pieces do the rest. */
export function useDataTable<TData extends RowData, TSort extends string = string>({
  id,
  columns,
  data,
  getRowId,
  hiddenColumns = [],
  sorting,
}: DataTableOptions<TData, TSort>): DataTableInstance<TData> {
  const saved = usePreferencesStore((state) => state.columnVisibility[id]);
  const setColumnVisibility = usePreferencesStore((state) => state.setColumnVisibility);
  const serverSort = typeof sorting === 'object' ? sorting : undefined;
  const columnVisibility =
    saved ?? Object.fromEntries(hiddenColumns.map((column) => [column, false]));
  const sortedColumn = serverSort
    ? Object.entries(serverSort.byColumn).find(([, value]) => value === serverSort.value)?.[0]
    : undefined;
  const serverSorting: SortingState = sortedColumn ? [{ id: sortedColumn, desc: false }] : [];
  const sortable =
    sorting === 'rows'
      ? columns
      : columns.map((column) => ({
          ...column,
          enableSorting: serverSort?.byColumn[column.id] !== undefined,
        }));

  return useTable({
    features: dataTableFeatures,
    columns: sortable,
    data,
    getRowId,
    // Whether rows open is up to `DataTable`'s `renderExpanded`.
    getRowCanExpand: () => true,
    manualSorting: Boolean(serverSort),
    state: serverSort ? { columnVisibility, sorting: serverSorting } : { columnVisibility },
    onColumnVisibilityChange: (updater) =>
      setColumnVisibility(id, functionalUpdate(updater, columnVisibility)),
    ...(serverSort && {
      onSortingChange: (updater: Updater<SortingState>) => {
        const [next] = functionalUpdate(updater, serverSorting);
        serverSort.onChange((next && serverSort.byColumn[next.id]) ?? serverSort.fallback);
      },
    }),
  });
}
