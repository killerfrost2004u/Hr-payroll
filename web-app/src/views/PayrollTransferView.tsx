import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SqlToggle } from '../components/SqlToggle';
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
import type { ActivityLogEntry, BankAccountRow } from '../db/types';
import { TRANSFER_QUERIES } from '../queries/queries';
import { formatCurrency, formatTimeNow } from '../utils/formatters';

interface PayrollTransferViewProps {
  dbVersion: number;
  onDatabaseMutated: () => void;
}

type TxDisplayStatus = 'Ready' | 'In Progress' | 'Committed' | 'Rolled Back';

/**
 * Tab 3: Payroll Transfer.
 * Supports Quick Transfer (single atomic commit) and Step-by-Step Mode
 * (Salary + Savepoint -> Optional Bonus -> Undo Bonus or Confirm Commit).
 */
export const PayrollTransferView: React.FC<PayrollTransferViewProps> = ({
  dbVersion,
  onDatabaseMutated,
}) => {
  const [localRefresh, setLocalRefresh] = useState(0);
  const [selectedEmpAccId, setSelectedEmpAccId] = useState<number>(4); // Omar Khaled
  const [salaryAmount, setSalaryAmount] = useState<string>('16500');
  const [bonusAmount, setBonusAmount] = useState<string>('0');
  const [stepMode, setStepMode] = useState(false);

  const [salaryStaged, setSalaryStaged] = useState(false);
  const [bonusStaged, setBonusStaged] = useState(false);
  const [txStatus, setTxStatus] = useState<TxDisplayStatus>('Ready');
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'warning' | 'info';
    text: string;
  } | null>(null);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);

  const txOpen = isTransactionActive();
  const effectiveStatus: TxDisplayStatus = txOpen ? 'In Progress' : txStatus;

  const accounts: BankAccountRow[] = useMemo(() => {
    const res = executeQuery(TRANSFER_QUERIES.fetchAccounts);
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
    return executeQuery(TRANSFER_QUERIES.fetchTransfers);
  }, [dbVersion, localRefresh]);

  const treasury = accounts.find((acc) => acc.account_id === 1);
  const employeeAccounts = accounts.filter((acc) => acc.account_type === 'EMPLOYEE');
  const selectedAccount =
    employeeAccounts.find((acc) => acc.account_id === selectedEmpAccId) ?? employeeAccounts[0];

  function addLog(outcome: ActivityLogEntry['outcome'], message: string): void {
    setLogs((prev) =>
      [
        {
          id: Date.now() + prev.length,
          timestamp: formatTimeNow(),
          outcome,
          message,
        },
        ...prev,
      ].slice(0, 4)
    );
  }

  function refreshView(notifyParent = true): void {
    setLocalRefresh((prev) => prev + 1);
    if (notifyParent) {
      onDatabaseMutated();
    }
  }

  function getNextTransferId(): number {
    const res = executeQuery(TRANSFER_QUERIES.nextTransferId);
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

  /** Executes debit + credit + audit insert inside an active transaction. */
  function applyAccountTransfer(
    targetAcc: BankAccountRow,
    amount: number,
    transferType: 'SALARY' | 'BONUS',
    note: string
  ): { ok: true } | { ok: false; error: string } {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Amount must be greater than 0.' };
    }
    if (targetAcc.status === 'FROZEN') {
      return {
        ok: false,
        error: `Account ${targetAcc.account_no} (${targetAcc.owner_name}) is FROZEN and cannot receive payouts.`,
      };
    }

    const debit = executeNonQuery(TRANSFER_QUERIES.debitAccount, [amount, 1]);
    if (!debit.ok) {
      return {
        ok: false,
        error: 'Insufficient Treasury funds (balance cannot go below 0).',
      };
    }

    const credit = executeNonQuery(TRANSFER_QUERIES.creditAccount, [amount, targetAcc.account_id]);
    if (!credit.ok) {
      return { ok: false, error: `Failed to credit recipient: ${credit.error}` };
    }

    const nextId = getNextTransferId();
    const insert = executeNonQuery(TRANSFER_QUERIES.insertTransfer, [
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

  // --- Quick Transfer Mode (Default) ---
  function handleQuickTransfer(): void {
    if (!selectedAccount || isTransactionActive()) {
      return;
    }
    const sal = Number(salaryAmount);
    const bonus = Number(bonusAmount || '0');
    if (!Number.isFinite(bonus) || bonus < 0) {
      setFeedback({ tone: 'error', text: 'Bonus amount cannot be negative.' });
      return;
    }

    const beginRes = beginTransaction();
    if (!beginRes.ok) {
      setFeedback({ tone: 'error', text: beginRes.error });
      return;
    }

    const salRes = applyAccountTransfer(
      selectedAccount,
      sal,
      'SALARY',
      `Monthly Salary - ${selectedAccount.owner_name}`
    );
    if (!salRes.ok) {
      rollbackTransaction();
      setTxStatus('Rolled Back');
      addLog('ERROR', `${salRes.error} Rolled back cleanly.`);
      setFeedback({ tone: 'error', text: `${salRes.error} Transaction rolled back.` });
      refreshView();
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
        rollbackTransaction();
        setTxStatus('Rolled Back');
        addLog('ERROR', `${bonusRes.error} Rolled back cleanly.`);
        setFeedback({ tone: 'error', text: `${bonusRes.error} Transaction rolled back.` });
        refreshView();
        return;
      }
    }

    const commitRes = commitTransaction();
    if (!commitRes.ok) {
      rollbackTransaction();
      setTxStatus('Rolled Back');
      setFeedback({ tone: 'error', text: commitRes.error });
      refreshView();
      return;
    }

    const total = sal + bonus;
    setTxStatus('Committed');
    addLog(
      'SUCCESS',
      `Committed ${formatCurrency(total)} to ${selectedAccount.owner_name}.`
    );
    setFeedback({
      tone: 'success',
      text: `Transferred ${formatCurrency(total)} to ${selectedAccount.owner_name} (${selectedAccount.account_no}).`,
    });
    refreshView();
  }

  // --- Step-by-Step Mode (Transaction Control) ---
  function handleStartAndDeductSalary(): void {
    if (!selectedAccount || isTransactionActive()) {
      return;
    }
    const sal = Number(salaryAmount);
    const beginRes = beginTransaction();
    if (!beginRes.ok) {
      setFeedback({ tone: 'error', text: beginRes.error });
      return;
    }

    const salRes = applyAccountTransfer(
      selectedAccount,
      sal,
      'SALARY',
      `Monthly Salary - ${selectedAccount.owner_name}`
    );
    if (!salRes.ok) {
      rollbackTransaction();
      setSalaryStaged(false);
      setBonusStaged(false);
      setTxStatus('Rolled Back');
      addLog('ERROR', `${salRes.error} Transaction rolled back.`);
      setFeedback({ tone: 'error', text: `${salRes.error} Transaction rolled back.` });
      refreshView();
      return;
    }

    createSavepoint('sp_after_salary');
    setSalaryStaged(true);
    setBonusStaged(false);
    setTxStatus('In Progress');
    addLog('INFO', `Salary (${formatCurrency(sal)}) deducted & SAVEPOINT created.`);
    setFeedback({
      tone: 'info',
      text: `Salary (${formatCurrency(sal)}) staged and Savepoint created. Add an optional bonus or confirm transfer.`,
    });
    refreshView(false);
  }

  function handleAddOptionalBonus(): void {
    if (!selectedAccount || !isTransactionActive() || !salaryStaged) {
      return;
    }
    const bonus = Number(bonusAmount);
    if (!Number.isFinite(bonus) || bonus <= 0) {
      setFeedback({ tone: 'warning', text: 'Enter a Bonus Amount greater than 0 first.' });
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
      setFeedback({ tone: 'error', text: bonusRes.error });
      return;
    }

    setBonusStaged(true);
    addLog('INFO', `Bonus (${formatCurrency(bonus)}) added after savepoint.`);
    setFeedback({
      tone: 'warning',
      text: `Bonus (${formatCurrency(bonus)}) added. Confirm Transfer to commit, or Undo Bonus to revert just the bonus.`,
    });
    refreshView(false);
  }

  function handleUndoBonusToSavepoint(): void {
    if (!isTransactionActive() || !bonusStaged) {
      return;
    }
    const res = rollbackToSavepoint('sp_after_salary');
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    setBonusStaged(false);
    addLog('INFO', 'Rolled back bonus to Savepoint; salary remains staged.');
    setFeedback({
      tone: 'info',
      text: 'Bonus undone using Savepoint. Salary deduction is still ready to commit.',
    });
    refreshView(false);
  }

  function handleCancelAllRollback(): void {
    if (!isTransactionActive()) {
      return;
    }
    rollbackTransaction();
    setSalaryStaged(false);
    setBonusStaged(false);
    setTxStatus('Rolled Back');
    addLog('INFO', 'Full ROLLBACK executed — balances restored.');
    setFeedback({
      tone: 'warning',
      text: 'Transaction cancelled and rolled back. All balances restored.',
    });
    refreshView();
  }

  function handleConfirmCommit(): void {
    if (!isTransactionActive()) {
      return;
    }
    const res = commitTransaction();
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
      return;
    }
    setSalaryStaged(false);
    setBonusStaged(false);
    setTxStatus('Committed');
    addLog('SUCCESS', 'Transfer committed permanently.');
    setFeedback({
      tone: 'success',
      text: 'Transfer confirmed and committed.',
    });
    refreshView();
  }

  return (
    <div className="section-stack">
      <div className="two-col-grid">
        <StatCard
          label={`Company Treasury (${treasury?.account_no ?? 'ACC-COMP-001'})`}
          value={formatCurrency(treasury?.balance)}
          subtitle={txOpen ? 'Pending transaction changes' : 'Available company funds'}
          tone={txOpen ? 'amber' : 'emerald'}
          icon={<StatusBadge label={treasury?.status ?? 'ACTIVE'} />}
        />

        {selectedAccount && (
          <StatCard
            label={`${selectedAccount.owner_name} (${selectedAccount.account_no})`}
            value={formatCurrency(selectedAccount.balance)}
            subtitle={`${selectedAccount.job_title ?? 'Employee'} • Base Salary: ${formatCurrency(selectedAccount.salary)}`}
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

      <section className="card">
        <div className="card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 className="card__title">
              <ArrowRightLeft size={18} /> Pay Salary / Bonus
            </h2>
            <StatusBadge label={effectiveStatus} />
          </div>

          <div className="mode-toggle-row">
            <button
              type="button"
              className={`btn btn--sm ${!stepMode ? 'btn--primary' : ''}`}
              onClick={() => setStepMode(false)}
              disabled={txOpen}
            >
              Quick Transfer
            </button>
            <button
              type="button"
              className={`btn btn--sm ${stepMode ? 'btn--primary' : ''}`}
              onClick={() => setStepMode(true)}
              disabled={txOpen}
            >
              Step-by-Step Mode
            </button>
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label className="field__label" htmlFor="emp-account-select">
              Employee Account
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
              disabled={txOpen}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="bonus-input">
              Optional Bonus (EGP)
            </label>
            <input
              id="bonus-input"
              type="number"
              className="input"
              value={bonusAmount}
              onChange={(e) => setBonusAmount(e.target.value)}
              disabled={bonusStaged}
            />
          </div>
        </div>

        {!stepMode ? (
          <div className="toolbar">
            <button
              type="button"
              className="btn btn--success"
              onClick={handleQuickTransfer}
              disabled={txOpen}
            >
              Transfer &amp; Commit
            </button>
          </div>
        ) : (
          <div className="toolbar">
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleStartAndDeductSalary}
              disabled={txOpen}
            >
              1. Start &amp; Deduct Salary (Creates Savepoint)
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleAddOptionalBonus}
              disabled={!txOpen || !salaryStaged || bonusStaged}
            >
              2. Add Optional Bonus
            </button>
            <button
              type="button"
              className="btn btn--warning"
              onClick={handleUndoBonusToSavepoint}
              disabled={!txOpen || !bonusStaged}
            >
              <RotateCcw size={14} /> Undo Bonus (Rollback to Savepoint)
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={handleCancelAllRollback}
              disabled={!txOpen}
            >
              Cancel All (Full Rollback)
            </button>
            <button
              type="button"
              className="btn btn--success"
              onClick={handleConfirmCommit}
              disabled={!txOpen}
            >
              Confirm Transfer (Commit)
            </button>
          </div>
        )}

        {logs.length > 0 && (
          <div className="activity-log">
            {logs.map((entry) => (
              <div key={entry.id} className={`activity-log__item activity-log__item--${entry.outcome}`}>
                <span className="activity-log__time">[{entry.timestamp}]</span>
                <span>{entry.message}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card__header">
          <h3 className="card__title">Transfer History</h3>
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

        <SqlToggle
          sql={TRANSFER_QUERIES.transferSqlPreview}
          oracleNote={TRANSFER_QUERIES.transferOracleNote}
        />
      </section>
    </div>
  );
};
