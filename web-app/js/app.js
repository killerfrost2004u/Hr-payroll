/**
 * Smart HR & Payroll — Vanilla JS Application Controller.
 * Drives the 3 tabs: Employees, Reports, and Payroll Transfer.
 */
(function () {
  const DB = window.HR_DB;
  const Q = window.HR_QUERIES;
  const UI = window.HR_UI;

  const ICONS = {
    users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    building: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/></svg>`,
    banknote: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`,
    checkCircle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`,
    search: `<svg width="15" height="15" class="search-box__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    transfer: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>`,
    undo: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
    alert: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`,
    shieldAlert: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>`,
  };

  const state = {
    dbReady: false,
    activeTab: 'employees',
    searchText: '',
    deptFilter: 'ALL',
    selectedReportId: Q.BUSINESS_REPORTS[0].id,
    useAltHistorySql: false,
    selectedEmpAccId: 4, // Omar Khaled
    salaryAmount: '16500',
    bonusAmount: '0',
    stepMode: false,
    salaryStaged: false,
    bonusStaged: false,
    txStatus: 'Ready',
    feedback: null, // { tone, text } | null
    logs: [], // [{ id, timestamp, outcome, message }]
  };

  const mainEl = document.getElementById('app-main');
  const resetBtn = document.getElementById('reset-db-btn');
  const resetLabel = document.getElementById('reset-db-label');
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));

  /* --------------------------------------------------------------------------
   * Shared helpers
   * -------------------------------------------------------------------------- */
  function addLog(outcome, message) {
    state.logs = [
      {
        id: Date.now() + state.logs.length,
        timestamp: UI.formatTimeNow(),
        outcome,
        message,
      },
      ...state.logs,
    ].slice(0, 4);
  }

  function updateTabBar() {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === state.activeTab;
      btn.classList.toggle('is-active', isActive);
    });
  }

  function fetchAccounts() {
    const res = DB.executeQuery(Q.TRANSFER_QUERIES.fetchAccounts);
    if (!res.ok) {
      return [];
    }
    return res.result.rows.map((row) => ({
      account_id: Number(row[0]),
      account_no: String(row[1]),
      owner_name: String(row[2]),
      account_type: String(row[3]),
      emp_id: row[4] === null ? null : Number(row[4]),
      balance: Number(row[5]),
      status: String(row[6]),
      salary: row[7] === null ? null : Number(row[7]),
      job_title: row[8] === null ? null : String(row[8]),
    }));
  }

  function getNextTransferId() {
    const res = DB.executeQuery(Q.TRANSFER_QUERIES.nextTransferId);
    if (!res.ok || res.result.rows.length === 0) {
      return Date.now();
    }
    return Number(res.result.rows[0][0] ?? 1);
  }

  function renderFeedbackAlert() {
    if (!state.feedback) {
      return '';
    }
    const { tone, text } = state.feedback;
    const icon =
      tone === 'success' ? ICONS.checkCircle : tone === 'error' ? ICONS.shieldAlert : ICONS.alert;
    return `
      <div class="alert alert--${UI.escapeHtml(tone)}">
        ${icon}
        <span>${UI.escapeHtml(text)}</span>
      </div>
    `;
  }

  /* --------------------------------------------------------------------------
   * Tab 1: Employees & Account Directory
   * -------------------------------------------------------------------------- */
  function buildEmployeesTableHtml() {
    const trimmed = state.searchText.trim();
    const dirRes = DB.executeQuery(Q.EMPLOYEES_DIRECTORY_QUERY.sql, [
      trimmed,
      trimmed,
      state.deptFilter,
      state.deptFilter,
      state.deptFilter,
    ]);
    if (!dirRes.ok) {
      return `<div class="alert alert--error">${UI.escapeHtml(dirRes.error)}</div>`;
    }
    return UI.renderDataTable({
      columns: dirRes.result.columns,
      rows: dirRes.result.rows,
      emptyMessage: 'No employees match your search or department filter.',
    });
  }

  function renderEmployeesTab() {
    const statsRes = DB.executeQuery(Q.DASHBOARD_STATS_QUERY);
    const statsRow = statsRes.ok && statsRes.result.rows.length > 0 ? statsRes.result.rows[0] : [0, 0, 0, 0];

    const deptsRes = DB.executeQuery(Q.DEPARTMENT_OPTIONS_QUERY);
    const deptOptionsHtml = (deptsRes.ok ? deptsRes.result.rows : [])
      .map((row) => {
        const id = String(row[0] ?? '');
        const name = String(row[1] ?? '');
        const selected = state.deptFilter === id ? 'selected' : '';
        return `<option value="${UI.escapeHtml(id)}" ${selected}>${UI.escapeHtml(name)}</option>`;
      })
      .join('');

    mainEl.innerHTML = `
      <div class="section-stack">
        <div class="stats-grid">
          ${UI.renderStatCard({
            label: 'Active Employees',
            value: String(Number(statsRow[0] ?? 0)),
            subtitle: 'Total active staff',
            iconHtml: ICONS.users,
            tone: 'blue',
          })}
          ${UI.renderStatCard({
            label: 'Company Treasury',
            value: UI.formatCurrency(Number(statsRow[1] ?? 0)),
            subtitle: 'Available company funds',
            iconHtml: ICONS.building,
            tone: 'emerald',
          })}
          ${UI.renderStatCard({
            label: 'Monthly Payroll',
            value: UI.formatCurrency(Number(statsRow[2] ?? 0)),
            subtitle: 'Total monthly base salaries',
            iconHtml: ICONS.banknote,
            tone: 'amber',
          })}
          ${UI.renderStatCard({
            label: 'Completed Transfers',
            value: String(Number(statsRow[3] ?? 0)),
            subtitle: 'Successful payroll payouts',
            iconHtml: ICONS.checkCircle,
            tone: 'slate',
          })}
        </div>

        <section class="card">
          <div class="card__header">
            <h2 class="card__title">Employee &amp; Account Directory</h2>
          </div>

          <div class="toolbar" style="margin-bottom: 14px;">
            <div class="toolbar__grow search-box">
              ${ICONS.search}
              <input
                id="emp-search-input"
                type="text"
                class="input search-box__input"
                placeholder="Search employee name or job title..."
                value="${UI.escapeHtml(state.searchText)}"
              />
            </div>

            <select id="dept-filter-select" class="select" aria-label="Filter by department">
              <option value="ALL" ${state.deptFilter === 'ALL' ? 'selected' : ''}>All Departments</option>
              ${deptOptionsHtml}
              <option value="UNASSIGNED" ${state.deptFilter === 'UNASSIGNED' ? 'selected' : ''}>Unassigned</option>
            </select>
          </div>

          <div id="employees-table-slot">
            ${buildEmployeesTableHtml()}
          </div>

          ${UI.renderSqlToggle({
            id: 'employees',
            sql: Q.EMPLOYEES_DIRECTORY_QUERY.sql,
            oracleNote: Q.EMPLOYEES_DIRECTORY_QUERY.oracleNote,
          })}
        </section>
      </div>
    `;

    // Update only the table container on search/filter so the input keeps focus.
    const searchInput = document.getElementById('emp-search-input');
    const deptSelect = document.getElementById('dept-filter-select');
    const tableSlot = document.getElementById('employees-table-slot');

    searchInput.addEventListener('input', (event) => {
      state.searchText = event.target.value;
      tableSlot.innerHTML = buildEmployeesTableHtml();
    });

    deptSelect.addEventListener('change', (event) => {
      state.deptFilter = event.target.value;
      tableSlot.innerHTML = buildEmployeesTableHtml();
    });
  }

  /* --------------------------------------------------------------------------
   * Tab 2: Reports (5 core SQL reports)
   * -------------------------------------------------------------------------- */
  function renderReportsTab() {
    const activeReport =
      Q.BUSINESS_REPORTS.find((item) => item.id === state.selectedReportId) || Q.BUSINESS_REPORTS[0];
    const activeSql =
      activeReport.altSql && state.useAltHistorySql ? activeReport.altSql : activeReport.sql;
    const queryRes = DB.executeQuery(activeSql);

    const pillsHtml = Q.BUSINESS_REPORTS.map(
      (report) => `
        <button
          type="button"
          class="pill-btn ${report.id === activeReport.id ? 'is-active' : ''}"
          data-report-id="${UI.escapeHtml(report.id)}"
        >
          ${UI.escapeHtml(report.title)}
        </button>
      `
    ).join('');

    const altToggleHtml =
      activeReport.altToggleLabel && activeReport.altSql
        ? `
          <div class="mode-toggle-row" style="margin-bottom: 14px;">
            <button
              type="button"
              class="btn btn--sm ${!state.useAltHistorySql ? 'btn--primary' : ''}"
              data-history-mode="primary"
            >
              ${UI.escapeHtml(activeReport.altToggleLabel.primary)}
            </button>
            <button
              type="button"
              class="btn btn--sm ${state.useAltHistorySql ? 'btn--primary' : ''}"
              data-history-mode="secondary"
            >
              ${UI.escapeHtml(activeReport.altToggleLabel.secondary)}
            </button>
          </div>
        `
        : '';

    const resultHtml = queryRes.ok
      ? UI.renderDataTable({ columns: queryRes.result.columns, rows: queryRes.result.rows })
      : `<div class="alert alert--error">${ICONS.alert}<span>${UI.escapeHtml(queryRes.error)}</span></div>`;

    mainEl.innerHTML = `
      <div class="section-stack">
        <section class="card">
          <div class="card__header">
            <div>
              <h2 class="card__title">HR &amp; Payroll Reports</h2>
              <p class="card__subtitle">${UI.escapeHtml(activeReport.description)}</p>
            </div>
          </div>

          <div class="filter-pills" style="margin-bottom: 16px;">
            ${pillsHtml}
          </div>

          ${altToggleHtml}
          ${resultHtml}

          ${UI.renderSqlToggle({
            id: `report-${activeReport.id}-${state.useAltHistorySql ? 'alt' : 'main'}`,
            sql: activeSql,
            oracleNote: activeReport.oracleNote || '',
          })}
        </section>
      </div>
    `;

    mainEl.querySelectorAll('[data-report-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedReportId = btn.dataset.reportId;
        state.useAltHistorySql = false;
        renderReportsTab();
      });
    });

    mainEl.querySelectorAll('[data-history-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.useAltHistorySql = btn.dataset.historyMode === 'secondary';
        renderReportsTab();
      });
    });
  }

  /* --------------------------------------------------------------------------
   * Tab 3: Payroll Transfer (Quick Atomic & Step-by-Step Savepoint Mode)
   * -------------------------------------------------------------------------- */
  function applyAccountTransfer(targetAcc, amount, transferType, note) {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Amount must be greater than 0.' };
    }
    if (targetAcc.status === 'FROZEN') {
      return {
        ok: false,
        error: `Account ${targetAcc.account_no} (${targetAcc.owner_name}) is FROZEN and cannot receive payouts.`,
      };
    }

    const debit = DB.executeNonQuery(Q.TRANSFER_QUERIES.debitAccount, [amount, 1]);
    if (!debit.ok) {
      return { ok: false, error: 'Insufficient Treasury funds (balance cannot go below 0).' };
    }

    const credit = DB.executeNonQuery(Q.TRANSFER_QUERIES.creditAccount, [amount, targetAcc.account_id]);
    if (!credit.ok) {
      return { ok: false, error: `Failed to credit recipient: ${credit.error}` };
    }

    const nextId = getNextTransferId();
    const insert = DB.executeNonQuery(Q.TRANSFER_QUERIES.insertTransfer, [
      nextId,
      1,
      targetAcc.account_id,
      amount,
      transferType,
      'COMMITTED',
      note,
    ]);
    if (!insert.ok) {
      return { ok: false, error: `Failed to record transfer: ${insert.error}` };
    }

    return { ok: true };
  }

  function handleQuickTransfer(selectedAccount) {
    if (!selectedAccount || DB.isTransactionActive()) {
      return;
    }
    const salary = Number(state.salaryAmount);
    const bonus = Number(state.bonusAmount || '0');
    if (!Number.isFinite(bonus) || bonus < 0) {
      state.feedback = { tone: 'error', text: 'Bonus amount cannot be negative.' };
      renderPayrollTab();
      return;
    }

    const beginRes = DB.beginTransaction();
    if (!beginRes.ok) {
      state.feedback = { tone: 'error', text: beginRes.error };
      renderPayrollTab();
      return;
    }

    const salRes = applyAccountTransfer(
      selectedAccount,
      salary,
      'SALARY',
      `Monthly Salary - ${selectedAccount.owner_name}`
    );
    if (!salRes.ok) {
      DB.rollbackTransaction();
      state.txStatus = 'Rolled Back';
      addLog('ERROR', `${salRes.error} Rolled back cleanly.`);
      state.feedback = { tone: 'error', text: `${salRes.error} Transaction rolled back.` };
      renderPayrollTab();
      return;
    }

    if (bonus > 0) {
      const bonusRes = applyAccountTransfer(
        selectedAccount,
        bonus,
        'BONUS',
        `Performance Bonus - ${selectedAccount.owner_name}`
      );
      if (!bonusRes.ok) {
        DB.rollbackTransaction();
        state.txStatus = 'Rolled Back';
        addLog('ERROR', `${bonusRes.error} Rolled back cleanly.`);
        state.feedback = { tone: 'error', text: `${bonusRes.error} Transaction rolled back.` };
        renderPayrollTab();
        return;
      }
    }

    const commitRes = DB.commitTransaction();
    if (!commitRes.ok) {
      DB.rollbackTransaction();
      state.txStatus = 'Rolled Back';
      state.feedback = { tone: 'error', text: commitRes.error };
      renderPayrollTab();
      return;
    }

    const total = salary + bonus;
    state.txStatus = 'Committed';
    addLog('SUCCESS', `Committed ${UI.formatCurrency(total)} to ${selectedAccount.owner_name}.`);
    state.feedback = {
      tone: 'success',
      text: `Transferred ${UI.formatCurrency(total)} to ${selectedAccount.owner_name} (${selectedAccount.account_no}).`,
    };
    renderPayrollTab();
  }

  function handleStartAndDeductSalary(selectedAccount) {
    if (!selectedAccount || DB.isTransactionActive()) {
      return;
    }
    const salary = Number(state.salaryAmount);
    const beginRes = DB.beginTransaction();
    if (!beginRes.ok) {
      state.feedback = { tone: 'error', text: beginRes.error };
      renderPayrollTab();
      return;
    }

    const salRes = applyAccountTransfer(
      selectedAccount,
      salary,
      'SALARY',
      `Monthly Salary - ${selectedAccount.owner_name}`
    );
    if (!salRes.ok) {
      DB.rollbackTransaction();
      state.salaryStaged = false;
      state.bonusStaged = false;
      state.txStatus = 'Rolled Back';
      addLog('ERROR', `${salRes.error} Transaction rolled back.`);
      state.feedback = { tone: 'error', text: `${salRes.error} Transaction rolled back.` };
      renderPayrollTab();
      return;
    }

    DB.createSavepoint('sp_after_salary');
    state.salaryStaged = true;
    state.bonusStaged = false;
    state.txStatus = 'In Progress';
    addLog('INFO', `Salary (${UI.formatCurrency(salary)}) deducted & SAVEPOINT created.`);
    state.feedback = {
      tone: 'info',
      text: `Salary (${UI.formatCurrency(salary)}) staged and Savepoint created. Add an optional bonus or confirm transfer.`,
    };
    renderPayrollTab();
  }

  function handleAddOptionalBonus(selectedAccount) {
    if (!selectedAccount || !DB.isTransactionActive() || !state.salaryStaged) {
      return;
    }
    const bonus = Number(state.bonusAmount);
    if (!Number.isFinite(bonus) || bonus <= 0) {
      state.feedback = { tone: 'warning', text: 'Enter a Bonus Amount greater than 0 first.' };
      renderPayrollTab();
      return;
    }

    const bonusRes = applyAccountTransfer(
      selectedAccount,
      bonus,
      'BONUS',
      `Performance Bonus - ${selectedAccount.owner_name}`
    );
    if (!bonusRes.ok) {
      addLog('ERROR', `${bonusRes.error} Use Undo Bonus or Cancel All.`);
      state.feedback = { tone: 'error', text: bonusRes.error };
      renderPayrollTab();
      return;
    }

    state.bonusStaged = true;
    addLog('INFO', `Bonus (${UI.formatCurrency(bonus)}) added after savepoint.`);
    state.feedback = {
      tone: 'warning',
      text: `Bonus (${UI.formatCurrency(bonus)}) added. Confirm Transfer to commit, or Undo Bonus to revert just the bonus.`,
    };
    renderPayrollTab();
  }

  function handleUndoBonusToSavepoint() {
    if (!DB.isTransactionActive() || !state.bonusStaged) {
      return;
    }
    const res = DB.rollbackToSavepoint('sp_after_salary');
    if (!res.ok) {
      state.feedback = { tone: 'error', text: res.error };
      renderPayrollTab();
      return;
    }
    state.bonusStaged = false;
    addLog('INFO', 'Rolled back bonus to Savepoint; salary remains staged.');
    state.feedback = {
      tone: 'info',
      text: 'Bonus undone using Savepoint. Salary deduction is still ready to commit.',
    };
    renderPayrollTab();
  }

  function handleCancelAllRollback() {
    if (!DB.isTransactionActive()) {
      return;
    }
    DB.rollbackTransaction();
    state.salaryStaged = false;
    state.bonusStaged = false;
    state.txStatus = 'Rolled Back';
    addLog('INFO', 'Full ROLLBACK executed — balances restored.');
    state.feedback = {
      tone: 'warning',
      text: 'Transaction cancelled and rolled back. All balances restored.',
    };
    renderPayrollTab();
  }

  function handleConfirmCommit() {
    if (!DB.isTransactionActive()) {
      return;
    }
    const res = DB.commitTransaction();
    if (!res.ok) {
      state.feedback = { tone: 'error', text: res.error };
      renderPayrollTab();
      return;
    }
    state.salaryStaged = false;
    state.bonusStaged = false;
    state.txStatus = 'Committed';
    addLog('SUCCESS', 'Transfer committed permanently.');
    state.feedback = { tone: 'success', text: 'Transfer confirmed and committed.' };
    renderPayrollTab();
  }

  function renderPayrollTab() {
    const accounts = fetchAccounts();
    const treasury = accounts.find((acc) => acc.account_id === 1);
    const employeeAccounts = accounts.filter((acc) => acc.account_type === 'EMPLOYEE');
    const selectedAccount =
      employeeAccounts.find((acc) => acc.account_id === state.selectedEmpAccId) || employeeAccounts[0];
    const txOpen = DB.isTransactionActive();
    const effectiveStatus = txOpen ? 'In Progress' : state.txStatus;

    const employeeOptionsHtml = employeeAccounts
      .map(
        (acc) => `
          <option value="${acc.account_id}" ${selectedAccount && acc.account_id === selectedAccount.account_id ? 'selected' : ''}>
            ${UI.escapeHtml(acc.owner_name)} (${UI.escapeHtml(acc.account_no)}) — ${UI.escapeHtml(acc.status)}
          </option>
        `
      )
      .join('');

    const actionButtonsHtml = !state.stepMode
      ? `
        <div class="toolbar">
          <button id="btn-quick-transfer" type="button" class="btn btn--success" ${txOpen ? 'disabled' : ''}>
            Transfer &amp; Commit
          </button>
        </div>
      `
      : `
        <div class="toolbar">
          <button id="btn-step-salary" type="button" class="btn btn--primary" ${txOpen ? 'disabled' : ''}>
            1. Start &amp; Deduct Salary (Creates Savepoint)
          </button>
          <button id="btn-step-bonus" type="button" class="btn" ${!txOpen || !state.salaryStaged || state.bonusStaged ? 'disabled' : ''}>
            2. Add Optional Bonus
          </button>
          <button id="btn-step-undo-bonus" type="button" class="btn btn--warning" ${!txOpen || !state.bonusStaged ? 'disabled' : ''}>
            ${ICONS.undo} Undo Bonus (Rollback to Savepoint)
          </button>
          <button id="btn-step-cancel" type="button" class="btn btn--danger" ${!txOpen ? 'disabled' : ''}>
            Cancel All (Full Rollback)
          </button>
          <button id="btn-step-commit" type="button" class="btn btn--success" ${!txOpen ? 'disabled' : ''}>
            Confirm Transfer (Commit)
          </button>
        </div>
      `;

    const logsHtml =
      state.logs.length > 0
        ? `
          <div class="activity-log">
            ${state.logs
              .map(
                (entry) => `
                  <div class="activity-log__item activity-log__item--${UI.escapeHtml(entry.outcome)}">
                    <span class="activity-log__time">[${UI.escapeHtml(entry.timestamp)}]</span>
                    <span>${UI.escapeHtml(entry.message)}</span>
                  </div>
                `
              )
              .join('')}
          </div>
        `
        : '';

    const transfersRes = DB.executeQuery(Q.TRANSFER_QUERIES.fetchTransfers);
    const transfersTableHtml = transfersRes.ok
      ? UI.renderDataTable({
          columns: transfersRes.result.columns,
          rows: transfersRes.result.rows,
          compact: true,
        })
      : `<div class="alert alert--error">${UI.escapeHtml(transfersRes.error)}</div>`;

    mainEl.innerHTML = `
      <div class="section-stack">
        <div class="two-col-grid">
          ${UI.renderStatCard({
            label: `Company Treasury (${treasury ? treasury.account_no : 'ACC-COMP-001'})`,
            value: UI.formatCurrency(treasury ? treasury.balance : null),
            subtitle: txOpen ? 'Pending transaction changes' : 'Available company funds',
            tone: txOpen ? 'amber' : 'emerald',
            iconHtml: UI.renderStatusBadge(treasury ? treasury.status : 'ACTIVE'),
          })}
          ${
            selectedAccount
              ? UI.renderStatCard({
                  label: `${selectedAccount.owner_name} (${selectedAccount.account_no})`,
                  value: UI.formatCurrency(selectedAccount.balance),
                  subtitle: `${selectedAccount.job_title || 'Employee'} • Base Salary: ${UI.formatCurrency(selectedAccount.salary)}`,
                  tone: selectedAccount.status === 'FROZEN' ? 'slate' : 'blue',
                  iconHtml: UI.renderStatusBadge(selectedAccount.status),
                })
              : ''
          }
        </div>

        ${renderFeedbackAlert()}

        <section class="card">
          <div class="card__header">
            <div style="display: flex; align-items: center; gap: 10px;">
              <h2 class="card__title">${ICONS.transfer} Pay Salary / Bonus</h2>
              ${UI.renderStatusBadge(effectiveStatus)}
            </div>

            <div class="mode-toggle-row">
              <button id="mode-quick-btn" type="button" class="btn btn--sm ${!state.stepMode ? 'btn--primary' : ''}" ${txOpen ? 'disabled' : ''}>
                Quick Transfer
              </button>
              <button id="mode-step-btn" type="button" class="btn btn--sm ${state.stepMode ? 'btn--primary' : ''}" ${txOpen ? 'disabled' : ''}>
                Step-by-Step Mode
              </button>
            </div>
          </div>

          <div class="form-grid" style="margin-bottom: 16px;">
            <div class="field">
              <label class="field__label" for="emp-account-select">Employee Account</label>
              <select id="emp-account-select" class="select" ${txOpen ? 'disabled' : ''}>
                ${employeeOptionsHtml}
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="salary-input">Salary Amount (EGP)</label>
              <input id="salary-input" type="number" class="input" value="${UI.escapeHtml(state.salaryAmount)}" ${txOpen ? 'disabled' : ''} />
            </div>

            <div class="field">
              <label class="field__label" for="bonus-input">Optional Bonus (EGP)</label>
              <input id="bonus-input" type="number" class="input" value="${UI.escapeHtml(state.bonusAmount)}" ${state.bonusStaged ? 'disabled' : ''} />
            </div>
          </div>

          ${actionButtonsHtml}
          ${logsHtml}
        </section>

        <section class="card">
          <div class="card__header">
            <h3 class="card__title">Transfer History</h3>
          </div>

          ${transfersTableHtml}

          ${UI.renderSqlToggle({
            id: 'payroll-transfer',
            sql: Q.TRANSFER_QUERIES.transferSqlPreview,
            oracleNote: Q.TRANSFER_QUERIES.transferOracleNote,
          })}
        </section>
      </div>
    `;

    // Wire form controls
    document.getElementById('mode-quick-btn').addEventListener('click', () => {
      state.stepMode = false;
      renderPayrollTab();
    });
    document.getElementById('mode-step-btn').addEventListener('click', () => {
      state.stepMode = true;
      renderPayrollTab();
    });
    document.getElementById('emp-account-select').addEventListener('change', (event) => {
      const accountId = Number(event.target.value);
      state.selectedEmpAccId = accountId;
      const found = employeeAccounts.find((acc) => acc.account_id === accountId);
      if (found && found.salary) {
        state.salaryAmount = String(found.salary);
      }
      renderPayrollTab();
    });
    document.getElementById('salary-input').addEventListener('input', (event) => {
      state.salaryAmount = event.target.value;
    });
    document.getElementById('bonus-input').addEventListener('input', (event) => {
      state.bonusAmount = event.target.value;
    });

    // Wire action buttons
    const quickBtn = document.getElementById('btn-quick-transfer');
    if (quickBtn) {
      quickBtn.addEventListener('click', () => handleQuickTransfer(selectedAccount));
    }
    const stepSalaryBtn = document.getElementById('btn-step-salary');
    if (stepSalaryBtn) {
      stepSalaryBtn.addEventListener('click', () => handleStartAndDeductSalary(selectedAccount));
    }
    const stepBonusBtn = document.getElementById('btn-step-bonus');
    if (stepBonusBtn) {
      stepBonusBtn.addEventListener('click', () => handleAddOptionalBonus(selectedAccount));
    }
    const stepUndoBtn = document.getElementById('btn-step-undo-bonus');
    if (stepUndoBtn) {
      stepUndoBtn.addEventListener('click', handleUndoBonusToSavepoint);
    }
    const stepCancelBtn = document.getElementById('btn-step-cancel');
    if (stepCancelBtn) {
      stepCancelBtn.addEventListener('click', handleCancelAllRollback);
    }
    const stepCommitBtn = document.getElementById('btn-step-commit');
    if (stepCommitBtn) {
      stepCommitBtn.addEventListener('click', handleConfirmCommit);
    }
  }

  /* --------------------------------------------------------------------------
   * Render Router & Global Listeners
   * -------------------------------------------------------------------------- */
  function renderActiveTab() {
    updateTabBar();
    if (!state.dbReady) {
      return;
    }
    if (state.activeTab === 'employees') {
      renderEmployeesTab();
    } else if (state.activeTab === 'reports') {
      renderReportsTab();
    } else {
      renderPayrollTab();
    }
  }

  // Event delegation for collapsed "Show SQL" drawers across all tabs
  mainEl.addEventListener('click', (event) => {
    const toggleBtn = event.target.closest('[data-sql-toggle]');
    if (!toggleBtn) {
      return;
    }
    const panel = document.getElementById(`sql-panel-${toggleBtn.dataset.sqlToggle}`);
    if (!panel) {
      return;
    }
    const isNowOpen = panel.hidden;
    panel.hidden = !isNowOpen;
    toggleBtn.setAttribute('aria-expanded', String(isNowOpen));

    const labelEl = toggleBtn.querySelector('.sql-toggle__label');
    if (labelEl) {
      labelEl.textContent = isNowOpen ? 'Hide SQL' : 'Show SQL';
    }
    const chevronEl = toggleBtn.querySelector('.sql-toggle__chevron');
    if (chevronEl) {
      chevronEl.style.transform = isNowOpen ? 'rotate(180deg)' : '';
    }
  });

  // Tab navigation
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      renderActiveTab();
    });
  });

  // Reset Data button
  resetBtn.addEventListener('click', async () => {
    resetBtn.disabled = true;
    resetLabel.textContent = 'Resetting...';
    try {
      await DB.resetDB();
      state.salaryStaged = false;
      state.bonusStaged = false;
      state.txStatus = 'Ready';
      state.feedback = null;
      state.logs = [];
      renderActiveTab();
    } catch (err) {
      mainEl.innerHTML = `<div class="alert alert--error"><strong>Error:</strong> ${UI.escapeHtml(err.message || String(err))}</div>`;
    } finally {
      resetBtn.disabled = false;
      resetLabel.textContent = 'Reset Data';
    }
  });

  // Boot app
  async function boot() {
    try {
      await DB.initDB();
      state.dbReady = true;
      resetBtn.disabled = false;
      renderActiveTab();
    } catch (err) {
      mainEl.innerHTML = `<div class="alert alert--error"><strong>Error:</strong> ${UI.escapeHtml(err.message || String(err))}</div>`;
    }
  }

  boot();
})();
