import {
  columnVisibilityFeature,
  createExpandedRowModel,
  createSortedRowModel,
  rowExpandingFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type RowData,
  type Table,
} from '@tanstack/react-table';

import type { TranslationKey } from '@repo/i18n';

/** Features every table has: sort, hide columns, expand a row. */
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  columnVisibilityFeature,
  rowExpandingFeature,
  sortedRowModel: createSortedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

export type DataTableFeatures = typeof dataTableFeatures;

// oxlint-disable-next-line no-explicit-any -- column values differ per column; TanStack types them per column
type TableColumn<TData extends RowData> = ColumnDef<DataTableFeatures, TData, any>;

/** A column with a stable id and the i18n key of its label; the table renders the header. */
export type DataColumn<TData extends RowData> = TableColumn<TData> & {
  id: string;
  label: TranslationKey;
};

const hasLabel = (column: object): column is { label: TranslationKey } => 'label' in column;

/** The i18n key a `DataColumn` was declared with. */
export const columnLabel = (column: object) => (hasLabel(column) ? column.label : undefined);

export type DataTableInstance<TData extends RowData> = Table<DataTableFeatures, TData>;

/** A list the server orders: one sort value at a time, chosen by clicking a column header. */
export interface ServerSort<TSort extends string> {
  value: TSort;
  /** The order when no column is picked. */
  fallback: TSort;
  /** The sort value each sortable column asks for; other columns do not sort. */
  byColumn: Partial<Record<string, TSort>>;
  onChange: (next: TSort) => void;
}
