import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { SCHEMA_SQL, SEED_SQL } from './schemaSql';
import type {
  NonQueryExecutionResponse,
  QueryExecutionResponse,
  SqlValue,
} from './types';

/**
 * Centralized SQLite WASM Database Engine Wrapper (Single Source of DB Truth).
 * Uses local /public/sql-wasm.wasm for 100% offline-first execution.
 */

let sqlJsInstance: SqlJsStatic | null = null;
let dbInstance: Database | null = null;
let txActive = false;

/** Loads the sql.js WASM runtime once from the local public directory. */
async function loadSqlJs(): Promise<SqlJsStatic> {
  if (sqlJsInstance) {
    return sqlJsInstance;
  }
  const baseUrl = import.meta.env.BASE_URL || '/';
  sqlJsInstance = await initSqlJs({
    // Always point to the bundled local /public/sql-wasm.wasm (even when browser build asks for sql-wasm-browser.wasm)
    locateFile: () => `${baseUrl}sql-wasm.wasm`,
  });
  return sqlJsInstance;
}

/** Creates a fresh in-memory database, enforces Foreign Keys, and seeds tables. */
function createFreshDatabase(SQL: SqlJsStatic): Database {
  const db = new SQL.Database();
  db.run(SCHEMA_SQL);
  db.run(SEED_SQL);
  txActive = false;
  return db;
}

/** Initializes the singleton database if not already created. */
export async function initDB(): Promise<void> {
  if (dbInstance) {
    return;
  }
  const SQL = await loadSqlJs();
  dbInstance = createFreshDatabase(SQL);
}

/** Drops and recreates the entire in-memory database with clean initial seed data. */
export async function resetDB(): Promise<void> {
  const SQL = await loadSqlJs();
  if (dbInstance) {
    dbInstance.close();
  }
  dbInstance = createFreshDatabase(SQL);
}

/** Returns the active Database instance or throws a clear initialization error. */
function getDbOrThrow(): Database {
  if (!dbInstance) {
    throw new Error('Database is not initialized yet. Call initDB() first.');
  }
  return dbInstance;
}

/** Extracts a clean error message from unknown caught values. */
function formatErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}

/**
 * Executes a SELECT (or read/returning) SQL query safely.
 * Never throws; returns structured `{ ok: false, error }` on SQL syntax/constraint issues.
 */
export function executeQuery(
  sql: string,
  params: SqlValue[] = []
): QueryExecutionResponse {
  const trimmedSql = sql.trim();
  if (!trimmedSql) {
    return { ok: false, error: 'SQL query cannot be empty.' };
  }

  try {
    const db = getDbOrThrow();
    const start = performance.now();
    const stmt = db.prepare(trimmedSql);

    try {
      if (params.length > 0) {
        stmt.bind(params);
      }

      const columns = stmt.getColumnNames();
      const rows: SqlValue[][] = [];
      while (stmt.step()) {
        rows.push(stmt.get());
      }

      const durationMs = Number((performance.now() - start).toFixed(2));
      return {
        ok: true,
        result: {
          columns,
          rows,
          rowCount: rows.length,
          durationMs,
        },
      };
    } finally {
      // Always free prepared statement memory, even if step() throws.
      stmt.free();
    }
  } catch (err) {
    return { ok: false, error: formatErrorMessage(err) };
  }
}

/**
 * Executes a non-query statement (INSERT, UPDATE, DELETE, BEGIN, SAVEPOINT, COMMIT, ROLLBACK).
 * Safely captures constraint violations (CHECK, FK, UNIQUE) and returns structured feedback.
 */
export function executeNonQuery(
  sql: string,
  params: SqlValue[] = []
): NonQueryExecutionResponse {
  const trimmedSql = sql.trim();
  if (!trimmedSql) {
    return { ok: false, error: 'SQL statement cannot be empty.' };
  }

  try {
    const db = getDbOrThrow();
    const start = performance.now();
    db.run(trimmedSql, params);
    const changes = db.getRowsModified();
    const durationMs = Number((performance.now() - start).toFixed(2));
    return { ok: true, changes, durationMs };
  } catch (err) {
    return { ok: false, error: formatErrorMessage(err) };
  }
}

/** Returns whether an explicit TCL transaction is currently open. */
export function isTransactionActive(): boolean {
  return txActive;
}

/** Begins an explicit ACID transaction (`BEGIN TRANSACTION`). */
export function beginTransaction(): NonQueryExecutionResponse {
  if (txActive) {
    return { ok: false, error: 'A transaction is already active.' };
  }
  const res = executeNonQuery('BEGIN TRANSACTION;');
  if (res.ok) {
    txActive = true;
  }
  return res;
}

/** Creates a named savepoint inside an active transaction. */
export function createSavepoint(name: string): NonQueryExecutionResponse {
  if (!txActive) {
    return { ok: false, error: 'Cannot create SAVEPOINT: no active transaction.' };
  }
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    return { ok: false, error: 'Invalid savepoint identifier.' };
  }
  return executeNonQuery(`SAVEPOINT ${name};`);
}

/** Rolls back partial work to a previously declared savepoint. */
export function rollbackToSavepoint(name: string): NonQueryExecutionResponse {
  if (!txActive) {
    return { ok: false, error: 'Cannot ROLLBACK TO SAVEPOINT: no active transaction.' };
  }
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    return { ok: false, error: 'Invalid savepoint identifier.' };
  }
  return executeNonQuery(`ROLLBACK TO SAVEPOINT ${name};`);
}

/** Permanently commits the active transaction (`COMMIT`). */
export function commitTransaction(): NonQueryExecutionResponse {
  if (!txActive) {
    return { ok: false, error: 'No active transaction to COMMIT.' };
  }
  const res = executeNonQuery('COMMIT;');
  if (res.ok) {
    txActive = false;
  }
  return res;
}

/** Aborts and reverts all uncommitted changes (`ROLLBACK`). */
export function rollbackTransaction(): NonQueryExecutionResponse {
  if (!txActive) {
    return { ok: false, error: 'No active transaction to ROLLBACK.' };
  }
  const res = executeNonQuery('ROLLBACK;');
  if (res.ok) {
    txActive = false;
  }
  return res;
}
