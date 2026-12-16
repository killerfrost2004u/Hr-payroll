/**
 * Centralized SQL templates for Tab 3 (Transactions & ACID) and deterministic
 * step-by-step concurrency scenarios for Tab 4 (Locking, Deadlocks, MVCC).
 */

export const TX_QUERIES = {
  fetchAccounts: `SELECT
    b.account_id,
    b.account_no,
    b.owner_name,
    b.account_type,
    b.emp_id,
    b.balance,
    b.status,
    e.salary,
    e.job_title
FROM bank_accounts b
LEFT JOIN employees e ON b.emp_id = e.emp_id
ORDER BY b.account_id;`,

  fetchTransfers: `SELECT
    pt.transfer_id AS ID,
    src.account_no AS From_Account,
    dst.account_no AS To_Account,
    dst.owner_name AS Recipient,
    pt.amount AS Amount_EGP,
    pt.transfer_type AS Type,
    pt.status AS Status,
    pt.note AS Note,
    pt.created_at AS Timestamp
FROM payroll_transfers pt
INNER JOIN bank_accounts src ON pt.from_account_id = src.account_id
INNER JOIN bank_accounts dst ON pt.to_account_id   = dst.account_id
ORDER BY pt.transfer_id DESC;`,

  nextTransferId: `SELECT COALESCE(MAX(transfer_id), 0) + 1 AS next_id FROM payroll_transfers;`,

  debitAccount: `UPDATE bank_accounts SET balance = balance - ? WHERE account_id = ?;`,

  creditAccount: `UPDATE bank_accounts SET balance = balance + ? WHERE account_id = ?;`,

  insertTransfer: `INSERT INTO payroll_transfers
  (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (?, ?, ?, ?, ?, ?, ?);`,
};

export const ORACLE_TCL_PREVIEW = {
  sqliteSql: `-- Live SQLite TCL Pattern Executed in Browser
BEGIN TRANSACTION;
  UPDATE bank_accounts SET balance = balance - :amount WHERE account_id = 1;
  UPDATE bank_accounts SET balance = balance + :amount WHERE account_id = :emp_acc;
  INSERT INTO payroll_transfers VALUES (:id, 1, :emp_acc, :amount, 'SALARY', 'COMMITTED', :note, datetime('now'));
  SAVEPOINT sp_after_salary;
  -- Optional Bonus Step (can be undone with ROLLBACK TO SAVEPOINT sp_after_salary)
COMMIT;`,
  oracleSql: `-- Authentic Oracle SQL TCL Pattern (Lectures 7 & 8)
SELECT balance FROM bank_accounts WHERE account_id = 1 FOR UPDATE; -- Acquire X-Lock
UPDATE bank_accounts SET balance = balance - :amount WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + :amount WHERE account_id = :emp_acc;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (:id, 1, :emp_acc, :amount, 'SALARY', 'COMMITTED', :note);

SAVEPOINT sp_after_salary;
-- If bonus validation fails:
ROLLBACK TO SAVEPOINT sp_after_salary;
COMMIT; -- Persists changes & releases all row locks`,
  oracleNote:
    'Oracle starts transactions implicitly on the first DML statement (no BEGIN keyword needed) and uses `SELECT ... FOR UPDATE` to acquire row-level Exclusive (X) locks.',
};

/* --------------------------------------------------------------------------
 * Tab 4: Concurrency Control, Locking, Deadlocks & Isolation Scenarios
 * -------------------------------------------------------------------------- */

export type SessionActionState = 'IDLE' | 'RUNNING' | 'HOLDING_LOCK' | 'WAITING' | 'COMMITTED' | 'ABORTED';

export interface ConcurrencyStep {
  stepNumber: number;
  actor: 'T1' | 'T2' | 'DBMS';
  sql: string;
  explanation: string;
  treasuryBalance: number;
  empBalance: number;
  t1State: SessionActionState;
  t2State: SessionActionState;
  t1Lock: string;
  t2Lock: string;
  waitEdge?: 'T1->T2' | 'T2->T1' | 'CYCLE' | null;
}

