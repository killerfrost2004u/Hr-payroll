-- ============================================================================
-- Smart HR and Payroll — Clean Oracle SQL Demo Script
-- Ready to paste and run in Oracle FreeSQL / Oracle Live SQL.
-- Includes: Schema (5 tables), Seed Data, 5 Business Reports, and SAVEPOINT Demo.
-- ============================================================================

SET DEFINE OFF;

-- 0. Safe Cleanup (so re-running the script never fails)
BEGIN
    FOR t IN (
        SELECT table_name
        FROM user_tables
        WHERE table_name IN ('PAYROLL_TRANSFERS', 'BANK_ACCOUNTS', 'FORMER_EMPLOYEES', 'EMPLOYEES', 'DEPARTMENTS')
    ) LOOP
        EXECUTE IMMEDIATE 'DROP TABLE ' || t.table_name || ' CASCADE CONSTRAINTS';
    END LOOP;
END;
/

-- 1. Create Tables (Normalized 3NF Schema)
CREATE TABLE departments (
    dept_id    NUMBER(4)     CONSTRAINT pk_departments PRIMARY KEY,
    dept_name  VARCHAR2(50)  CONSTRAINT nn_dept_name NOT NULL CONSTRAINT uq_dept_name UNIQUE,
    location   VARCHAR2(50)  CONSTRAINT nn_dept_loc  NOT NULL,
    budget     NUMBER(12,2)  CONSTRAINT nn_dept_bud  NOT NULL CONSTRAINT chk_dept_budget CHECK (budget >= 0)
);

CREATE TABLE employees (
    emp_id         NUMBER(6)     CONSTRAINT pk_employees PRIMARY KEY,
    first_name     VARCHAR2(30)  CONSTRAINT nn_emp_fname NOT NULL,
    last_name      VARCHAR2(30)  CONSTRAINT nn_emp_lname NOT NULL,
    email          VARCHAR2(80)  CONSTRAINT nn_emp_email NOT NULL CONSTRAINT uq_emp_email UNIQUE,
    job_title      VARCHAR2(50)  CONSTRAINT nn_emp_job   NOT NULL,
    salary         NUMBER(10,2)  CONSTRAINT nn_emp_sal   NOT NULL CONSTRAINT chk_emp_salary CHECK (salary > 0),
    commission_pct NUMBER(4,2)   CONSTRAINT chk_emp_comm CHECK (commission_pct BETWEEN 0 AND 1),
    hire_date      DATE          CONSTRAINT nn_emp_hdate NOT NULL,
    dept_id        NUMBER(4)     CONSTRAINT fk_emp_dept  REFERENCES departments(dept_id),
    manager_id     NUMBER(6)     CONSTRAINT fk_emp_mgr   REFERENCES employees(emp_id)
);

CREATE TABLE bank_accounts (
    account_id    NUMBER(6)     CONSTRAINT pk_bank_accounts PRIMARY KEY,
    account_no    VARCHAR2(20)  CONSTRAINT nn_acc_no    NOT NULL CONSTRAINT uq_acc_no UNIQUE,
    owner_name    VARCHAR2(80)  CONSTRAINT nn_acc_owner NOT NULL,
    account_type  VARCHAR2(15)  CONSTRAINT nn_acc_type  NOT NULL CONSTRAINT chk_acc_type CHECK (account_type IN ('COMPANY', 'EMPLOYEE')),
    emp_id        NUMBER(6)     CONSTRAINT fk_acc_emp   REFERENCES employees(emp_id),
    balance       NUMBER(14,2)  CONSTRAINT nn_acc_bal   NOT NULL CONSTRAINT chk_acc_bal  CHECK (balance >= 0),
    status        VARCHAR2(10)  DEFAULT 'ACTIVE' CONSTRAINT nn_acc_stat NOT NULL CONSTRAINT chk_acc_stat CHECK (status IN ('ACTIVE', 'FROZEN'))
);

CREATE TABLE payroll_transfers (
    transfer_id      NUMBER(10)     CONSTRAINT pk_payroll_transfers PRIMARY KEY,
    from_account_id  NUMBER(6)      CONSTRAINT nn_tx_from NOT NULL CONSTRAINT fk_tx_from REFERENCES bank_accounts(account_id),
    to_account_id    NUMBER(6)      CONSTRAINT nn_tx_to   NOT NULL CONSTRAINT fk_tx_to   REFERENCES bank_accounts(account_id),
    amount           NUMBER(12,2)   CONSTRAINT nn_tx_amt  NOT NULL CONSTRAINT chk_tx_amt CHECK (amount > 0),
    transfer_type    VARCHAR2(15)   CONSTRAINT nn_tx_type NOT NULL CONSTRAINT chk_tx_type CHECK (transfer_type IN ('SALARY', 'BONUS', 'ADJUSTMENT')),
    status           VARCHAR2(15)   CONSTRAINT nn_tx_stat NOT NULL CONSTRAINT chk_tx_stat CHECK (status IN ('COMMITTED', 'ROLLED_BACK', 'FAILED')),
    note             VARCHAR2(200),
    created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP CONSTRAINT nn_tx_ts NOT NULL
);

