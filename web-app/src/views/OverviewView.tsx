import React, { useMemo, useState } from 'react';
import { Banknote, Building2, CheckCircle2, Search, Users } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SqlPreviewPanel } from '../components/SqlPreviewPanel';
import { StatCard } from '../components/StatCard';
import { executeQuery } from '../db/database';
import type { DbStats } from '../db/types';
import {
  DASHBOARD_DIRECTORY_QUERY,
  DASHBOARD_STATS_QUERY,
  DEPARTMENT_FILTER_QUERY,
} from '../queries/hrQueries';
import { formatCurrency } from '../utils/formatters';

interface OverviewViewProps {
  dbVersion: number;
}

/**
 * Tab 1: HR & Accounts Overview.
 * Reads live KPI metrics and the joined Employee + Department + Bank Account directory
 * directly from SQLite WASM.
 */
export const OverviewView: React.FC<OverviewViewProps> = ({ dbVersion }) => {
  const [searchText, setSearchText] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const stats: DbStats = useMemo(() => {
    const res = executeQuery(DASHBOARD_STATS_QUERY.sqliteSql);
    if (!res.ok || res.result.rows.length === 0) {
      return {
        employeeCount: 0,
        treasuryBalance: 0,
        monthlyPayrollTotal: 0,
        committedTransfersCount: 0,
      };
    }
    const row = res.result.rows[0];
    return {
      employeeCount: Number(row[0] ?? 0),
      treasuryBalance: Number(row[1] ?? 0),
      monthlyPayrollTotal: Number(row[2] ?? 0),
      committedTransfersCount: Number(row[3] ?? 0),
    };
  }, [dbVersion]);

  const departments = useMemo(() => {
    const res = executeQuery(DEPARTMENT_FILTER_QUERY);
    if (!res.ok) {
      return [];
    }
    return res.result.rows.map((row) => ({
      id: String(row[0] ?? ''),
      name: String(row[1] ?? ''),
    }));
  }, [dbVersion]);

  const directoryResponse = useMemo(() => {
    const trimmed = searchText.trim();
    return executeQuery(DASHBOARD_DIRECTORY_QUERY.sqliteSql, [
      trimmed,
      trimmed,
      deptFilter,
      deptFilter,
      deptFilter,
    ]);
  }, [dbVersion, searchText, deptFilter]);

  return (
    <div className="section-stack">
      <div className="stats-grid">
        <StatCard
          label="Active Employees"
          value={String(stats.employeeCount)}
          subtitle="Includes 1 unassigned consultant (NULL dept)"
          icon={<Users size={18} />}
          tone="blue"
        />
        <StatCard
          label="Company Treasury (ACC-COMP-001)"
          value={formatCurrency(stats.treasuryBalance)}
          subtitle="Live SQLite balance (CHECK >= 0)"
          icon={<Building2 size={18} />}
          tone="emerald"
        />
        <StatCard
          label="Monthly Base Payroll"
          value={formatCurrency(stats.monthlyPayrollTotal)}
          subtitle="SUM(employees.salary)"
          icon={<Banknote size={18} />}
          tone="amber"
        />
        <StatCard
          label="Committed Transfers"
          value={String(stats.committedTransfersCount)}
          subtitle="Audit entries in payroll_transfers"
          icon={<CheckCircle2 size={18} />}
          tone="slate"
        />
      </div>

      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">Employee &amp; Payroll Account Directory</h2>
            <p className="card__subtitle">
              Live 3-table join (<code>employees</code> LEFT JOIN <code>departments</code> INNER
              JOIN <code>bank_accounts</code>). Notice Emp #110 has{' '}
              <strong>UNASSIGNED</strong> department &amp; <strong>FROZEN</strong> account.
            </p>
          </div>
        </div>

        <div className="toolbar" style={{ marginBottom: 14 }}>
          <div className="toolbar__grow" style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
              }}
            />
            <input
              id="emp-search-input"
              type="text"
              className="input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Search employee name or job title..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          <select
            id="dept-filter-select"
            className="select"
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="ALL">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
            <option value="UNASSIGNED">Unassigned (NULL dept_id)</option>
          </select>
        </div>

        {directoryResponse.ok ? (
          <DataTable
            columns={directoryResponse.result.columns}
            rows={directoryResponse.result.rows}
            emptyMessage="No employees match your current search or department filter."
          />
        ) : (
          <div className="alert alert--error">{directoryResponse.error}</div>
        )}
      </section>

      <SqlPreviewPanel
        title="Live Directory Query (Overview)"
        oracleSql={DASHBOARD_DIRECTORY_QUERY.oracleSql}
        sqliteSql={DASHBOARD_DIRECTORY_QUERY.sqliteSql}
        oracleNote={DASHBOARD_DIRECTORY_QUERY.oracleNote}
        durationMs={directoryResponse.ok ? directoryResponse.result.durationMs : undefined}
        rowCount={directoryResponse.ok ? directoryResponse.result.rowCount : undefined}
      />
    </div>
  );
};
