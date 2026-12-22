-- ============================================================================
-- File: 01_schema.sql
-- Project: Smart HR & Payroll Transfer System
-- Description: Simple normalized 5-table Oracle SQL schema (PK, FK, Self-FK,
--              UNIQUE, CHECK, DEFAULT).
-- Compatible with: Oracle 19c / 21c / 23ai / Oracle FreeSQL
-- ============================================================================

-- 1. DEPARTMENTS Table
-- Stores organizational departments and office locations.
CREATE TABLE departments (
    dept_id   NUMBER(4)    PRIMARY KEY,
    dept_name VARCHAR2(50) NOT NULL UNIQUE,
    location  VARCHAR2(50) NOT NULL
);

-- 2. EMPLOYEES Table
-- Includes a Foreign Key to DEPARTMENTS (nullable for visiting consultants)
-- and a Self-Referencing Foreign Key (manager_id -> emp_id) for org hierarchy.
CREATE TABLE employees (
    emp_id     NUMBER(6)    PRIMARY KEY,
    first_name VARCHAR2(30) NOT NULL,
    last_name  VARCHAR2(30) NOT NULL,
    email      VARCHAR2(80) NOT NULL UNIQUE,
    job_title  VARCHAR2(50) NOT NULL,
    salary     NUMBER(10,2) NOT NULL CHECK (salary > 0),
    dept_id    NUMBER(4)    REFERENCES departments(dept_id),
    manager_id NUMBER(6)    REFERENCES employees(emp_id)
);

-- 3. BANK_ACCOUNTS Table
-- Stores the Company Treasury ('COMPANY') and employee accounts ('EMPLOYEE').
-- CHECK (balance >= 0) prevents negative balances at the database level.
CREATE TABLE bank_accounts (
    account_id   NUMBER(6)    PRIMARY KEY,
    account_no   VARCHAR2(20) NOT NULL UNIQUE,
    owner_name   VARCHAR2(80) NOT NULL,
    account_type VARCHAR2(15) NOT NULL CHECK (account_type IN ('COMPANY', 'EMPLOYEE')),
    emp_id       NUMBER(6)    REFERENCES employees(emp_id),
    balance      NUMBER(14,2) NOT NULL CHECK (balance >= 0),
    status       VARCHAR2(10) DEFAULT 'ACTIVE' NOT NULL CHECK (status IN ('ACTIVE', 'FROZEN'))
);

-- 4. PAYROLL_TRANSFERS Table
-- Audit log recording salary, bonus, and adjustment transfers between accounts.
CREATE TABLE payroll_transfers (
    transfer_id     NUMBER(10)   PRIMARY KEY,
    from_account_id NUMBER(6)    NOT NULL REFERENCES bank_accounts(account_id),
    to_account_id   NUMBER(6)    NOT NULL REFERENCES bank_accounts(account_id),
    amount          NUMBER(12,2) NOT NULL CHECK (amount > 0),
    transfer_type   VARCHAR2(15) NOT NULL CHECK (transfer_type IN ('SALARY', 'BONUS', 'ADJUSTMENT')),
    status          VARCHAR2(15) NOT NULL CHECK (status IN ('COMMITTED', 'ROLLED_BACK', 'FAILED')),
    note            VARCHAR2(200),
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 5. FORMER_EMPLOYEES Table
-- Archive table used for Set Operator queries (UNION, INTERSECT, MINUS).
-- Intentionally retains two rehired staff members (103, 108) for INTERSECT.
CREATE TABLE former_employees (
    emp_id     NUMBER(6)    PRIMARY KEY,
    first_name VARCHAR2(30) NOT NULL,
    last_name  VARCHAR2(30) NOT NULL,
    email      VARCHAR2(80) NOT NULL
);
