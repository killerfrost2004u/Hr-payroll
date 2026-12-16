/**
 * Shared TypeScript interfaces for the Database Engine, Query Catalog, and Views.
 * Keeping strict types here prevents `any` leakage across the application.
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

export interface TxLogEntry {
  id: number;
  timestamp: string;
  sql: string;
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
  salary?: number | null;
  job_title?: string | null;
}

export interface TransferRow {
  transfer_id: number;
  from_account_no: string;
  to_account_no: string;
  recipient_name: string;
  amount: number;
  transfer_type: 'SALARY' | 'BONUS' | 'ADJUSTMENT';
  status: 'COMMITTED' | 'ROLLED_BACK' | 'FAILED';
  note: string | null;
  created_at: string;
}

export interface DbStats {
  employeeCount: number;
  treasuryBalance: number;
  monthlyPayrollTotal: number;
  committedTransfersCount: number;
}