CREATE TABLE former_employees (
    emp_id      NUMBER(6)     CONSTRAINT pk_former_emp PRIMARY KEY,
    first_name  VARCHAR2(30)  CONSTRAINT nn_femp_fname NOT NULL,
    last_name   VARCHAR2(30)  CONSTRAINT nn_femp_lname NOT NULL,
    email       VARCHAR2(80)  CONSTRAINT nn_femp_email NOT NULL,
    dept_name   VARCHAR2(50)  CONSTRAINT nn_femp_dept  NOT NULL
);

-- 2. Seed Sample HR and Accounts Data
INSERT INTO departments VALUES (10, 'Engineering',                         'Cairo',         500000.00);
INSERT INTO departments VALUES (20, 'Finance ' || CHR(38) || ' Payroll',  'Alexandria',    300000.00);
INSERT INTO departments VALUES (30, 'Human Resources',                     'Cairo',         200000.00);
INSERT INTO departments VALUES (40, 'Data ' || CHR(38) || ' AI',          'Smart Village', 450000.00);
INSERT INTO departments VALUES (50, 'Legal ' || CHR(38) || ' Compliance', 'New Capital',   150000.00);

INSERT INTO employees VALUES (101, 'Ahmed',   'Hassan',  'ahmed.hassan@smarttech.eg',  'Chief Executive Officer', 28000.00, NULL, TO_DATE('2020-01-15', 'YYYY-MM-DD'), 10, NULL);
INSERT INTO employees VALUES (102, 'Sara',    'Mansour', 'sara.mansour@smarttech.eg',  'Engineering Manager',     21000.00, 0.10, TO_DATE('2021-03-01', 'YYYY-MM-DD'), 10, 101);
INSERT INTO employees VALUES (105, 'Mona',    'Youssef', 'mona.youssef@smarttech.eg',  'Finance Director',        22000.00, 0.15, TO_DATE('2020-07-10', 'YYYY-MM-DD'), 20, 101);
INSERT INTO employees VALUES (107, 'Huda',    'Ibrahim', 'huda.ibrahim@smarttech.eg',  'HR Manager',              18000.00, 0.10, TO_DATE('2021-09-20', 'YYYY-MM-DD'), 30, 101);
INSERT INTO employees VALUES (108, 'Youssef', 'Tarek',   'youssef.tarek@smarttech.eg', 'Data Engineer',           17500.00, 0.08, TO_DATE('2022-02-14', 'YYYY-MM-DD'), 40, 101);
INSERT INTO employees VALUES (103, 'Omar',    'Khaled',  'omar.khaled@smarttech.eg',   'Senior Backend Engineer', 16500.00, NULL, TO_DATE('2022-05-12', 'YYYY-MM-DD'), 10, 102);
INSERT INTO employees VALUES (104, 'Nour',    'El-Din',  'nour.eldin@smarttech.eg',    'Database Administrator',  15000.00, 0.05, TO_DATE('2023-01-08', 'YYYY-MM-DD'), 10, 102);
INSERT INTO employees VALUES (106, 'Karim',   'Adel',    'karim.adel@smarttech.eg',    'Payroll Specialist',      12000.00, NULL, TO_DATE('2023-06-01', 'YYYY-MM-DD'), 20, 105);
INSERT INTO employees VALUES (109, 'Salma',   'Nabil',   'salma.nabil@smarttech.eg',   'ML Analyst',              14000.00, NULL, TO_DATE('2024-01-10', 'YYYY-MM-DD'), 40, 108);
INSERT INTO employees VALUES (110, 'Tarek',   'Mostafa', 'tarek.mostafa@smarttech.eg', 'Visiting Consultant',     11000.00, NULL, TO_DATE('2025-02-01', 'YYYY-MM-DD'), NULL, 102);

