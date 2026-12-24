/**
 * Reusable HTML Builders & Formatting Helpers (DRY).
 * Escapes all dynamic text via escapeHtml() to prevent XSS.
 */
(function () {
  const STATUS_COLUMNS = new Set(['status', 'account_status', 'type']);

  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  function formatCurrency(amount) {
    if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
      return '—';
    }
    return `${Number(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} EGP`;
  }

  function formatCellValue(value, columnName) {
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
        colLower.includes('payroll') ||
        colLower.includes('amount') ||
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

  function formatTimeNow() {
    return new Date().toLocaleTimeString('en-GB', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  function inferBadgeTone(label) {
    const upper = String(label || '').toUpperCase();
    if (upper === 'ACTIVE' || upper === 'COMMITTED') {
      return 'success';
    }
    if (upper === 'FROZEN' || upper === 'FAILED') {
      return 'danger';
    }
    if (upper === 'IN PROGRESS' || upper === 'ROLLED BACK' || upper === 'ROLLED_BACK') {
      return 'warning';
    }
    if (upper === 'SALARY' || upper === 'BONUS') {
      return 'info';
    }
    return 'neutral';
  }

  function renderStatusBadge(label, tone) {
    const resolvedTone = tone || inferBadgeTone(label);
    return `<span class="badge badge--${escapeHtml(resolvedTone)}">${escapeHtml(label)}</span>`;
  }

  function renderStatCard({ label, value, subtitle = '', tone = 'blue', iconHtml = '' }) {
    return `
      <div class="stat-card stat-card--${escapeHtml(tone)}">
        <div class="stat-card__header">
          <span>${escapeHtml(label)}</span>
          ${iconHtml ? `<span class="stat-card__icon">${iconHtml}</span>` : ''}
        </div>
        <div class="stat-card__value tabular-nums">${escapeHtml(value)}</div>
        ${subtitle ? `<div class="stat-card__subtitle">${escapeHtml(subtitle)}</div>` : ''}
      </div>
    `;
  }

  function renderDataTable({ columns = [], rows = [], compact = false, emptyMessage = 'No records found.' }) {
    if (columns.length === 0) {
      return `<div class="empty-state">${escapeHtml(emptyMessage)}</div>`;
    }

    const headHtml = columns.map((col) => `<th>${escapeHtml(col)}</th>`).join('');

    const bodyHtml =
      rows.length === 0
        ? `<tr><td colspan="${columns.length}" class="data-table__empty">${escapeHtml(emptyMessage)}</td></tr>`
        : rows
            .map((row) => {
              const cellsHtml = columns
                .map((col, colIndex) => {
                  const value = row[colIndex];
                  if (value === null || value === undefined) {
                    return `<td><span class="null-pill">NULL</span></td>`;
                  }
                  if (typeof value === 'string' && STATUS_COLUMNS.has(col.toLowerCase())) {
                    return `<td>${renderStatusBadge(value)}</td>`;
                  }
                  const numericClass = typeof value === 'number' ? 'tabular-nums cell-numeric' : '';
                  const formatted = formatCellValue(value, col);
                  return `<td class="${numericClass}">${escapeHtml(formatted)}</td>`;
                })
                .join('');
              return `<tr>${cellsHtml}</tr>`;
            })
            .join('');

    return `
      <div class="table-wrapper">
        <table class="data-table ${compact ? 'data-table--compact' : ''}">
          <thead>
            <tr>${headHtml}</tr>
          </thead>
          <tbody>
            ${bodyHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderSqlToggle({ id, sql, oracleNote = '' }) {
    const safeId = escapeHtml(id);
    const noteHtml = oracleNote
      ? `<div class="sql-toggle__note">${escapeHtml(oracleNote)}</div>`
      : '';

    return `
      <div class="sql-toggle">
        <button
          type="button"
          class="btn sql-toggle__btn"
          data-sql-toggle="${safeId}"
          aria-expanded="false"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <span class="sql-toggle__label">Show SQL</span>
          <svg class="sql-toggle__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        <div class="sql-toggle__panel" id="sql-panel-${safeId}" hidden>
          <pre class="sql-toggle__code"><code>${escapeHtml(sql)}</code></pre>
          ${noteHtml}
        </div>
      </div>
    `;
  }

  window.HR_UI = {
    escapeHtml,
    formatCurrency,
    formatCellValue,
    formatTimeNow,
    renderStatusBadge,
    renderStatCard,
    renderDataTable,
    renderSqlToggle,
  };
})();
