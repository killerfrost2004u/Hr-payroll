import React, { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SqlToggle } from '../components/SqlToggle';
import { executeQuery } from '../db/database';
import { BUSINESS_REPORTS } from '../queries/queries';

interface ReportsViewProps {
  dbVersion: number;
}

/**
 * Tab 2: Clean Business Reports (5 core queries).
 * Renders a horizontal pill bar, the live query result table, and a collapsed SQL toggle.
 */
export const ReportsView: React.FC<ReportsViewProps> = ({ dbVersion }) => {
  const [selectedId, setSelectedId] = useState<string>(BUSINESS_REPORTS[0].id);
  const [useAltHistorySql, setUseAltHistorySql] = useState(false);

  const activeReport = useMemo(() => {
    return BUSINESS_REPORTS.find((item) => item.id === selectedId) ?? BUSINESS_REPORTS[0];
  }, [selectedId]);

  const activeSql =
    activeReport.altSql && useAltHistorySql ? activeReport.altSql : activeReport.sql;

  const queryResponse = useMemo(() => {
    return executeQuery(activeSql);
  }, [activeSql, dbVersion]);

  function handleSelectReport(id: string): void {
    setSelectedId(id);
    setUseAltHistorySql(false);
  }

  return (
    <div className="section-stack">
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">HR &amp; Payroll Reports</h2>
            <p className="card__subtitle">{activeReport.description}</p>
          </div>
        </div>

        <div className="filter-pills" style={{ marginBottom: 16 }}>
          {BUSINESS_REPORTS.map((report) => (
            <button
              key={report.id}
              type="button"
              className={`pill-btn ${report.id === activeReport.id ? 'is-active' : ''}`}
              onClick={() => handleSelectReport(report.id)}
            >
              {report.title}
            </button>
          ))}
        </div>

        {activeReport.altToggleLabel && activeReport.altSql && (
          <div className="mode-toggle-row" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`btn btn--sm ${!useAltHistorySql ? 'btn--primary' : ''}`}
              onClick={() => setUseAltHistorySql(false)}
            >
              {activeReport.altToggleLabel.primary}
            </button>
            <button
              type="button"
              className={`btn btn--sm ${useAltHistorySql ? 'btn--primary' : ''}`}
              onClick={() => setUseAltHistorySql(true)}
            >
              {activeReport.altToggleLabel.secondary}
            </button>
          </div>
        )}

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

        <SqlToggle sql={activeSql} oracleNote={activeReport.oracleNote} />
      </section>
    </div>
  );
};