export interface ConcurrencyScenario {
  id: 'lost-update' | 'deadlock' | 'dirty-read-mvcc' | 'non-repeatable';
  title: string;
  lectureRef: string;
  summary: string;
  hasProtectionToggle: boolean;
  protectedLabel?: string;
  unprotectedLabel?: string;
  unprotectedSteps: ConcurrencyStep[];
  protectedSteps?: ConcurrencyStep[];
  oracleSqlReference: string;
}

export const CONCURRENCY_SCENARIOS: ConcurrencyScenario[] = [
  {
    id: 'lost-update',
    title: 'Lost Update Anomaly vs. SELECT ... FOR UPDATE',
    lectureRef: 'Lectures 8 & 9 (2PL & Row-Level X-Locks)',
    summary:
      'Two HR clerks debit the same Company Treasury (250,000 EGP) concurrently: T1 pays 15,000 EGP and T2 pays 12,000 EGP. Without locking, T2 overwrites T1’s deduction!',
    hasProtectionToggle: true,
    unprotectedLabel: 'Without Locking (Lost Update Bug)',
    protectedLabel: 'With SELECT ... FOR UPDATE (X-Lock)',
    unprotectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1; -- Reads 250,000',
        explanation: 'T1 reads initial Treasury balance (250,000 EGP) into local memory without acquiring an Exclusive lock.',
        treasuryBalance: 250000,
        empBalance: 19500,
        t1State: 'RUNNING',
        t2State: 'IDLE',
        t1Lock: 'None',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1; -- Also reads 250,000!',
        explanation: 'T2 also reads the stale 250,000 EGP before T1 writes back. Both sessions hold the same base value.',
        treasuryBalance: 250000,
        empBalance: 19500,
        t1State: 'RUNNING',
        t2State: 'RUNNING',
        t1Lock: 'None',
        t2Lock: 'None',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = 250000 - 15000 WHERE account_id = 1; COMMIT;',
        explanation: 'T1 computes 250,000 - 15,000 = 235,000 EGP and commits.',
        treasuryBalance: 235000,
        empBalance: 34500,
        t1State: 'COMMITTED',
        t2State: 'RUNNING',
        t1Lock: 'Released',
        t2Lock: 'None',
      },
      {
        stepNumber: 4,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = 250000 - 12000 WHERE account_id = 1; COMMIT;',
        explanation: 'ANOMALY! T2 overwrites balance with 238,000 EGP (using its stale 250,000 read). T1’s 15,000 deduction is LOST! Expected 223,000, got 238,000.',
        treasuryBalance: 238000,
        empBalance: 34500,
        t1State: 'COMMITTED',
        t2State: 'COMMITTED',
        t1Lock: 'Released',
        t2Lock: 'Released',
      },
    ],
    protectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1 FOR UPDATE;',
        explanation: 'T1 acquires an Exclusive (X) Row Lock on account_id = 1 and reads 250,000 EGP.',
        treasuryBalance: 250000,
        empBalance: 19500,
        t1State: 'HOLDING_LOCK',
        t2State: 'IDLE',
        t1Lock: 'X-Lock (Acc #1)',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1 FOR UPDATE; -- BLOCKED',
        explanation: 'T2 requests an X-Lock on account_id = 1. Because X-Locks conflict, Oracle puts T2 in WAITING state.',
        treasuryBalance: 250000,
        empBalance: 19500,
        t1State: 'HOLDING_LOCK',
        t2State: 'WAITING',
        t1Lock: 'X-Lock (Acc #1)',
        t2Lock: 'Waiting on Acc #1',
        waitEdge: 'T2->T1',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = 235000 WHERE account_id = 1; COMMIT;',
        explanation: 'T1 deducts 15,000 EGP, commits (235,000), and releases X-Lock (Acc #1).',
        treasuryBalance: 235000,
        empBalance: 34500,
        t1State: 'COMMITTED',
        t2State: 'RUNNING',
        t1Lock: 'Released',
        t2Lock: 'Acquired X-Lock (Acc #1)',
      },
      {
        stepNumber: 4,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = 235000 - 12000 WHERE account_id = 1; COMMIT;',
        explanation: 'SUCCESS! T2 wakes up, reads fresh committed 235,000 EGP, deducts 12,000 -> 223,000 EGP. Zero updates lost!',
        treasuryBalance: 223000,
        empBalance: 34500,
        t1State: 'COMMITTED',
        t2State: 'COMMITTED',
        t1Lock: 'Released',
        t2Lock: 'Released',
      },
    ],
    oracleSqlReference: `-- Session T1 & T2 run concurrently with Row-Level Locking
SELECT balance FROM bank_accounts WHERE account_id = 1 FOR UPDATE;
UPDATE bank_accounts SET balance = balance - 15000 WHERE account_id = 1;
COMMIT; -- Releases X-lock so Session T2 wakes up and reads fresh balance`,
  },
  {
    id: 'deadlock',
    title: 'Deadlock & Wait-For Graph Detection (ORA-00060)',
    lectureRef: 'Lecture 9 (Deadlocks & Lock Ordering Prevention)',
    summary:
      'T1 locks Treasury (#1) then wants Omar (#4). Simultaneously T2 locks Omar (#4) then wants Treasury (#1). Oracle detects the cycle and aborts one statement.',
    hasProtectionToggle: true,
    unprotectedLabel: 'Opposite Lock Order (Deadlock Cycle)',
    protectedLabel: 'Canonical Lock Order (Acc #1 -> Acc #4)',
    unprotectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = balance - 1000 WHERE account_id = 1;',
        explanation: 'T1 acquires Exclusive X-Lock on Treasury (account_id = 1).',
        treasuryBalance: 249000,
        empBalance: 24000,
        t1State: 'HOLDING_LOCK',
        t2State: 'IDLE',
        t1Lock: 'X-Lock (Acc #1)',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = balance + 1000 WHERE account_id = 4;',
        explanation: 'T2 concurrently acquires Exclusive X-Lock on Omar’s Account (account_id = 4).',
        treasuryBalance: 249000,
        empBalance: 25000,
        t1State: 'HOLDING_LOCK',
        t2State: 'HOLDING_LOCK',
        t1Lock: 'X-Lock (Acc #1)',
        t2Lock: 'X-Lock (Acc #4)',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = balance + 1000 WHERE account_id = 4; -- BLOCKED',
        explanation: 'T1 needs X-Lock on Acc #4 held by T2 -> Wait-For edge T1 -> T2 added.',
        treasuryBalance: 249000,
        empBalance: 25000,
        t1State: 'WAITING',
        t2State: 'HOLDING_LOCK',
        t1Lock: 'Holds #1, Wants #4',
        t2Lock: 'X-Lock (Acc #4)',
        waitEdge: 'T1->T2',
      },
      {
        stepNumber: 4,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = balance - 1000 WHERE account_id = 1; -- CYCLE!',
        explanation: 'T2 requests X-Lock on Acc #1 held by T1 -> Cycle T1 -> T2 -> T1 formed in Wait-For Graph!',
        treasuryBalance: 249000,
        empBalance: 25000,
        t1State: 'WAITING',
        t2State: 'WAITING',
        t1Lock: 'Holds #1, Wants #4',
        t2Lock: 'Holds #4, Wants #1',
        waitEdge: 'CYCLE',
      },
      {
        stepNumber: 5,
        actor: 'DBMS',
        sql: 'ORA-00060: deadlock detected while waiting for resource (T2 statement rolled back)',
        explanation: 'Oracle’s Deadlock Detector breaks the cycle by rolling back T2’s conflicting statement so T1 can finish and COMMIT.',
        treasuryBalance: 249000,
        empBalance: 25000,
        t1State: 'COMMITTED',
        t2State: 'ABORTED',
        t1Lock: 'Released after COMMIT',
        t2Lock: 'Statement Rolled Back',
        waitEdge: 'CYCLE',
      },
    ],
    protectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = balance - 1000 WHERE account_id = 1;',
        explanation: 'Both transactions follow strict ascending lock order (Acc #1 before Acc #4). T1 locks Acc #1.',
        treasuryBalance: 249000,
        empBalance: 24000,
        t1State: 'HOLDING_LOCK',
        t2State: 'IDLE',
        t1Lock: 'X-Lock (Acc #1)',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = balance - 500 WHERE account_id = 1; -- WAITS',
        explanation: 'T2 also requests Acc #1 first. It waits cleanly for T1 without holding Acc #4—no cycle possible!',
        treasuryBalance: 249000,
        empBalance: 24000,
        t1State: 'HOLDING_LOCK',
        t2State: 'WAITING',
        t1Lock: 'X-Lock (Acc #1)',
        t2Lock: 'Waiting on #1',
        waitEdge: 'T2->T1',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = balance + 1000 WHERE account_id = 4; COMMIT;',
        explanation: 'T1 acquires Acc #4, completes its transfer, and commits—releasing both #1 and #4.',
        treasuryBalance: 249000,
        empBalance: 25000,
        t1State: 'COMMITTED',
        t2State: 'RUNNING',
        t1Lock: 'Released',
        t2Lock: 'X-Lock (Acc #1)',
      },
      {
        stepNumber: 4,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = balance + 500 WHERE account_id = 4; COMMIT;',
        explanation: 'T2 acquires Acc #4, finishes cleanly, and commits. Deadlock completely prevented!',
        treasuryBalance: 248500,
        empBalance: 25500,
        t1State: 'COMMITTED',
        t2State: 'COMMITTED',
        t1Lock: 'Released',
        t2Lock: 'Released',
      },
    ],
    oracleSqlReference: `-- Prevention Rule: Acquire locks in ascending account_id order (1 then 4)
-- In Deadlock case, Oracle raises:
-- ORA-00060: deadlock detected while waiting for resource`,
  },
  {
    id: 'dirty-read-mvcc',
    title: 'Dirty Read Prevention via Oracle MVCC & Undo Segments',
    lectureRef: 'Lecture 10 (MVCC & Read Consistency)',
    summary:
      'In Oracle READ COMMITTED, readers never block writers and never see uncommitted "dirty" data because Oracle reconstructs committed snapshots from Undo Segments.',
    hasProtectionToggle: false,
    unprotectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'UPDATE bank_accounts SET balance = 999999 WHERE account_id = 4; -- Uncommitted!',
        explanation: 'T1 modifies Omar’s balance in Buffer Cache to 999,999 EGP, saving the old value (24,000) in an Undo Segment. T1 has NOT committed.',
        treasuryBalance: 250000,
        empBalance: 999999,
        t1State: 'HOLDING_LOCK',
        t2State: 'IDLE',
        t1Lock: 'X-Lock (Acc #4) + Undo Saved',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 4; -- Reads 24,000!',
        explanation: 'T2 queries Acc #4 without blocking. Oracle detects T1’s uncommitted lock and reads the Undo Segment -> returns 24,000 EGP (NO Dirty Read!).',
        treasuryBalance: 250000,
        empBalance: 24000,
        t1State: 'HOLDING_LOCK',
        t2State: 'RUNNING',
        t1Lock: 'X-Lock (Acc #4)',
        t2Lock: 'MVCC Undo Snapshot',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'ROLLBACK; -- Reverts mistaken 999,999 edit',
        explanation: 'T1 rolls back. Because Oracle MVCC shielded T2 from dirty data, T2 never acted on the invalid 999,999 EGP balance.',
        treasuryBalance: 250000,
        empBalance: 24000,
        t1State: 'ABORTED',
        t2State: 'COMMITTED',
        t1Lock: 'Released (Rolled Back)',
        t2Lock: 'None',
      },
    ],
    oracleSqlReference: `-- Oracle READ COMMITTED (Default) uses SCN + Undo Segments:
-- 1. Readers NEVER wait for Writers
-- 2. Writers NEVER wait for Readers
-- 3. Dirty Reads are architecturally impossible in Oracle`,
  },
  {
    id: 'non-repeatable',
    title: 'Non-Repeatable Read vs. SERIALIZABLE Snapshot',
    lectureRef: 'Lecture 11 (Isolation Levels & SCN Snapshots)',
    summary:
      'T1 runs a payroll audit twice while T2 commits a salary transfer in between. READ COMMITTED sees two different totals; SERIALIZABLE freezes the SCN snapshot.',
    hasProtectionToggle: true,
    unprotectedLabel: 'READ COMMITTED (Non-Repeatable Read)',
    protectedLabel: 'SERIALIZABLE (Point-in-Time SCN)',
    unprotectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1; -- 1st Read: 250,000',
        explanation: 'T1 (Audit) reads Treasury balance at t1 = 250,000 EGP.',
        treasuryBalance: 250000,
        empBalance: 24000,
        t1State: 'RUNNING',
        t2State: 'IDLE',
        t1Lock: 'Statement SCN #1',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = 233500 WHERE account_id = 1; COMMIT;',
        explanation: 'T2 pays Omar 16,500 EGP and commits (Treasury = 233,500 EGP).',
        treasuryBalance: 233500,
        empBalance: 40500,
        t1State: 'RUNNING',
        t2State: 'COMMITTED',
        t1Lock: 'None',
        t2Lock: 'Released',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1; -- 2nd Read: 233,500!',
        explanation: 'In READ COMMITTED, T1’s second query gets a fresh statement SCN and reads 233,500 != 250,000 (Non-Repeatable Read).',
        treasuryBalance: 233500,
        empBalance: 40500,
        t1State: 'COMMITTED',
        t2State: 'COMMITTED',
        t1Lock: 'Statement SCN #2',
        t2Lock: 'Released',
      },
    ],
    protectedSteps: [
      {
        stepNumber: 1,
        actor: 'T1',
        sql: 'SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; SELECT balance ...; -- 250,000',
        explanation: 'T1 locks its snapshot to Transaction-Start SCN #100 and reads 250,000 EGP.',
        treasuryBalance: 250000,
        empBalance: 24000,
        t1State: 'RUNNING',
        t2State: 'IDLE',
        t1Lock: 'Tx Snapshot SCN #100',
        t2Lock: 'None',
      },
      {
        stepNumber: 2,
        actor: 'T2',
        sql: 'UPDATE bank_accounts SET balance = 233500 WHERE account_id = 1; COMMIT;',
        explanation: 'T2 commits 233,500 EGP in the database (SCN #101). Old 250,000 remains in Undo.',
        treasuryBalance: 233500,
        empBalance: 40500,
        t1State: 'RUNNING',
        t2State: 'COMMITTED',
        t1Lock: 'Tx Snapshot SCN #100',
        t2Lock: 'Released',
      },
      {
        stepNumber: 3,
        actor: 'T1',
        sql: 'SELECT balance FROM bank_accounts WHERE account_id = 1; -- Still 250,000!',
        explanation: 'Oracle reconstructs SCN #100 from Undo! T1’s repeat read returns 250,000 EGP — 100% repeatable & phantom-free.',
        treasuryBalance: 250000,
        empBalance: 24000,
        t1State: 'COMMITTED',
        t2State: 'COMMITTED',
        t1Lock: 'Consistent SCN #100',
        t2Lock: 'Released',
      },
    ],
    oracleSqlReference: `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
SELECT SUM(balance) FROM bank_accounts;
-- Any later SELECT in this transaction reads the exact same SCN snapshot!
COMMIT;`,
  },
];

export const LOCK_COMPATIBILITY_MATRIX = [
  { requested: 'Shared (S) — Read', heldS: 'Compatible (Granted)', heldX: 'Conflict (Waits)' },
  { requested: 'Exclusive (X) — Write / FOR UPDATE', heldS: 'Conflict (Waits)', heldX: 'Conflict (Waits)' },
];

export const ISOLATION_LEVELS_TABLE = [
  { level: 'READ UNCOMMITTED', dirtyRead: 'Possible', nonRepeatable: 'Possible', phantom: 'Possible', oracleNote: 'Not supported in Oracle' },
  { level: 'READ COMMITTED', dirtyRead: 'Prevented', nonRepeatable: 'Possible', phantom: 'Possible', oracleNote: 'Oracle Default (Undo MVCC)' },
  { level: 'REPEATABLE READ', dirtyRead: 'Prevented', nonRepeatable: 'Prevented', phantom: 'Possible', oracleNote: 'ANSI standard tier' },
  { level: 'SERIALIZABLE', dirtyRead: 'Prevented', nonRepeatable: 'Prevented', phantom: 'Prevented', oracleNote: 'Oracle Tx-SCN Snapshot' },
];
