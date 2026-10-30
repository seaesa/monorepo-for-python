'use client';

import {
  ArrowDown01Icon,
  ArrowDownWideNarrowIcon,
  ArrowRight01Icon,
  ArrowUpDownIcon,
  ArrowUpNarrowWideIcon,
  GridViewIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { FlexRender, type Column, type Row, type RowData } from '@tanstack/react-table';
import { Fragment, type ReactNode } from 'react';

import { useTranslation } from '@repo/i18n';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { columnLabel, type DataTableFeatures, type DataTableInstance } from '@/lib/data-table';
import { cn } from '@/lib/utils';

export interface DataTableProps<TData extends RowData> {
  /** From `useDataTable`. */
  table: DataTableInstance<TData>;
  /** Detail shown under a row when it is expanded; rows do not expand without it. */
  renderExpanded?: (row: TData) => ReactNode;
  onRowClick?: (row: TData) => void;
  /** Search and filters, left of the column picker. */
  toolbar?: ReactNode;
  /** Under the table: usually the pager. */
  footer?: ReactNode;
  /** Shown in the body when there are no rows, so the toolbar stays usable. */
  empty?: ReactNode;
}

/** A table built by `useDataTable`: toolbar with the column picker, headers that sort, rows that
 * open a detail or expand. */
export function DataTable<TData extends RowData>({
  table,
  renderExpanded,
  onRowClick,
  toolbar,
  footer,
  empty,
}: DataTableProps<TData>) {
  const rows = table.getRowModel().rows;
  const isExpandable = Boolean(renderExpanded);
  const columnCount = table.getVisibleLeafColumns().length + (isExpandable ? 1 : 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-2">
        {toolbar}
        <DataTableViewOptions table={table} />
      </div>
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {isExpandable ? <TableHead className="w-10" /> : null}
                {group.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : <DataTableColumnHeader column={header.column} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length === 0 && empty ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="py-8 text-center text-muted-foreground">
                  {empty}
                </TableCell>
              </TableRow>
            ) : null}
            {rows.map((row) => (
              <Fragment key={row.id}>
                <TableRow
                  data-state={row.getIsExpanded() ? 'selected' : undefined}
                  className={cn((onRowClick ?? renderExpanded) && 'cursor-pointer')}
                  onClick={() => {
                    if (onRowClick) onRowClick(row.original);
                    else if (isExpandable) row.toggleExpanded();
                  }}
                >
                  {isExpandable ? (
                    <TableCell className="align-top">
                      <ExpandToggle row={row} />
                    </TableCell>
                  ) : null}
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="align-top">
                      <FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
                {row.getIsExpanded() && renderExpanded ? (
                  <TableRow className="bg-muted/20 hover:bg-muted/20">
                    <TableCell colSpan={columnCount} className="p-0 whitespace-normal">
                      <div className="border-l-2 border-primary/60 px-6 py-4">
                        {renderExpanded(row.original)}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : null}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      {footer ? <div className="flex justify-center">{footer}</div> : null}
    </div>
  );
}

/** The column picker: which columns show, remembered per table. */
function DataTableViewOptions<TData extends RowData>({
  table,
}: {
  table: DataTableInstance<TData>;
}) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="ml-auto" />}>
        <HugeiconsIcon icon={GridViewIcon} data-icon="inline-start" />
        {t('table.columns')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('table.showColumns')}</DropdownMenuLabel>
          {table
            .getAllLeafColumns()
            .filter((column) => column.getCanHide())
            .map((column) => {
              const label = columnLabel(column.columnDef);
              return (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(value)}
                >
                  {label ? t(label) : column.id}
                </DropdownMenuCheckboxItem>
              );
            })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const SORT_ICONS = { asc: ArrowUpNarrowWideIcon, desc: ArrowDownWideNarrowIcon };

/** A column's label; a button that sorts when the column can. A server-sorted table has one
 * order per column, so a second click goes back to the default order. */
function DataTableColumnHeader<TData extends RowData>({
  column,
}: {
  column: Column<DataTableFeatures, TData>;
}) {
  const { t } = useTranslation();
  const label = columnLabel(column.columnDef);
  const text = label ? t(label) : null;
  if (!column.getCanSort()) return text;
  const sorted = column.getIsSorted();
  const isServer = Boolean(column.table.options.manualSorting);
  const icon = sorted ? SORT_ICONS[sorted] : ArrowUpDownIcon;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 h-8 data-[sorted=true]:text-foreground"
      data-sorted={Boolean(sorted)}
      onClick={() => {
        if (isServer && sorted) column.clearSorting();
        else column.toggleSorting(sorted === 'asc');
      }}
    >
      {text}
      <HugeiconsIcon icon={icon} data-icon="inline-end" className={cn(!sorted && 'opacity-60')} />
    </Button>
  );
}

function ExpandToggle<TData extends RowData>({ row }: { row: Row<DataTableFeatures, TData> }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-expanded={row.getIsExpanded()}
      aria-label={row.getIsExpanded() ? t('table.collapse') : t('table.expand')}
      onClick={(event) => {
        event.stopPropagation();
        row.toggleExpanded();
      }}
    >
      <HugeiconsIcon icon={row.getIsExpanded() ? ArrowDown01Icon : ArrowRight01Icon} />
    </Button>
  );
}
