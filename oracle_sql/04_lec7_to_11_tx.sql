-- ============================================================================
-- File: 04_lec7_to_11_tx.sql
-- Project: Smart HR & Payroll
-- Description: Basic Transaction Control (COMMIT, SAVEPOINT, ROLLBACK).
-- ============================================================================

-- 1. Atomic Salary Transfer (All-or-Nothing -> COMMIT)
UPDATE bank_accounts SET balance = balance - 16500.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 16500.00 WHERE account_id = 4;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (100, 1, 4, 16500.00, 'SALARY', 'COMMITTED', 'Monthly Salary - Omar Khaled');
COMMIT;

-- 2. Partial Rollback with SAVEPOINT (Keep Salary, Undo Bonus)
UPDATE bank_accounts SET balance = balance - 15000.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 15000.00 WHERE account_id = 5;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (101, 1, 5, 15000.00, 'SALARY', 'COMMITTED', 'Monthly Salary - Nour El-Din');

SAVEPOINT sp_after_salary;

UPDATE bank_accounts SET balance = balance - 50000.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 50000.00 WHERE account_id = 5;

-- Undo only the accidental bonus, then commit the salary
ROLLBACK TO SAVEPOINT sp_after_salary;
COMMIT;

-- 3. Full Rollback Example (e.g. if an error or frozen account is detected)
-- UPDATE bank_accounts SET balance = balance - 11000.00 WHERE account_id = 1;
-- ROLLBACK;
