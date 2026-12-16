-- ============================================================================
-- File: 01_schema.sql
-- Project: Smart HR & Payroll Transfer System (Database II — Oracle SQL)
-- Description: Normalized 3NF Relational Schema with named constraints
--              (Primary Keys, Foreign Keys, Self-FK, UNIQUE, CHECK, DEFAULT).
-- Compatible with: Oracle 19c / 21c / Oracle Live SQL
-- ============================================================================

-- 1. DEPARTMENTS Table
-- Holds organizational departments, office locations, and allocated budgets.
CREATE TABLE departments (
    dept_id    NUMBER(4)     CONSTRAINT pk_departments PRIMARY KEY,
    dept_name  VARCHAR2(50)  CONSTRAINT nn_dept_name NOT NULL
                             CONSTRAINT uq_dept_name UNIQUE,
    location   VARCHAR2(50)  CONSTRAINT nn_dept_loc  NOT NULL,
    budget     NUMBER(12,2)  CONSTRAINT nn_dept_bud  NOT NULL
                             CONSTRAINT chk_dept_budget CHECK (budget >= 0)
);

-- 2. EMPLOYEES Table
-- Includes a Foreign Key to DEPARTMENTS (nullable for visiting consultants)
-- and a Self-Referencing Foreign Key (manager_id -> emp_id) for org hierarchy.
CREATE TABLE employees (
    emp_id         NUMBER(6)     CONSTRAINT pk_employees PRIMARY KEY,
    first_name     VARCHAR2(30)  CONSTRAINT nn_emp_fname NOT NULL,
    last_name      VARCHAR2(30)  CONSTRAINT nn_emp_lname NOT NULL,
    email          VARCHAR2(80)  CONSTRAINT nn_emp_email NOT NULL
                                 CONSTRAINT uq_emp_email UNIQUE,
    job_title      VARCHAR2(50)  CONSTRAINT nn_emp_job   NOT NULL,
    salary         NUMBER(10,2)  CONSTRAINT nn_emp_sal   NOT NULL
                                 CONSTRAINT chk_emp_salary CHECK (salary > 0),
    commission_pct NUMBER(4,2)   CONSTRAINT chk_emp_comm CHECK (commission_pct BETWEEN 0 AND 1),
    hire_date      DATE          CONSTRAINT nn_emp_hdate NOT NULL,
    dept_id        NUMBER(4)     CONSTRAINT fk_emp_dept  REFERENCES departments(dept_id),
    manager_id     NUMBER(6)     CONSTRAINT fk_emp_mgr   REFERENCES employees(emp_id)
);

-- 3. BANK_ACCOUNTS Table
-- Stores both the Company Treasury account ('COMPANY') and employee payroll
-- accounts ('EMPLOYEE'). CHECK (balance >= 0) enforces non-negative funds at DB level.
CREATE TABLE bank_accounts (
    account_id    NUMBER(6)     CONSTRAINT pk_bank_accounts PRIMARY KEY,
    account_no    VARCHAR2(20)  CONSTRAINT nn_acc_no    NOT NULL
                                CONSTRAINT uq_acc_no    UNIQUE,
    owner_name    VARCHAR2(80)  CONSTRAINT nn_acc_owner NOT NULL,
    account_type  VARCHAR2(15)  CONSTRAINT nn_acc_type  NOT NULL
                                CONSTRAINT chk_acc_type CHECK (account_type IN ('COMPANY', 'EMPLOYEE')),
    emp_id        NUMBER(6)     CONSTRAINT fk_acc_emp   REFERENCES employees(emp_id),
    balance       NUMBER(14,2)  CONSTRAINT nn_acc_bal   NOT NULL
                                CONSTRAINT chk_acc_bal  CHECK (balance >= 0),
    status        VARCHAR2(10)  DEFAULT 'ACTIVE'
                                CONSTRAINT nn_acc_stat  NOT NULL
                                CONSTRAINT chk_acc_stat CHECK (status IN ('ACTIVE', 'FROZEN'))
);

-- 4. PAYROLL_TRANSFERS Table
-- Audit ledger recording salary, bonus, and adjustment transfers between accounts.
CREATE TABLE payroll_transfers (
    transfer_id      NUMBER(10)     CONSTRAINT pk_payroll_transfers PRIMARY KEY,
    from_account_id  NUMBER(6)      CONSTRAINT nn_tx_from NOT NULL
                                    CONSTRAINT fk_tx_from REFERENCES bank_accounts(account_id),
    to_account_id    NUMBER(6)      CONSTRAINT nn_tx_to   NOT NULL
                                    CONSTRAINT fk_tx_to   REFERENCES bank_accounts(account_id),
    amount           NUMBER(12,2)   CONSTRAINT nn_tx_amt  NOT NULL
                                    CONSTRAINT chk_tx_amt CHECK (amount > 0),
    transfer_type    VARCHAR2(15)   CONSTRAINT nn_tx_type NOT NULL
                                    CONSTRAINT chk_tx_type CHECK (transfer_type IN ('SALARY', 'BONUS', 'ADJUSTMENT')),
    status           VARCHAR2(15)   CONSTRAINT nn_tx_stat NOT NULL
                                    CONSTRAINT chk_tx_stat CHECK (status IN ('COMMITTED', 'ROLLED_BACK', 'FAILED')),
    note             VARCHAR2(200),
    created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
                                    CONSTRAINT nn_tx_ts   NOT NULL
);

-- 5. FORMER_EMPLOYEES Table
-- Archive table used in Lecture 4 Set Operator demonstrations (UNION, INTERSECT, MINUS).
-- Intentionally retains two rehired staff members (103, 108) for INTERSECT demos.
CREATE TABLE former_employees (
    emp_id      NUMBER(6)     CONSTRAINT pk_former_emp PRIMARY KEY,
    first_name  VARCHAR2(30)  CONSTRAINT nn_femp_fname NOT NULL,
    last_name   VARCHAR2(30)  CONSTRAINT nn_femp_lname NOT NULL,
    email       VARCHAR2(80)  CONSTRAINT nn_femp_email NOT NULL,
    dept_name   VARCHAR2(50)  CONSTRAINT nn_femp_dept  NOT NULL
);
