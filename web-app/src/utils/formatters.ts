import type { SqlValue } from '../db/types';

/**
 * Pure formatting helpers used across components and views (DRY).
 */

/** Formats numeric amounts as clean EGP currency with tabular alignment. */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—';
  }
  return `${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} EGP`;
}

/** Formats decimal commission rates (e.g. 0.1 -> "10%"). */
export function formatPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined || Number.isNaN(rate)) {
    return '0%';
  }
  return `${Math.round(rate * 100)}%`;
}

/** Formats a generic SQLite cell value for clean display in DataTable. */
export function formatCellValue(value: SqlValue, columnName: string): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (value instanceof Uint8Array) {
    return `[BLOB ${value.byteLength}B]`;
  }
  if (typeof value === 'number') {
    const colLower = columnName.toLowerCase();
    const isMoneyColumn =
      colLower.includes('salary') ||
      colLower.includes('balance') ||
      colLower.includes('budget') ||
      colLower.includes('payroll') ||
      colLower.includes('amount') ||
      colLower.includes('comp') ||
      colLower.includes('above_avg');

    if (isMoneyColumn) {
      return value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    return value.toLocaleString('en-US');
  }
  return String(value);
}

/** Formats current local time for transaction audit log entries. */
export function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
