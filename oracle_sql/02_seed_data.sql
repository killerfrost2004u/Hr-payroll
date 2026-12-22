-- ============================================================================
-- File: 02_seed_data.sql
-- Project: Smart HR & Payroll Transfer System (Database II — Oracle SQL)
-- Description: Realistic Egyptian-tech HR, Bank Accounts & Payroll seed data.
--              Includes edge cases for OUTER JOINs, NULLs, FROZEN accounts,
--              and rehired staff for Set Operators.
-- ============================================================================

SET DEFINE OFF;

-- 1. Insert Departments (Dept 50 intentionally has 0 employees for OUTER JOIN demos)
INSERT INTO departments (dept_id, dept_name, location, budget) VALUES (10, 'Engineering',        'Cairo',         500000.00);
INSERT INTO departments (dept_id, dept_name, location, budget) VALUES (20, 'Finance ' || CHR(38) || ' Payroll',  'Alexandria',    300000.00);
INSERT INTO departments (dept_id, dept_name, location, budget) VALUES (30, 'Human Resources',                     'Cairo',         200000.00);
INSERT INTO departments (dept_id, dept_name, location, budget) VALUES (40, 'Data ' || CHR(38) || ' AI',          'Smart Village', 450000.00);
INSERT INTO departments (dept_id, dept_name, location, budget) VALUES (50, 'Legal ' || CHR(38) || ' Compliance', 'New Capital',   150000.00);

-- 2. Insert Employees (Ordered top-down so Self-FK manager_id always references an existing row)
-- Emp 101: CEO (manager_id IS NULL)
-- Emp 110: Visiting Consultant (dept_id IS NULL intentionally for LEFT/FULL OUTER JOIN demos)
INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (101, 'Ahmed',   'Hassan',  'ahmed.hassan@smarttech.eg',  'Chief Executive Officer', 28000.00, NULL, TO_DATE('2020-01-15', 'YYYY-MM-DD'), 10, NULL);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (102, 'Sara',    'Mansour', 'sara.mansour@smarttech.eg',  'Engineering Manager',     21000.00, 0.10, TO_DATE('2021-03-01', 'YYYY-MM-DD'), 10, 101);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (105, 'Mona',    'Youssef', 'mona.youssef@smarttech.eg',  'Finance Director',        22000.00, 0.15, TO_DATE('2020-07-10', 'YYYY-MM-DD'), 20, 101);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (107, 'Huda',    'Ibrahim', 'huda.ibrahim@smarttech.eg',  'HR Manager',              18000.00, 0.10, TO_DATE('2021-09-20', 'YYYY-MM-DD'), 30, 101);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (108, 'Youssef', 'Tarek',   'youssef.tarek@smarttech.eg', 'Data Engineer',           17500.00, 0.08, TO_DATE('2022-02-14', 'YYYY-MM-DD'), 40, 101);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (103, 'Omar',    'Khaled',  'omar.khaled@smarttech.eg',   'Senior Backend Engineer', 16500.00, NULL, TO_DATE('2022-05-12', 'YYYY-MM-DD'), 10, 102);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (104, 'Nour',    'El-Din',  'nour.eldin@smarttech.eg',    'Database Administrator',  15000.00, 0.05, TO_DATE('2023-01-08', 'YYYY-MM-DD'), 10, 102);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (106, 'Karim',   'Adel',    'karim.adel@smarttech.eg',    'Payroll Specialist',      12000.00, NULL, TO_DATE('2023-06-01', 'YYYY-MM-DD'), 20, 105);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (109, 'Salma',   'Nabil',   'salma.nabil@smarttech.eg',   'ML Analyst',              14000.00, NULL, TO_DATE('2024-01-10', 'YYYY-MM-DD'), 40, 108);

INSERT INTO employees (emp_id, first_name, last_name, email, job_title, salary, commission_pct, hire_date, dept_id, manager_id)
VALUES (110, 'Tarek',   'Mostafa', 'tarek.mostafa@smarttech.eg', 'Visiting Consultant',     11000.00, NULL, TO_DATE('2025-02-01', 'YYYY-MM-DD'), NULL, 102);

-- 3. Insert Bank Accounts
-- Account 1: Company Treasury (balance 250,000 EGP)
-- Account 11 (Emp 110 Tarek Mostafa): FROZEN intentionally for business-rule rollback demo
INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (1,  'ACC-COMP-001', 'SmartTech Corp Treasury', 'COMPANY',  NULL, 250000.00, 'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (2,  'ACC-EMP-101',  'Ahmed Hassan',            'EMPLOYEE', 101,  45000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (3,  'ACC-EMP-102',  'Sara Mansour',            'EMPLOYEE', 102,  32000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (4,  'ACC-EMP-103',  'Omar Khaled',             'EMPLOYEE', 103,  24000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (5,  'ACC-EMP-104',  'Nour El-Din',             'EMPLOYEE', 104,  19500.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (6,  'ACC-EMP-105',  'Mona Youssef',            'EMPLOYEE', 105,  38000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (7,  'ACC-EMP-106',  'Karim Adel',              'EMPLOYEE', 106,  15000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (8,  'ACC-EMP-107',  'Huda Ibrahim',            'EMPLOYEE', 107,  27000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (9,  'ACC-EMP-108',  'Youssef Tarek',           'EMPLOYEE', 108,  29000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (10, 'ACC-EMP-109',  'Salma Nabil',             'EMPLOYEE', 109,  16000.00,  'ACTIVE');

INSERT INTO bank_accounts (account_id, account_no, owner_name, account_type, emp_id, balance, status)
VALUES (11, 'ACC-EMP-110',  'Tarek Mostafa',           'EMPLOYEE', 110,  12000.00,  'FROZEN');

-- 4. Insert Historical Payroll Transfers
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (1, 1, 3, 21000.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Sara Mansour');

INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (2, 1, 4, 16500.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Omar Khaled');

INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (3, 1, 5, 15000.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Nour El-Din');

INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (4, 1, 4,  2500.00, 'BONUS',  'COMMITTED', 'Q1 Release Excellence Bonus - Omar Khaled');

-- 5. Insert Former Employees (103 and 108 were rehired and also exist in EMPLOYEES)
INSERT INTO former_employees (emp_id, first_name, last_name, email, dept_name)
VALUES (201, 'Mostafa', 'Samir',  'mostafa.samir@smarttech.eg',  'Engineering');

INSERT INTO former_employees (emp_id, first_name, last_name, email, dept_name)
VALUES (202, 'Laila',   'Fathy',  'laila.fathy@smarttech.eg',    'Human Resources');

INSERT INTO former_employees (emp_id, first_name, last_name, email, dept_name)
VALUES (103, 'Omar',    'Khaled', 'omar.khaled@smarttech.eg',    'Engineering');

INSERT INTO former_employees (emp_id, first_name, last_name, email, dept_name)
VALUES (108, 'Youssef', 'Tarek',  'youssef.tarek@smarttech.eg',  'Data ' || CHR(38) || ' AI');

COMMIT;
