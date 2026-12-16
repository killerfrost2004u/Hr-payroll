import React, { useMemo, useState } from 'react';
import { AlertCircle, Code2, Play } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SqlPreviewPanel } from '../components/SqlPreviewPanel';
import { executeQuery } from '../db/database';
import type { QueryExecutionResponse } from '../db/types';
import { HR_QUERY_CATALOG, type LectureGroup } from '../queries/hrQueries';

interface SqlExplorerViewProps {
  dbVersion: number;
}

type LectureFilter = 'ALL' | LectureGroup;

const LECTURE_FILTERS: { value: LectureFilter; label: string }[] = [
  { value: 'ALL', label: 'All Lectures (1–4)' },
  { value: 'Lec 1–2', label: 'Lec 1–2: Functions & Aggregates' },
  { value: 'Lec 3', label: 'Lec 3: Joins & Self-Join' },
  { value: 'Lec 4', label: 'Lec 4: Subqueries & Sets' },
];

/**
 * Tab 2: Lectures 1–4 Interactive SQL Lab.
 * Executes curated Oracle-equivalent queries live in SQLite WASM and includes
 * a custom SQL sandbox for live professor Q&A testing.
 */
export const SqlExplorerView: React.FC<SqlExplorerViewProps> = ({ dbVersion }) => {
  const [lectureFilter, setLectureFilter] = useState<LectureFilter>('ALL');
  const [selectedQueryId, setSelectedQueryId] = useState<string>(HR_QUERY_CATALOG[0].id);

  // Custom sandbox state
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [customSql, setCustomSql] = useState(
    'SELECT emp_id, first_name, last_name, salary\nFROM employees\nORDER BY salary DESC;'
  );
  const [customResponse, setCustomResponse] = useState<QueryExecutionResponse | null>(null);

  const visibleQueries = useMemo(() => {
    if (lectureFilter === 'ALL') {
      return HR_QUERY_CATALOG;
    }
    return HR_QUERY_CATALOG.filter((item) => item.lecture === lectureFilter);
  }, [lectureFilter]);

  const activeQuery = useMemo(() => {
    return (
      visibleQueries.find((item) => item.id === selectedQueryId) ??
      visibleQueries[0] ??
      HR_QUERY_CATALOG[0]
    );
  }, [visibleQueries, selectedQueryId]);

  const queryResponse = useMemo(() => {
    return executeQuery(activeQuery.sqliteSql);
  }, [activeQuery, dbVersion]);

  function handleRunCustomSql(): void {
    setCustomResponse(executeQuery(customSql));
  }

  return (
    <div className="section-stack">
      <div className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">Lectures 1–4 SQL Query Explorer</h2>
            <p className="card__subtitle">
              Click any query to execute it live against the in-browser database and inspect its
              Oracle SQL syntax side-by-side.
            </p>
          </div>
          <div className="filter-pills">
            {LECTURE_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={`pill-btn ${lectureFilter === filter.value ? 'is-active' : ''}`}
                onClick={() => setLectureFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="explorer-layout">
          {/* Left column: Query Selector */}
          <div className="query-list">
            {visibleQueries.map((item) => {
              const isSelected = item.id === activeQuery.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`query-item ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedQueryId(item.id)}
                >
                  <div className="query-item__meta">
                    <span>{item.lecture}</span>
                    <span>{item.category}</span>
                  </div>
                  <div className="query-item__title">{item.title}</div>
                </button>
              );
            })}
          </div>

          {/* Right column: SQL Inspector + Live Output Table */}
          <div className="section-stack">
            <div className="alert alert--info" style={{ margin: 0 }}>
              <div>
                <strong>{activeQuery.title}:</strong> {activeQuery.description}
              </div>
            </div>

            <SqlPreviewPanel
              title={`${activeQuery.lecture} — ${activeQuery.category}`}
              oracleSql={activeQuery.oracleSql}
              sqliteSql={activeQuery.sqliteSql}
              oracleNote={activeQuery.oracleNote}
              durationMs={queryResponse.ok ? queryResponse.result.durationMs : undefined}
              rowCount={queryResponse.ok ? queryResponse.result.rowCount : undefined}
            />

            {queryResponse.ok ? (
              <DataTable
                columns={queryResponse.result.columns}
                rows={queryResponse.result.rows}
              />
            ) : (
              <div className="alert alert--error">
                <AlertCircle size={18} />
                <span>{queryResponse.error}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Live Custom SQL Sandbox for Professor Questions */}
      <section className="card">
        <div className="card__header" style={{ marginBottom: sandboxOpen ? 14 : 0 }}>
          <div>
            <h3 className="card__title">
              <Code2 size={18} /> Live Custom SQL Sandbox (Professor Q&amp;A)
            </h3>
            <p className="card__subtitle">
              Test ad-hoc SELECT queries live on tables: <code>departments</code>,{' '}
              <code>employees</code>, <code>bank_accounts</code>, <code>payroll_transfers</code>,{' '}
              <code>former_employees</code>.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => setSandboxOpen((prev) => !prev)}
          >
            {sandboxOpen ? 'Hide Sandbox' : 'Open SQL Sandbox'}
          </button>
        </div>

        {sandboxOpen && (
          <div className="section-stack" style={{ gap: 12 }}>
            <textarea
              className="textarea textarea--code"
              rows={4}
              value={customSql}
              onChange={(e) => setCustomSql(e.target.value)}
              aria-label="Custom SQL query input"
            />
            <div className="toolbar">
              <button type="button" className="btn btn--primary" onClick={handleRunCustomSql}>
                <Play size={15} /> Execute Custom SQL
              </button>
              {customResponse && customResponse.ok && (
                <span style={{ fontSize: '0.82rem', color: '#475569' }}>
                  Returned {customResponse.result.rowCount} rows in{' '}
                  {customResponse.result.durationMs} ms
                </span>
              )}
            </div>

            {customResponse &&
              (customResponse.ok ? (
                <DataTable
                  columns={customResponse.result.columns}
                  rows={customResponse.result.rows}
                  compact
                />
              ) : (
                <div className="alert alert--error">
                  <AlertCircle size={18} />
                  <span>SQL Error: {customResponse.error}</span>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
};
