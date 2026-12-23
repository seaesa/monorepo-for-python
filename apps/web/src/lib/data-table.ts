import type { ColumnDef, Table } from '@tanstack/react-table';

import type { TranslationKey } from '@repo/i18n';

import type { DataGridFeatures } from '@/components/ui/data-grid/data-grid';

// oxlint-disable-next-line no-explicit-any -- column values differ per column; TanStack types them per column
type TableColumn<TData extends object> = ColumnDef<DataGridFeatures, TData, any>;

/** A column with a stable id and its label; `useDataTable` renders the header from it. `meta` takes
 * ReUI's own options (`expandedContent`, `cellClassName`, `autoSize`…). */
export type DataColumn<TData extends object> = TableColumn<TData> & {
  id: string;
  label: TranslationKey;
};

export type DataTableInstance<TData extends object> = Table<DataGridFeatures, TData>;

/** A list the server orders: one sort value at a time, chosen by clicking a column header. */
export interface ServerSort<TSort extends string> {
  value: TSort;
  /** The order when no column is picked. */
  fallback: TSort;
  /** The sort value each sortable column asks for; other columns do not sort. */
  byColumn: Partial<Record<string, TSort>>;
  onChange: (next: TSort) => void;
}
