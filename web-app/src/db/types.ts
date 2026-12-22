/**
 * Strict TypeScript interfaces shared across the DB layer, queries, and UI views.
 */

export type SqlValue = string | number | null | Uint8Array;

export interface QueryResult {
  columns: string[];
  rows: SqlValue[][];
  rowCount: number;
  durationMs: number;
}

export type QueryExecutionResponse =
  | { ok: true; result: QueryResult }
  | { ok: false; error: string };

export type NonQueryExecutionResponse =
  | { ok: true; changes: number; durationMs: number }
  | { ok: false; error: string };

export interface ActivityLogEntry {
  id: number;
  timestamp: string;
  outcome: 'SUCCESS' | 'ERROR' | 'INFO';
  message: string;
}

export interface BankAccountRow {
  account_id: number;
  account_no: string;
  owner_name: string;
  account_type: 'COMPANY' | 'EMPLOYEE';
  emp_id: number | null;
  balance: number;
  status: 'ACTIVE' | 'FROZEN';
  salary: number | null;
  job_title: string | null;
}

export interface DbStats {
  employeeCount: number;
  treasuryBalance: number;
  monthlyPayrollTotal: number;
  completedTransfersCount: number;
}
