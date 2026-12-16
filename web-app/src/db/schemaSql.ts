/**
 * SQLite-compatible DDL & Seed SQL mirroring oracle_sql/01_schema.sql and 02_seed_data.sql.
 * All constraints (PRIMARY KEY, FOREIGN KEY, SELF-FK, UNIQUE, CHECK, DEFAULT)
 * are preserved identically for authentic live browser execution.
 */

export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE departments (
    dept_id    INTEGER PRIMARY KEY,
    dept_name  TEXT NOT NULL UNIQUE,
    location   TEXT NOT NULL,
    budget     REAL NOT NULL CHECK (budget >= 0)
);

CREATE TABLE employees (
    emp_id         INTEGER PRIMARY KEY,
    first_name     TEXT NOT NULL,
    last_name      TEXT NOT NULL,
    email          TEXT NOT NULL UNIQUE,
    job_title      TEXT NOT NULL,
    salary         REAL NOT NULL CHECK (salary > 0),
    commission_pct REAL CHECK (commission_pct IS NULL OR (commission_pct >= 0 AND commission_pct <= 1)),
    hire_date      TEXT NOT NULL,
    dept_id        INTEGER REFERENCES departments(dept_id),
    manager_id     INTEGER REFERENCES employees(emp_id)
);

CREATE TABLE bank_accounts (
    account_id    INTEGER PRIMARY KEY,
    account_no    TEXT NOT NULL UNIQUE,
    owner_name    TEXT NOT NULL,
    account_type  TEXT NOT NULL CHECK (account_type IN ('COMPANY', 'EMPLOYEE')),
    emp_id        INTEGER REFERENCES employees(emp_id),
    balance       REAL NOT NULL CHECK (balance >= 0),
    status        TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'FROZEN'))
);

CREATE TABLE payroll_transfers (
    transfer_id      INTEGER PRIMARY KEY,
    from_account_id  INTEGER NOT NULL REFERENCES bank_accounts(account_id),
    to_account_id    INTEGER NOT NULL REFERENCES bank_accounts(account_id),
    amount           REAL NOT NULL CHECK (amount > 0),
    transfer_type    TEXT NOT NULL CHECK (transfer_type IN ('SALARY', 'BONUS', 'ADJUSTMENT')),
    status           TEXT NOT NULL CHECK (status IN ('COMMITTED', 'ROLLED_BACK', 'FAILED')),
    note             TEXT,
    created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE former_employees (
    emp_id      INTEGER PRIMARY KEY,
    first_name  TEXT NOT NULL,
    last_name   TEXT NOT NULL,
    email       TEXT NOT NULL,
    dept_name   TEXT NOT NULL
);
`;

export const SEED_SQL = `
INSERT INTO departments (dept_id, dept_name, location, budget) VALUES
    (10, 'Engineering',        'Cairo',         500000.00),
    (20, 'Finance & Payroll',  'Alexandria',    300000.00),
    (30, 'Human Resources',    'Cairo',         200000.00),
    (40, 'Data & AI',          'Smart Village', 450000.00),
    (50, 'Legal & Compliance', 'New Capital',   150000.00);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id) VALUES
    (101, 'Ahmed',   'Hassan',  'ahmed.hassan@smarttech.eg',  'Chief Executive Officer', 28000.00, NULL, '2020-01-15', 10, NULL),
    (102, 'Sara',    'Mansour', 'sara.mansour@smarttech.eg',  'Engineering Manager',     21000.00, 0.10, '2021-03-01', 10, 101),
    (105, 'Mona',    'Youssef', 'mona.youssef@smarttech.eg',  'Finance Director',        22000.00, 0.15, '2020-07-10', 20, 101),
    (107, 'Huda',    'Ibrahim', 'huda.ibrahim@smarttech.eg',  'HR Manager',              18000.00, 0.10, '2021-09-20', 30, 101),
    (108, 'Youssef', 'Tarek',   'youssef.tarek@smarttech.eg', 'Data Engineer',           17500.00, 0.08, '2022-02-14', 40, 101),
    (103, 'Omar',    'Khaled',  'omar.khaled@smarttech.eg',   'Senior Backend Engineer', 16500.00, NULL, '2022-05-12', 10, 102),
    (104, 'Nour',    'El-Din',  'nour.eldin@smarttech.eg',    'Database Administrator',  15000.00, 0.05, '2023-01-08', 10, 102),
    (106, 'Karim',   'Adel',    'karim.adel@smarttech.eg',    'Payroll Specialist',      12000.00, NULL, '2023-06-01', 20, 105),
    (109, 'Salma',   'Nabil',   'salma.nabil@smarttech.eg',   'ML Analyst',              14000.00, NULL, '2024-01-10', 40, 108),
    (110, 'Tarek',   'Mostafa', 'tarek.mostafa@smarttech.eg', 'Visiting Consultant',     11000.00, NULL, '2025-02-01', NULL, 102);

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status) VALUES
    (1,  'ACC-COMP-001', 'SmartTech Corp Treasury', 'COMPANY',  NULL, 250000.00, 'ACTIVE'),
    (2,  'ACC-EMP-101',  'Ahmed Hassan',            'EMPLOYEE', 101,  45000.00,  'ACTIVE'),
    (3,  'ACC-EMP-102',  'Sara Mansour',            'EMPLOYEE', 102,  32000.00,  'ACTIVE'),
    (4,  'ACC-EMP-103',  'Omar Khaled',             'EMPLOYEE', 103,  24000.00,  'ACTIVE'),
    (5,  'ACC-EMP-104',  'Nour El-Din',             'EMPLOYEE', 104,  19500.00,  'ACTIVE'),
    (6,  'ACC-EMP-105',  'Mona Youssef',            'EMPLOYEE', 105,  38000.00,  'ACTIVE'),
    (7,  'ACC-EMP-106',  'Karim Adel',              'EMPLOYEE', 106,  15000.00,  'ACTIVE'),
    (8,  'ACC-EMP-107',  'Huda Ibrahim',            'EMPLOYEE', 107,  27000.00,  'ACTIVE'),
    (9,  'ACC-EMP-108',  'Youssef Tarek',           'EMPLOYEE', 108,  29000.00,  'ACTIVE'),
    (10, 'ACC-EMP-109',  'Salma Nabil',             'EMPLOYEE', 109,  16000.00,  'ACTIVE'),
    (11, 'ACC-EMP-110',  'Tarek Mostafa',           'EMPLOYEE', 110,  12000.00,  'FROZEN');

INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note, created_at) VALUES
    (1, 1, 3, 21000.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Sara Mansour',     '2026-01-31 09:00:00'),
    (2, 1, 4, 16500.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Omar Khaled',      '2026-01-31 09:01:00'),
    (3, 1, 5, 15000.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Nour El-Din',      '2026-01-31 09:02:00'),
    (4, 1, 4,  2500.00, 'BONUS',  'COMMITTED', 'Q1 Release Excellence Bonus - Omar Khaled', '2026-02-15 14:30:00');

INSERT INTO former_employees (emp_id, first_name, last_name, email, dept_name) VALUES
    (201, 'Mostafa', 'Samir',  'mostafa.samir@smarttech.eg',  'Engineering'),
    (202, 'Laila',   'Fathy',  'laila.fathy@smarttech.eg',    'Human Resources'),
    (103, 'Omar',    'Khaled', 'omar.khaled@smarttech.eg',    'Engineering'),
    (108, 'Youssef', 'Tarek',  'youssef.tarek@smarttech.eg',  'Data & AI');
`;
