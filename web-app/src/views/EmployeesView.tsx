import React, { useMemo, useState } from 'react';
import { Banknote, Building2, CheckCircle2, Search, Users } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SqlToggle } from '../components/SqlToggle';
import { StatCard } from '../components/StatCard';
import { executeQuery } from '../db/database';
import type { DbStats } from '../db/types';
import {
  DASHBOARD_STATS_QUERY,
  DEPARTMENT_OPTIONS_QUERY,
  EMPLOYEES_DIRECTORY_QUERY,
} from '../queries/queries';
import { formatCurrency } from '../utils/formatters';

interface EmployeesViewProps {
  dbVersion: number;
}

/**
 * Tab 1: Employees & Accounts Directory.
 * Displays 4 summary KPIs and a searchable, filterable employee roster.
 */
export const EmployeesView: React.FC<EmployeesViewProps> = ({ dbVersion }) => {
  const [searchText, setSearchText] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const stats: DbStats = useMemo(() => {
    const res = executeQuery(DASHBOARD_STATS_QUERY);
    if (!res.ok || res.result.rows.length === 0) {
      return {
        employeeCount: 0,
        treasuryBalance: 0,
        monthlyPayrollTotal: 0,
        completedTransfersCount: 0,
      };
    }
    const row = res.result.rows[0];
    return {
      employeeCount: Number(row[0] ?? 0),
      treasuryBalance: Number(row[1] ?? 0),
      monthlyPayrollTotal: Number(row[2] ?? 0),
      completedTransfersCount: Number(row[3] ?? 0),
    };
  }, [dbVersion]);

  const departments = useMemo(() => {
    const res = executeQuery(DEPARTMENT_OPTIONS_QUERY);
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
    return executeQuery(EMPLOYEES_DIRECTORY_QUERY.sql, [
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
          subtitle="Total active staff"
          icon={<Users size={18} />}
          tone="blue"
        />
        <StatCard
          label="Company Treasury"
          value={formatCurrency(stats.treasuryBalance)}
          subtitle="Available company funds"
          icon={<Building2 size={18} />}
          tone="emerald"
        />
        <StatCard
          label="Monthly Payroll"
          value={formatCurrency(stats.monthlyPayrollTotal)}
          subtitle="Total monthly base salaries"
          icon={<Banknote size={18} />}
          tone="amber"
        />
        <StatCard
          label="Completed Transfers"
          value={String(stats.completedTransfersCount)}
          subtitle="Successful payroll payouts"
          icon={<CheckCircle2 size={18} />}
          tone="slate"
        />
      </div>

      <section className="card">
        <div className="card__header">
          <h2 className="card__title">Employee &amp; Account Directory</h2>
        </div>

        <div className="toolbar" style={{ marginBottom: 14 }}>
          <div className="toolbar__grow search-box">
            <Search size={15} className="search-box__icon" />
            <input
              id="emp-search-input"
              type="text"
              className="input search-box__input"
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
            <option value="UNASSIGNED">Unassigned</option>
          </select>
        </div>

        {directoryResponse.ok ? (
          <DataTable
            columns={directoryResponse.result.columns}
            rows={directoryResponse.result.rows}
            emptyMessage="No employees match your search or department filter."
          />
        ) : (
          <div className="alert alert--error">{directoryResponse.error}</div>
        )}

        <SqlToggle
          sql={EMPLOYEES_DIRECTORY_QUERY.sql}
          oracleNote={EMPLOYEES_DIRECTORY_QUERY.oracleNote}
        />
      </section>
    </div>
  );
};
