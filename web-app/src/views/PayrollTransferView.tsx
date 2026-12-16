import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SqlPreviewPanel } from '../components/SqlPreviewPanel';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import {
  beginTransaction,
  commitTransaction,
  createSavepoint,
  executeNonQuery,
  executeQuery,
  isTransactionActive,
  rollbackToSavepoint,
  rollbackTransaction,
} from '../db/database';
import type { BankAccountRow, TxLogEntry } from '../db/types';
import { ORACLE_TCL_PREVIEW, TX_QUERIES } from '../queries/txQueries';
import { formatCurrency, formatTimeNow } from '../utils/formatters';

interface PayrollTransferViewProps {
  dbVersion: number;
  onDatabaseMutated: () => void;
}

/**
 * Tab 3: Lecture 7 — ACID Payroll Transfer & Savepoint Console.
 * Executes real SQLite TCL (BEGIN, SAVEPOINT, ROLLBACK TO SAVEPOINT, COMMIT, ROLLBACK)
 * against bank_accounts and payroll_transfers with strict constraint enforcement.
 */
export const PayrollTransferView: React.FC<PayrollTransferViewProps> = ({
  dbVersion,
  onDatabaseMutated,
}) => {
  const [localRefresh, setLocalRefresh] = useState(0);
  const [selectedEmpAccId, setSelectedEmpAccId] = useState<number>(4); // Default: Omar Khaled
  const [salaryAmount, setSalaryAmount] = useState<string>('16500');
  const [bonusAmount, setBonusAmount] = useState<string>('2500');
  const [hasSalaryInTx, setHasSalaryInTx] = useState(false);
  const [hasSavepoint, setHasSavepoint] = useState(false);
  const [hasBonusInTx, setHasBonusInTx] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'warning' | 'info';
    text: string;
  } | null>(null);
  const [logs, setLogs] = useState<TxLogEntry[]>([]);

  const txOpen = isTransactionActive();

  const accounts: BankAccountRow[] = useMemo(() => {
    const res = executeQuery(TX_QUERIES.fetchAccounts);
    if (!res.ok) {
      return [];
    }
    return res.result.rows.map((row) => ({
      account_id: Number(row[0]),
      account_no: String(row[1]),
      owner_name: String(row[2]),
      account_type: String(row[3]) as 'COMPANY' | 'EMPLOYEE',
      emp_id: row[4] === null ? null : Number(row[4]),
      balance: Number(row[5]),
      status: String(row[6]) as 'ACTIVE' | 'FROZEN',
      salary: row[7] === null ? null : Number(row[7]),
      job_title: row[8] === null ? null : String(row[8]),
    }));
  }, [dbVersion, localRefresh]);

  const transfersRes = useMemo(() => {
    return executeQuery(TX_QUERIES.fetchTransfers);
  }, [dbVersion, localRefresh]);

  const treasury = accounts.find((acc) => acc.account_id === 1);
  const employeeAccounts = accounts.filter((acc) => acc.account_type === 'EMPLOYEE');
  const selectedAccount =
    employeeAccounts.find((acc) => acc.account_id === selectedEmpAccId) ?? employeeAccounts[0];

  function appendLog(sql: string, outcome: TxLogEntry['outcome'], message: string): void {
    setLogs((prev) => [
      {
        id: prev.length + 1,
        timestamp: formatTimeNow(),
        sql,
        outcome,
        message,
      },
      ...prev,
    ]);
  }

  function refreshView(notifyParent = true): void {
    setLocalRefresh((prev) => prev + 1);
    if (notifyParent) {
      onDatabaseMutated();
    }
  }

  function getNextTransferId(): number {
    const res = executeQuery(TX_QUERIES.nextTransferId);
    if (!res.ok || res.result.rows.length === 0) {
      return Date.now();
    }
    return Number(res.result.rows[0][0] ?? 1);
  }

  function handleSelectEmployee(accountId: number): void {
    setSelectedEmpAccId(accountId);
    const found = employeeAccounts.find((acc) => acc.account_id === accountId);
    if (found && found.salary) {
      setSalaryAmount(String(found.salary));
    }
  }

  function clearStepFlags(): void {
    setHasSalaryInTx(false);
    setHasSavepoint(false);
    setHasBonusInTx(false);
  }

  /** Performs debit, credit, and transfer log inside an already-open transaction. */
  function runTransferSteps(
    targetAcc: BankAccountRow,
    amount: number,
    transferType: 'SALARY' | 'BONUS',
    note: string
  ): { ok: true } | { ok: false; error: string } {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Transfer amount must be strictly positive (> 0).' };
    }
    if (targetAcc.status === 'FROZEN') {
      return {
        ok: false,
        error: `Business Rule Violation: Account ${targetAcc.account_no} (${targetAcc.owner_name}) is FROZEN.`,
      };
    }

    const debit = executeNonQuery(TX_QUERIES.debitAccount, [amount, 1]);
    if (!debit.ok) {
      return {
        ok: false,
        error: `Treasury Debit Failed (${debit.error}) — CHECK (balance >= 0) prevented overdraft.`,
      };
    }

    const credit = executeNonQuery(TX_QUERIES.creditAccount, [amount, targetAcc.account_id]);
    if (!credit.ok) {
      return { ok: false, error: `Recipient Credit Failed: ${credit.error}` };
    }

    const nextId = getNextTransferId();
    const insert = executeNonQuery(TX_QUERIES.insertTransfer, [
      nextId,
      1,
      targetAcc.account_id,
      amount,
      transferType,
      'COMMITTED',
      note,
    ]);
    if (!insert.ok) {
      return { ok: false, error: `Transfer Audit Insert Failed: ${insert.error}` };
    }

    return { ok: true };
  }

  // --- Interactive Step-by-Step ACID Console Handlers ---

  function handleBeginTx(): void {
    const res = beginTransaction();
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    clearStepFlags();
    appendLog('BEGIN TRANSACTION;', 'INFO', 'Explicit transaction opened. Isolation active.');
    setFeedback({
      tone: 'info',
      text: 'Transaction started. Any updates now are uncommitted until you click COMMIT or ROLLBACK.',
    });
    refreshView(false);
  }

  function handleExecuteSalary(): void {
    if (!selectedAccount) {
      return;
    }
    if (!isTransactionActive()) {
      setFeedback({ tone: 'warning', text: 'Click Step 1: BEGIN TRANSACTION first.' });
      return;
    }
    const amt = Number(salaryAmount);
    const outcome = runTransferSteps(
      selectedAccount,
      amt,
      'SALARY',
      `Monthly Salary - ${selectedAccount.owner_name}`
    );

    if (!outcome.ok) {
      rollbackTransaction();
      clearStepFlags();
      appendLog(
        `UPDATE bank_accounts SET balance = balance - ${amt} WHERE account_id = 1;`,
        'ERROR',
        `${outcome.error} -> Automatic ROLLBACK executed.`
      );
      setFeedback({
        tone: 'error',
        text: `${outcome.error} Executed full ROLLBACK to preserve Atomicity.`,
      });
      refreshView();
      return;
    }

    setHasSalaryInTx(true);
    appendLog(
      `UPDATE bank_accounts (-${amt} Treasury, +${amt} ${selectedAccount.account_no});`,
      'SUCCESS',
      `Salary transfer staged (uncommitted) for ${selectedAccount.owner_name}.`
    );
    setFeedback({
      tone: 'info',
      text: `Salary (${formatCurrency(amt)}) staged! Create a SAVEPOINT or COMMIT.`,
    });
    refreshView(false);
  }

  function handleCreateSavepoint(): void {
    const res = createSavepoint('sp_after_salary');
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    setHasSavepoint(true);
    appendLog(
      'SAVEPOINT sp_after_salary;',
      'INFO',
      'Checkpoint created! Later bonus errors can roll back safely to here.'
    );
    setFeedback({
      tone: 'info',
      text: 'SAVEPOINT sp_after_salary created. You may now apply a bonus or commit.',
    });
  }

  function handleApplyBonus(): void {
    if (!selectedAccount) {
      return;
    }
    if (!isTransactionActive()) {
      setFeedback({ tone: 'warning', text: 'Open a transaction first.' });
      return;
    }
    const amt = Number(bonusAmount);
    const outcome = runTransferSteps(
      selectedAccount,
      amt,
      'BONUS',
      `Performance Bonus - ${selectedAccount.owner_name}`
    );

    if (!outcome.ok) {
      appendLog(
        `UPDATE bank_accounts (-${amt} Bonus);`,
        'ERROR',
        `${outcome.error} (Use Rollback to Savepoint or Full Rollback).`
      );
      setFeedback({ tone: 'error', text: outcome.error });
      return;
    }

    setHasBonusInTx(true);
    appendLog(
      `UPDATE bank_accounts (-${amt} Treasury, +${amt} ${selectedAccount.account_no}) [BONUS];`,
      'SUCCESS',
      `Bonus (${formatCurrency(amt)}) staged inside transaction.`
    );
    setFeedback({
      tone: 'warning',
      text: `Bonus staged (uncommitted). Click "Rollback to Savepoint" to undo just the bonus, or "COMMIT" to keep both.`,
    });
    refreshView(false);
  }

  function handleRollbackToSavepoint(): void {
    const res = rollbackToSavepoint('sp_after_salary');
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    setHasBonusInTx(false);
    appendLog(
      'ROLLBACK TO SAVEPOINT sp_after_salary;',
      'INFO',
      'Bonus undone! Salary transfer before the savepoint remains intact.'
    );
    setFeedback({
      tone: 'success',
      text: 'Partial Rollback succeeded: Bonus was undone, Salary remains staged. Click COMMIT to finalize.',
    });
    refreshView(false);
  }

  function handleCommit(): void {
    const res = commitTransaction();
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    clearStepFlags();
    appendLog('COMMIT;', 'SUCCESS', 'All staged changes permanently saved to database.');
    setFeedback({
      tone: 'success',
      text: 'COMMIT succeeded! Balances and audit ledger updated durably.',
    });
    refreshView();
  }

  function handleFullRollback(): void {
    const res = rollbackTransaction();
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    clearStepFlags();
    appendLog('ROLLBACK;', 'INFO', 'All uncommitted changes discarded cleanly.');
    setFeedback({
      tone: 'warning',
      text: 'Full ROLLBACK executed — balances restored to pre-transaction state.',
    });
    refreshView();
  }

  // --- One-Click Guided ACID Demos (for crisp live presentation) ---

  function ensureCleanTxForDemo(): void {
    if (isTransactionActive()) {
      rollbackTransaction();
    }
    clearStepFlags();
  }

  function runInsufficientFundsDemo(): void {
    ensureCleanTxForDemo();
    const target = selectedAccount ?? employeeAccounts[0];
    if (!target) {
      return;
    }
    beginTransaction();
    appendLog('BEGIN TRANSACTION;', 'INFO', '[Demo] Testing CHECK (balance >= 0) constraint...');
    const outcome = runTransferSteps(target, 999999, 'SALARY', 'Overdraft Test');
    if (!outcome.ok) {
      rollbackTransaction();
      appendLog(
        `UPDATE bank_accounts SET balance = balance - 999999 WHERE account_id = 1; -> ROLLBACK;`,
        'ERROR',
        outcome.error
      );
      setFeedback({
        tone: 'error',
        text: `Atomicity Demo Passed! 999,999 EGP debit violated CHECK (balance >= 0). Full ROLLBACK restored Treasury to ${formatCurrency(treasury?.balance)}.`,
      });
    }
    refreshView();
  }

  function runFrozenAccountDemo(): void {
    ensureCleanTxForDemo();
    const frozenAcc = accounts.find((acc) => acc.status === 'FROZEN');
    if (!frozenAcc) {
      return;
    }
    setSelectedEmpAccId(frozenAcc.account_id);
    beginTransaction();
    appendLog(
      'BEGIN TRANSACTION;',
      'INFO',
      `[Demo] Transferring to ${frozenAcc.account_no} (${frozenAcc.owner_name}, status=FROZEN)...`
    );

    // Stage Treasury debit first to prove ROLLBACK reverts it!
    executeNonQuery(TX_QUERIES.debitAccount, [11000, 1]);
    appendLog('UPDATE bank_accounts SET balance = balance - 11000 WHERE account_id = 1;', 'INFO', 'Treasury debited temporarily...');

    const outcome = runTransferSteps(frozenAcc, 11000, 'SALARY', 'Frozen Account Test');
    if (!outcome.ok) {
      rollbackTransaction();
      appendLog('ROLLBACK;', 'ERROR', `${outcome.error} Treasury debit reverted!`);
      setFeedback({
        tone: 'error',
        text: `Frozen Account Demo Passed! Step 1 debited Treasury, Step 2 rejected ${frozenAcc.account_no} (FROZEN), and ROLLBACK atomically restored Treasury!`,
      });
    }
    refreshView();
  }

  function runSavepointDemo(): void {
    ensureCleanTxForDemo();
    const target = accounts.find((acc) => acc.account_id === 5) ?? selectedAccount; // Nour El-Din
    if (!target) {
      return;
    }
    setSelectedEmpAccId(target.account_id);
    const sal = target.salary ?? 15000;
    setSalaryAmount(String(sal));

    beginTransaction();
    const salOutcome = runTransferSteps(target, sal, 'SALARY', `Demo Salary - ${target.owner_name}`);
    if (!salOutcome.ok) {
      rollbackTransaction();
      setFeedback({ tone: 'error', text: salOutcome.error });
      refreshView();
      return;
    }

    createSavepoint('sp_after_salary');
    runTransferSteps(target, 50000, 'BONUS', 'Accidental 50k Bonus');
    rollbackToSavepoint('sp_after_salary');
    commitTransaction();

    appendLog(
      `BEGIN -> Salary(${sal}) -> SAVEPOINT sp_after_salary -> Bonus(50000) -> ROLLBACK TO SAVEPOINT -> COMMIT;`,
      'SUCCESS',
      `Committed ${formatCurrency(sal)} salary to ${target.owner_name}; 50,000 EGP bonus discarded.`
    );
    setFeedback({
      tone: 'success',
      text: `SAVEPOINT Demo Passed! ${target.owner_name} received ${formatCurrency(sal)} salary, while the accidental 50,000 EGP bonus was rolled back before COMMIT.`,
    });
    refreshView();
  }

  return (
    <div className="section-stack">
      {/* Live Account Balances */}
      <div className="two-col-grid">
        <StatCard
          label={`Company Treasury (${treasury?.account_no ?? 'ACC-COMP-001'})`}
          value={formatCurrency(treasury?.balance)}
          subtitle={
            txOpen
              ? 'TX ACTIVE — Showing uncommitted live balance'
              : 'Committed & durable balance'
          }
          tone={txOpen ? 'amber' : 'emerald'}
          icon={<StatusBadge label={txOpen ? 'TX ACTIVE' : 'ACTIVE'} />}
        />

        {selectedAccount && (
          <StatCard
            label={`Recipient: ${selectedAccount.owner_name} (${selectedAccount.account_no})`}
            value={formatCurrency(selectedAccount.balance)}
            subtitle={`${selectedAccount.job_title ?? 'Staff'} • Base Salary: ${formatCurrency(selectedAccount.salary)}`}
            tone={selectedAccount.status === 'FROZEN' ? 'slate' : 'blue'}
            icon={<StatusBadge label={selectedAccount.status} />}
          />
        )}
      </div>

      {feedback && (
        <div className={`alert alert--${feedback.tone}`}>
          {feedback.tone === 'success' ? (
            <CheckCircle2 size={18} />
          ) : feedback.tone === 'error' ? (
            <ShieldAlert size={18} />
          ) : (
            <AlertTriangle size={18} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Interactive Step-by-Step ACID Console */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <ArrowRightLeft size={18} /> Interactive ACID &amp; SAVEPOINT Console
            </h2>
            <p className="card__subtitle">
              Execute real SQLite transactions step-by-step. Watch balances update live inside{' '}
              <code>BEGIN</code> and revert on <code>ROLLBACK</code>.
            </p>
          </div>
          <StatusBadge label={txOpen ? 'TX ACTIVE' : 'IDLE'} />
        </div>

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label className="field__label" htmlFor="emp-account-select">
              Recipient Employee Account
            </label>
            <select
              id="emp-account-select"
              className="select"
              value={selectedAccount?.account_id ?? ''}
              onChange={(e) => handleSelectEmployee(Number(e.target.value))}
              disabled={txOpen}
            >
              {employeeAccounts.map((acc) => (
                <option key={acc.account_id} value={acc.account_id}>
                  {acc.owner_name} ({acc.account_no}) — {acc.status}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="salary-input">
              Salary Amount (EGP)
            </label>
            <input
              id="salary-input"
              type="number"
              className="input"
              value={salaryAmount}
              onChange={(e) => setSalaryAmount(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="bonus-input">
              Optional Bonus Amount (EGP)
            </label>
            <input
              id="bonus-input"
              type="number"
              className="input"
              value={bonusAmount}
              onChange={(e) => setBonusAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="toolbar" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleBeginTx}
            disabled={txOpen}
          >
            1. BEGIN TRANSACTION
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleExecuteSalary}
            disabled={!txOpen || hasSalaryInTx}
          >
            2. Stage Salary
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleCreateSavepoint}
            disabled={!txOpen || hasSavepoint}
          >
            3. SAVEPOINT sp_after_salary
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleApplyBonus}
            disabled={!txOpen || hasBonusInTx}
          >
            4. Stage Bonus
          </button>
          <button
            type="button"
            className="btn btn--warning"
            onClick={handleRollbackToSavepoint}
            disabled={!txOpen || !hasSavepoint || !hasBonusInTx}
          >
            <RotateCcw size={14} /> Rollback Bonus to Savepoint
          </button>
          <button
            type="button"
            className="btn btn--success"
            onClick={handleCommit}
            disabled={!txOpen}
          >
            5. COMMIT
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={handleFullRollback}
            disabled={!txOpen}
          >
            Full ROLLBACK
          </button>
        </div>

        <div
          style={{
            borderTop: '1px solid #e2e8f0',
            paddingTop: 14,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>
            One-Click Defense Demos:
          </span>
          <button type="button" className="btn" onClick={runInsufficientFundsDemo}>
            Demo: Insufficient Funds (CHECK -&gt; ROLLBACK)
          </button>
          <button type="button" className="btn" onClick={runFrozenAccountDemo}>
            Demo: Frozen Account #110 (ROLLBACK)
          </button>
          <button type="button" className="btn" onClick={runSavepointDemo}>
            Demo: SAVEPOINT Partial Rollback -&gt; COMMIT
          </button>
        </div>
      </section>

      {/* Transaction Log + Ledger */}
      <div className="two-col-grid">
        <section className="card">
          <div className="card__header">
            <h3 className="card__title">Transaction Execution Log</h3>
          </div>
          <div className="tx-log">
            {logs.length === 0 ? (
              <div style={{ color: '#94a3b8' }}>
                No TCL operations executed yet. Start a transaction or click a demo button above.
              </div>
            ) : (
              logs.map((entry) => (
                <div key={entry.id} className={`tx-log__entry tx-log__entry--${entry.outcome}`}>
                  <div>
                    <span className="tx-log__time">[{entry.timestamp}]</span>
                    <code>{entry.sql}</code>
                  </div>
                  <div className="tx-log__msg">{entry.message}</div>
                </div>
              ))
            )}
          </div>
        </section>

        <SqlPreviewPanel
          title="Oracle TCL vs. SQLite Pattern"
          oracleSql={ORACLE_TCL_PREVIEW.oracleSql}
          sqliteSql={ORACLE_TCL_PREVIEW.sqliteSql}
          oracleNote={ORACLE_TCL_PREVIEW.oracleNote}
        />
      </div>

      <section className="card">
        <div className="card__header">
          <div>
            <h3 className="card__title">Payroll Transfers Ledger (payroll_transfers)</h3>
            <p className="card__subtitle">
              Live audit table showing committed payroll transfers ordered newest first.
            </p>
          </div>
        </div>
        {transfersRes.ok ? (
          <DataTable
            columns={transfersRes.result.columns}
            rows={transfersRes.result.rows}
            compact
          />
        ) : (
          <div className="alert alert--error">{transfersRes.error}</div>
        )}
      </section>
    </div>
  );
};
