import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Code2 } from 'lucide-react';

interface SqlToggleProps {
  sql: string;
  oracleNote?: string;
}

/**
 * Minimalist SQL drawer, collapsed by default ("Show SQL").
 * Keeps business screens uncluttered while remaining inspectable on demand.
 */
export const SqlToggle: React.FC<SqlToggleProps> = ({ sql, oracleNote }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="sql-toggle">
      <button
        type="button"
        className="btn sql-toggle__btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <Code2 size={14} />
        <span>{open ? 'Hide SQL' : 'Show SQL'}</span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="sql-toggle__panel">
          <pre className="sql-toggle__code">
            <code>{sql}</code>
          </pre>
          {oracleNote && <div className="sql-toggle__note">{oracleNote}</div>}
        </div>
      )}
    </div>
  );
};
