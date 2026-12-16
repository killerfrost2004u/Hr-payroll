-- ============================================================================
-- File: 03_lec1_to_4_queries.sql
-- Project: Smart HR & Payroll Transfer System (Database II — Oracle SQL)
-- Description: Complete coverage of Lectures 1 to 4:
--   - Lecture 1: Basic SELECT, Aliases, DISTINCT, WHERE, BETWEEN, IN, LIKE, IS NULL, ORDER BY
--   - Lecture 2: Single-Row Functions (UPPER, NVL, TO_CHAR, ROUND, MONTHS_BETWEEN, CASE)
--                and Group Functions (COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING)
--   - Lecture 3: INNER JOIN, LEFT/RIGHT/FULL OUTER JOIN, SELF JOIN
--   - Lecture 4: Subqueries (Single-Row, Multi-Row, Correlated EXISTS) & Set Operators
-- ============================================================================

-- ----------------------------------------------------------------------------
-- LECTURE 1: Basic SELECT, Filtering & Sorting
-- ----------------------------------------------------------------------------

-- 1.1 Select distinct department IDs currently assigned to employees
SELECT DISTINCT dept_id
FROM employees
ORDER BY dept_id;

-- 1.2 Filter employees earning between 15,000 and 25,000 whose email starts with 's' or 'o'
SELECT emp_id,
       first_name || ' ' || last_name AS full_name,
       job_title,
       salary
FROM employees
WHERE salary BETWEEN 15000 AND 25000
  AND (LOWER(first_name) LIKE 's%' OR LOWER(first_name) LIKE 'o%')
ORDER BY salary DESC;

-- 1.3 Find employees without a commission or without an assigned department (IS NULL)
SELECT emp_id, first_name, last_name, dept_id, commission_pct
FROM employees
WHERE dept_id IS NULL
   OR commission_pct IS NULL
ORDER BY emp_id;

-- ----------------------------------------------------------------------------
-- LECTURE 2: Single-Row Functions & Group Aggregation
-- ----------------------------------------------------------------------------

-- 2.1 Single-row functions: UPPER, NVL (replaces NULL commission with 0),
--     MONTHS_BETWEEN, ROUND, TO_CHAR, and CASE WHEN salary classification
SELECT emp_id,
       UPPER(last_name) || ', ' || INITCAP(first_name) AS formatted_name,
       TO_CHAR(salary, '99,999.00')                     AS base_salary_fmt,
       NVL(commission_pct, 0)                           AS comm_rate,
       ROUND(salary * (1 + NVL(commission_pct, 0)), 2)  AS total_monthly_comp,
       ROUND(MONTHS_BETWEEN(SYSDATE, hire_date), 1)     AS tenure_months,
       CASE
           WHEN salary >= 20000 THEN 'Executive / Lead'
           WHEN salary >= 15000 THEN 'Senior Tier'
           ELSE 'Associate / Standard'
       END AS pay_grade
FROM employees
ORDER BY total_monthly_comp DESC;

-- 2.2 Group functions with GROUP BY and HAVING:
--     Only show departments with total monthly payroll >= 30,000 EGP
SELECT d.dept_id,
       d.dept_name,
       COUNT(e.emp_id)         AS headcount,
       MIN(e.salary)           AS min_salary,
       MAX(e.salary)           AS max_salary,
       ROUND(AVG(e.salary), 2) AS avg_salary,
       SUM(e.salary)           AS total_payroll
FROM departments d
JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name
HAVING SUM(e.salary) >= 30000
ORDER BY total_payroll DESC;

-- ----------------------------------------------------------------------------
-- LECTURE 3: Joins (INNER, LEFT, RIGHT, FULL OUTER, SELF JOIN)
-- ----------------------------------------------------------------------------

-- 3.1 INNER JOIN: Active employees matched to their department and bank account
SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       d.dept_name,
       b.account_no,
       b.balance,
       b.status AS account_status
FROM employees e
INNER JOIN departments d   ON e.dept_id = d.dept_id
INNER JOIN bank_accounts b ON b.emp_id  = e.emp_id
ORDER BY e.emp_id;

-- 3.2 LEFT OUTER JOIN (from EMPLOYEES): Keeps Tarek Mostafa (dept_id IS NULL)
SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       e.job_title,
       NVL(d.dept_name, 'UNASSIGNED') AS department_name
FROM employees e
LEFT OUTER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;

-- 3.3 RIGHT OUTER JOIN: Keeps Legal & Compliance (Dept 50) even with 0 employees
SELECT d.dept_id,
       d.dept_name,
       d.location,
       COUNT(e.emp_id) AS employee_count
FROM employees e
RIGHT OUTER JOIN departments d ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name, d.location
ORDER BY d.dept_id;

-- 3.4 FULL OUTER JOIN (Oracle native): Shows both unassigned consultant AND empty dept
SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       d.dept_id,
       d.dept_name
FROM employees e
FULL OUTER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY d.dept_id NULLS LAST, e.emp_id NULLS LAST;

-- 3.5 SELF JOIN: Employee reporting hierarchy (Employee -> Direct Manager)
SELECT e.emp_id,
       e.first_name || ' ' || e.last_name                       AS employee_name,
       e.job_title,
       NVL(m.first_name || ' ' || m.last_name, 'Top Management') AS manager_name,
       NVL(m.job_title, 'Board / None')                         AS manager_title
FROM employees e
LEFT OUTER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;

-- ----------------------------------------------------------------------------
-- LECTURE 4: Subqueries & Set Operators
-- ----------------------------------------------------------------------------

-- 4.1 Single-Row Subquery: Employees earning strictly above the company average
SELECT emp_id,
       first_name || ' ' || last_name AS employee_name,
       job_title,
       salary,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS above_avg_by
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;

-- 4.2 Multi-Row Subquery (IN): Employees working in Cairo-based departments
SELECT emp_id, first_name, last_name, dept_id
FROM employees
WHERE dept_id IN (
    SELECT dept_id
    FROM departments
    WHERE location = 'Cairo'
)
ORDER BY emp_id;

-- 4.3 Correlated Subquery: Highest-paid employee in each department
SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       e.dept_id,
       e.salary
FROM employees e
WHERE e.salary = (
    SELECT MAX(e2.salary)
    FROM employees e2
    WHERE e2.dept_id = e.dept_id
)
ORDER BY e.dept_id;

-- 4.4 Correlated EXISTS: Departments that have at least one employee
SELECT d.dept_id, d.dept_name
FROM departments d
WHERE EXISTS (
    SELECT 1
    FROM employees e
    WHERE e.dept_id = d.dept_id
)
ORDER BY d.dept_id;

-- 4.5 Set Operator UNION (eliminates duplicate rehired rows 103 & 108)
SELECT emp_id, first_name, last_name, email FROM employees
UNION
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;

-- 4.6 Set Operator UNION ALL (preserves duplicates to show all records)
SELECT emp_id, first_name, last_name, email FROM employees
UNION ALL
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;

-- 4.7 Set Operator INTERSECT (finds rehired employees present in both tables: 103, 108)
SELECT emp_id, first_name, last_name, email FROM employees
INTERSECT
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;

-- 4.8 Set Operator MINUS (Oracle syntax; SQLite equivalent is EXCEPT)
--     Finds current employees who have NEVER been in former_employees
SELECT emp_id, first_name, last_name, email FROM employees
MINUS
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;
