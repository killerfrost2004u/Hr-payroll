/**
 * Offline SQLite Engine Wrapper (sql-wasm-inline.js).
 * Manages DB initialization, reset, parameterized queries, and transactions.
 */
(function () {
  let sqlJsInstance = null;
  let dbInstance = null;
  let txActive = false;

  const SAVEPOINT_NAME_REGEX = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

  function formatErrorMessage(err) {
    return err instanceof Error ? err.message : String(err);
  }

  function getDbOrThrow() {
    if (!dbInstance) {
      throw new Error('Database is not initialized yet.');
    }
    return dbInstance;
  }

  async function loadSqlJs() {
    if (sqlJsInstance) {
      return sqlJsInstance;
    }
    if (typeof window.initSqlJs !== 'function') {
      throw new Error('SQLite library (lib/sql-wasm-inline.js) failed to load.');
    }
    sqlJsInstance = await window.initSqlJs();
    return sqlJsInstance;
  }

  function createFreshDatabase(SQL) {
    const db = new SQL.Database();
    db.run(window.HR_SCHEMA.SCHEMA_SQL);
    db.run(window.HR_SCHEMA.SEED_SQL);
    txActive = false;
    return db;
  }

  async function initDB() {
    if (dbInstance) {
      return;
    }
    const SQL = await loadSqlJs();
    dbInstance = createFreshDatabase(SQL);
  }

  async function resetDB() {
    const SQL = await loadSqlJs();
    if (dbInstance) {
      dbInstance.close();
      dbInstance = null;
    }
    dbInstance = createFreshDatabase(SQL);
  }

  /** Runs a SELECT query with optional positional parameters (`?`). */
  function executeQuery(sql, params = []) {
    const trimmedSql = String(sql || '').trim();
    if (!trimmedSql) {
      return { ok: false, error: 'SQL query cannot be empty.' };
    }

    let stmt = null;
    try {
      const db = getDbOrThrow();
      const start = performance.now();
      stmt = db.prepare(trimmedSql);
      if (params.length > 0) {
        stmt.bind(params);
      }

      const columns = stmt.getColumnNames();
      const rows = [];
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
    } catch (err) {
      return { ok: false, error: formatErrorMessage(err) };
    } finally {
      if (stmt) {
        stmt.free();
      }
    }
  }

  /** Runs a write or TCL statement (UPDATE, INSERT, BEGIN, SAVEPOINT, COMMIT, ROLLBACK). */
  function executeNonQuery(sql, params = []) {
    const trimmedSql = String(sql || '').trim();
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

  function isTransactionActive() {
    return txActive;
  }

  function beginTransaction() {
    if (txActive) {
      return { ok: false, error: 'A transaction is already active.' };
    }
    const res = executeNonQuery('BEGIN TRANSACTION;');
    if (res.ok) {
      txActive = true;
    }
    return res;
  }

  function createSavepoint(name) {
    if (!txActive) {
      return { ok: false, error: 'Cannot create SAVEPOINT: no active transaction.' };
    }
    if (!SAVEPOINT_NAME_REGEX.test(name)) {
      return { ok: false, error: 'Invalid savepoint identifier.' };
    }
    return executeNonQuery(`SAVEPOINT ${name};`);
  }

  function rollbackToSavepoint(name) {
    if (!txActive) {
      return { ok: false, error: 'Cannot ROLLBACK TO SAVEPOINT: no active transaction.' };
    }
    if (!SAVEPOINT_NAME_REGEX.test(name)) {
      return { ok: false, error: 'Invalid savepoint identifier.' };
    }
    return executeNonQuery(`ROLLBACK TO SAVEPOINT ${name};`);
  }

  function commitTransaction() {
    if (!txActive) {
      return { ok: false, error: 'No active transaction to COMMIT.' };
    }
    const res = executeNonQuery('COMMIT;');
    if (res.ok) {
      txActive = false;
    }
    return res;
  }

  function rollbackTransaction() {
    if (!txActive) {
      return { ok: false, error: 'No active transaction to ROLLBACK.' };
    }
    const res = executeNonQuery('ROLLBACK;');
    if (res.ok) {
      txActive = false;
    }
    return res;
  }

  window.HR_DB = {
    initDB,
    resetDB,
    executeQuery,
    executeNonQuery,
    isTransactionActive,
    beginTransaction,
    createSavepoint,
    rollbackToSavepoint,
    commitTransaction,
    rollbackTransaction,
  };
})();
