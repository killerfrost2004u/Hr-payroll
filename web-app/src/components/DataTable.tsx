import React from 'react';
import type { SqlValue } from '../db/types';
import { formatCellValue } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface DataTableProps {
  columns: string[];
  rows: SqlValue[][];
  emptyMessage?: string;
  compact?: boolean;
}

const STATUS_COLUMNS = new Set([
  'status',
  'account_status',
  'account_type',
  'transfer_type',
  'type',
]);

/** Checks if a column should render a semantic pill badge or numeric alignment. */
function isStatusColumn(colName: string): boolean {
  return STATUS_COLUMNS.has(colName.toLowerCase());
}

/** Reusable SQL Result & Directory Table with NULL styling and tabular numbers. */
export const DataTable: React.FC<DataTableProps> = ({
  columns,
  rows,
  emptyMessage = 'Query executed successfully — 0 rows returned.',
  compact = false,
}) => {
  if (columns.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  return (
    <div className="table-wrapper">
      <table className={`data-table ${compact ? 'data-table--compact' : ''}`}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="data-table__empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {row.map((cell, colIdx) => {
                  const colName = columns[colIdx] ?? '';
                  if (cell === null || cell === undefined) {
                    return (
                      <td key={colIdx}>
                        <span className="null-pill">NULL</span>
                      </td>
                    );
                  }
                  if (isStatusColumn(colName) && typeof cell === 'string') {
                    return (
                      <td key={colIdx}>
                        <StatusBadge label={cell} />
                      </td>
                    );
                  }
                  const isNumeric = typeof cell === 'number';
                  return (
                    <td
                      key={colIdx}
                      className={isNumeric ? 'tabular-nums cell-numeric' : undefined}
                    >
                      {formatCellValue(cell, colName)}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
