-- ============================================================================
-- File: 04_lec7_to_11_tx.sql
-- Project: Smart HR & Payroll Transfer System (Database II — Oracle SQL)
-- Description: Lectures 7 to 11 — Transactions (TCL), ACID Properties,
--              SAVEPOINT / ROLLBACK / COMMIT, Row-Level Locking (FOR UPDATE),
--              Deadlocks (ORA-00060), MVCC Read Consistency, and Isolation Levels.
-- ============================================================================

-- ============================================================================
-- SECTION A (LECTURE 7): ATOMIC PAYROLL TRANSFER & SAVEPOINT DEMO
-- ============================================================================

-- Demo 1: Atomic Salary Transfer (All-or-Nothing -> COMMIT)
-- Transfers 16,500 EGP from Company Treasury (account_id = 1) to Omar Khaled (account_id = 4)
UPDATE bank_accounts
SET balance = balance - 16500.00
WHERE account_id = 1
  AND balance >= 16500.00;

UPDATE bank_accounts
SET balance = balance + 16500.00
WHERE account_id = 4
  AND status = 'ACTIVE';

INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (100, 1, 4, 16500.00, 'SALARY', 'COMMITTED', 'Atomic Monthly Salary Transfer - Omar Khaled');

COMMIT;

-- Demo 2: Partial Rollback with SAVEPOINT (Keep Salary, Undo Mistaken Bonus)
-- Step 1: Pay Nour El-Din's salary (15,000 EGP)
UPDATE bank_accounts SET balance = balance - 15000.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 15000.00 WHERE account_id = 5;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (101, 1, 5, 15000.00, 'SALARY', 'COMMITTED', 'Monthly Salary - Nour El-Din');

-- Step 2: Mark a safe checkpoint after the salary succeeds
SAVEPOINT sp_after_salary;

-- Step 3: Apply an accidental 50,000 EGP bonus
UPDATE bank_accounts SET balance = balance - 50000.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 50000.00 WHERE account_id = 5;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (102, 1, 5, 50000.00, 'BONUS', 'ROLLED_BACK', 'Accidental oversized bonus');

-- Step 4: Undo ONLY the bonus while preserving the salary update
ROLLBACK TO SAVEPOINT sp_after_salary;

-- Step 5: Commit the salary transfer permanently
COMMIT;

-- Demo 3: Full Rollback on Constraint Violation (CHECK balance >= 0)
-- Attempting to debit 999,999 EGP from Treasury fails chk_acc_bal (ORA-02290)
-- UPDATE bank_accounts SET balance = balance - 999999.00 WHERE account_id = 1;
-- ROLLBACK; -- Restores database to last committed consistent state

-- ============================================================================
-- SECTION B (LECTURES 8-11): DUAL-SESSION CONCURRENCY & LOCKING SCENARIOS
-- (Execute Session T1 and Session T2 in two separate SQL*Plus / SQL Developer tabs)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Scenario B1 (Lec 8-9): Preventing Lost Update with SELECT ... FOR UPDATE
-- ----------------------------------------------------------------------------
-- [Session T1]
--   SELECT balance FROM bank_accounts WHERE account_id = 1 FOR UPDATE;
--   -- Oracle acquires a Row-Level Exclusive (X) Lock on account_id = 1.
--   -- T1 reads balance = 250,000 and deducts 15,000:
--   UPDATE bank_accounts SET balance = balance - 15000 WHERE account_id = 1;
--
-- [Session T2] (runs concurrently BEFORE T1 commits)
--   SELECT balance FROM bank_accounts WHERE account_id = 1 FOR UPDATE;
--   -- T2 BLOCKS (waits for T1's X-Lock) instead of reading stale 250,000!
--
-- [Session T1]
--   COMMIT; -- Releases X-Lock; balance is now 235,000
--
-- [Session T2] (wakes up immediately after T1 commits)
--   -- T2 now reads 235,000 (not 250,000!), deducts 12,000 -> 223,000
--   UPDATE bank_accounts SET balance = balance - 12000 WHERE account_id = 1;
--   COMMIT; -- Final balance = 223,000 (Both deductions preserved!)

-- ----------------------------------------------------------------------------
-- Scenario B2 (Lec 9): Deadlock Detection (ORA-00060)
-- ----------------------------------------------------------------------------
-- [Session T1]                               | [Session T2]
-- UPDATE bank_accounts                       | UPDATE bank_accounts
--   SET balance = balance - 1000             |   SET balance = balance + 1000
--   WHERE account_id = 1; -- Holds X(1)      |   WHERE account_id = 4; -- Holds X(4)
--                                            |
-- UPDATE bank_accounts                       | UPDATE bank_accounts
--   SET balance = balance + 1000             |   SET balance = balance - 1000
--   WHERE account_id = 4; -- Waits on T2!    |   WHERE account_id = 1; -- Waits on T1!
--
-- Result: Cycle in Wait-For Graph (T1 -> T2 -> T1).
-- Oracle automatically aborts one statement with:
--   ORA-00060: deadlock detected while waiting for resource
-- Prevention: Always acquire locks in canonical ascending order (account_id 1 before 4).

-- ----------------------------------------------------------------------------
-- Scenario B3 (Lec 10-11): MVCC Read Consistency & Isolation Levels
-- ----------------------------------------------------------------------------
-- Oracle default is READ COMMITTED (no Dirty Reads ever, via Undo Segments).
-- Readers NEVER block writers and writers NEVER block readers!
--
-- To enforce Serializable snapshot isolation (prevents Non-Repeatable & Phantom Reads):
--   SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
--   SELECT SUM(balance) FROM bank_accounts;
--   -- Even if another session updates & commits, this transaction sees a consistent
--   -- point-in-time snapshot as of the transaction start SCN (System Change Number).
--   COMMIT;
