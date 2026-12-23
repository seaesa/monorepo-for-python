'use client';
// The table keeps one identity while its rows and state change, which React Compiler cannot see.
'use no memo';

import { GridViewIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import type { Column } from '@tanstack/react-table';
import type { ReactNode } from 'react';

import { useTranslation } from '@repo/i18n';

import { Button } from '@/components/ui/button';
import {
  DataGrid,
  DataGridContainer,
  type DataGridFeatures,
  type DataGridProps,
} from '@/components/ui/data-grid/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid/data-grid-column-header';
import { DataGridColumnVisibility } from '@/components/ui/data-grid/data-grid-column-visibility';
import { DataGridScrollArea } from '@/components/ui/data-grid/data-grid-scroll-area';
import { DataGridTable } from '@/components/ui/data-grid/data-grid-table';
import { useGridLabels } from '@/hooks/use-grid-labels';
import type { DataTableInstance } from '@/lib/data-table';

type GridOptions<TData extends object> = Omit<
  DataGridProps<DataGridFeatures, TData>,
  'table' | 'recordCount' | 'children' | 'i18n' | 'emptyMessage'
>;

export interface DataTableProps<TData extends object> extends GridOptions<TData> {
  /** From `useDataTable`. */
  table: DataTableInstance<TData>;
  /** Search and filters, left of the column picker. */
  toolbar?: ReactNode;
  /** Under the table: usually "Load more". */
  footer?: ReactNode;
  /** Shown in the body when there are no rows, so the toolbar stays usable. */
  empty?: ReactNode;
}

/** ReUI's data grid with this app's texts, look, toolbar and column picker. Every other grid option
 * passes through (`tableLayout`, `onRowClick`, `isLoading`, `getRowStatus`…). */
export function DataTable<TData extends object>({
  table,
  toolbar,
  footer,
  empty,
  tableLayout,
  tableClassNames,
  ...grid
}: DataTableProps<TData>) {
  const { t } = useTranslation();
  const labels = useGridLabels();

  return (
    <DataGrid
      {...grid}
      table={table}
      recordCount={table.getRowModel().rows.length}
      i18n={{ labels }}
      emptyMessage={empty}
      tableLayout={{ width: 'auto', ...tableLayout }}
      tableClassNames={{ bodyRow: 'whitespace-nowrap', ...tableClassNames }}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start gap-2">
          {toolbar}
          <DataGridColumnVisibility
            table={table}
            trigger={
              <Button variant="outline" size="sm" className="ml-auto">
                <HugeiconsIcon icon={GridViewIcon} data-icon="inline-start" />
                {t('table.columns')}
              </Button>
            }
          />
        </div>
        <DataGridContainer className="rounded-xl border bg-card">
          <DataGridScrollArea>
            <DataGridTable />
          </DataGridScrollArea>
        </DataGridContainer>
        {footer ? <div className="flex justify-center">{footer}</div> : null}
      </div>
    </DataGrid>
  );
}

/** Set on every column by `useDataTable`: the label, and a button when the column sorts. */
export function DataTableHeader<TData extends object>({
  column,
}: {
  column: Column<DataGridFeatures, TData>;
}) {
  return <DataGridColumnHeader column={column} />;
}
