import React, { useState } from 'react';
import { Check, Copy, Database, Info } from 'lucide-react';

interface SqlPreviewPanelProps {
  title?: string;
  oracleSql: string;
  sqliteSql: string;
  oracleNote?: string;
  durationMs?: number;
  rowCount?: number;
}

/**
 * Reusable dark-slate SQL inspector allowing students to toggle between
 * the Oracle SQL equivalent (for Database II defense) and live SQLite SQL.
 */
export const SqlPreviewPanel: React.FC<SqlPreviewPanelProps> = ({
  title = 'SQL Query Inspector',
  oracleSql,
  sqliteSql,
  oracleNote,
  durationMs,
  rowCount,
}) => {
  const [dialect, setDialect] = useState<'oracle' | 'sqlite'>('oracle');
  const [copied, setCopied] = useState(false);

  const displayedSql = dialect === 'oracle' ? oracleSql : sqliteSql;

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(displayedSql);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in restricted non-HTTPS contexts; ignore silently.
    }
  }

  return (
    <div className="sql-panel">
      <div className="sql-panel__header">
        <div className="sql-panel__title-group">
          <Database size={15} />
          <span>{title}</span>
          {durationMs !== undefined && (
            <span className="sql-panel__meta">
              {rowCount !== undefined ? `${rowCount} rows • ` : ''}
              {durationMs} ms
            </span>
          )}
        </div>

        <div className="sql-panel__controls">
          <div className="dialect-toggle" role="tablist" aria-label="SQL Dialect">
            <button
              type="button"
              role="tab"
              aria-selected={dialect === 'oracle'}
              className={`dialect-toggle__btn ${dialect === 'oracle' ? 'is-active' : ''}`}
              onClick={() => setDialect('oracle')}
            >
              Oracle SQL
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dialect === 'sqlite'}
              className={`dialect-toggle__btn ${dialect === 'sqlite' ? 'is-active' : ''}`}
              onClick={() => setDialect('sqlite')}
            >
              Live SQLite
            </button>
          </div>

          <button
            type="button"
            className="sql-copy-btn"
            onClick={handleCopy}
            title="Copy SQL to clipboard"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <pre className="sql-panel__code">
        <code>{displayedSql}</code>
      </pre>

      {oracleNote && (
        <div className="sql-panel__note">
          <Info size={15} />
          <span>
            <strong>Oracle Note:</strong> {oracleNote}
          </span>
        </div>
      )}
    </div>
  );
};