INSERT INTO bank_accounts VALUES (1,  'ACC-COMP-001', 'SmartTech Corp Treasury', 'COMPANY',  NULL, 250000.00, 'ACTIVE');
INSERT INTO bank_accounts VALUES (2,  'ACC-EMP-101',  'Ahmed Hassan',            'EMPLOYEE', 101,  45000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (3,  'ACC-EMP-102',  'Sara Mansour',            'EMPLOYEE', 102,  32000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (4,  'ACC-EMP-103',  'Omar Khaled',             'EMPLOYEE', 103,  24000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (5,  'ACC-EMP-104',  'Nour El-Din',             'EMPLOYEE', 104,  19500.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (6,  'ACC-EMP-105',  'Mona Youssef',            'EMPLOYEE', 105,  38000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (7,  'ACC-EMP-106',  'Karim Adel',              'EMPLOYEE', 106,  15000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (8,  'ACC-EMP-107',  'Huda Ibrahim',            'EMPLOYEE', 107,  27000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (9,  'ACC-EMP-108',  'Youssef Tarek',           'EMPLOYEE', 108,  29000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (10, 'ACC-EMP-109',  'Salma Nabil',             'EMPLOYEE', 109,  16000.00,  'ACTIVE');
INSERT INTO bank_accounts VALUES (11, 'ACC-EMP-110',  'Tarek Mostafa',           'EMPLOYEE', 110,  12000.00,  'FROZEN');

INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (1, 1, 3, 21000.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Sara Mansour');
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (2, 1, 4, 16500.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Omar Khaled');
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (3, 1, 5, 15000.00, 'SALARY', 'COMMITTED', 'January Monthly Salary - Nour El-Din');
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (4, 1, 4,  2500.00, 'BONUS',  'COMMITTED', 'Q1 Release Excellence Bonus - Omar Khaled');

INSERT INTO former_employees VALUES (201, 'Mostafa', 'Samir',  'mostafa.samir@smarttech.eg',  'Engineering');
INSERT INTO former_employees VALUES (202, 'Laila',   'Fathy',  'laila.fathy@smarttech.eg',    'Human Resources');
INSERT INTO former_employees VALUES (103, 'Omar',    'Khaled', 'omar.khaled@smarttech.eg',    'Engineering');
INSERT INTO former_employees VALUES (108, 'Youssef', 'Tarek',  'youssef.tarek@smarttech.eg',  'Data ' || CHR(38) || ' AI');

COMMIT;

-- ============================================================================
-- 3. The 5 Business Reports (Matching the Web App Reports Tab)
-- ============================================================================

-- Report 1: Department Payroll Summary (GROUP BY + HAVING)
SELECT d.dept_id AS Dept_ID,
       d.dept_name AS Department,
       COUNT(e.emp_id) AS Headcount,
       MIN(e.salary) AS Min_Salary,
       MAX(e.salary) AS Max_Salary,
       ROUND(AVG(e.salary), 2) AS Avg_Salary,
       SUM(e.salary) AS Total_Payroll
FROM departments d
JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name
HAVING SUM(e.salary) >= 30000
ORDER BY Total_Payroll DESC;

-- Report 2: Manager Hierarchy (SELF JOIN + NVL)
SELECT e.emp_id AS ID,
       e.first_name || ' ' || e.last_name AS Employee,
       e.job_title AS Job_Title,
       NVL(m.first_name || ' ' || m.last_name, 'Top Management') AS Manager
FROM employees e
LEFT OUTER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;

-- Report 3: Above-Average Salaries (Single-Row Subquery)
SELECT emp_id AS ID,
       first_name || ' ' || last_name AS Employee,
       job_title AS Job_Title,
       salary AS Salary_EGP,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS Above_Avg_By
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;

-- Report 4a: Full Staff History (UNION)
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM employees
UNION
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM former_employees
ORDER BY ID;

-- Report 4b: Rehired Staff Only (INTERSECT)
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM employees
INTERSECT
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM former_employees
ORDER BY ID;

-- Report 5: Unassigned Staff and Empty Departments (LEFT OUTER JOIN)
SELECT 'Unassigned Employee' AS Finding,
       e.first_name || ' ' || e.last_name AS Name,
       e.job_title AS Detail
FROM employees e
LEFT OUTER JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL
UNION ALL
SELECT 'Empty Department' AS Finding,
       d.dept_name AS Name,
       d.location AS Detail
FROM departments d
LEFT OUTER JOIN employees e ON d.dept_id = e.dept_id
WHERE e.emp_id IS NULL;

-- ============================================================================
-- 4. Payroll Transfer Transaction Demo (SAVEPOINT + ROLLBACK TO SAVEPOINT + COMMIT)
-- ============================================================================

-- Step 1: Deduct Nour El-Din's 15,000 EGP salary from Treasury and credit Nour
UPDATE bank_accounts SET balance = balance - 15000.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 15000.00 WHERE account_id = 5;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (5, 1, 5, 15000.00, 'SALARY', 'COMMITTED', 'Monthly Salary - Nour El-Din');

-- Step 2: Create a Savepoint after salary succeeds
SAVEPOINT sp_after_salary;

-- Step 3: Apply an accidental 50,000 EGP bonus
UPDATE bank_accounts SET balance = balance - 50000.00 WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + 50000.00 WHERE account_id = 5;

-- Step 4: Undo ONLY the bonus back to the savepoint, then COMMIT the salary
ROLLBACK TO SAVEPOINT sp_after_salary;
COMMIT;

-- Final Check: Treasury = 235,000.00 | Nour El-Din = 34,500.00
SELECT account_no, owner_name, balance, status
FROM bank_accounts
WHERE account_id IN (1, 5)
ORDER BY account_id;
