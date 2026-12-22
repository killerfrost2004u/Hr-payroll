-- ============================================================================
-- File: 03_lec1_to_4_queries.sql
-- Project: Smart HR & Payroll
-- Description: Clean Oracle SQL queries covering Lectures 1-4 (Basic SELECT,
--              Functions, GROUP BY/HAVING, Joins, Single-Row Subquery, Set Ops).
-- ============================================================================

-- 1. Employee & Account Directory (3-Table Join + NVL)
SELECT e.emp_id AS ID,
       e.first_name || ' ' || e.last_name AS Employee,
       e.job_title AS Job_Title,
       NVL(d.dept_name, 'Unassigned') AS Department,
       e.salary AS Salary_EGP,
       b.account_no AS Account_No,
       b.balance AS Balance_EGP,
       b.status AS Account_Status
FROM employees e
LEFT OUTER JOIN departments d ON e.dept_id = d.dept_id
INNER JOIN bank_accounts b ON b.emp_id = e.emp_id
ORDER BY e.emp_id;

-- 2. Department Payroll Summary (GROUP BY + HAVING)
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

-- 3. Manager Hierarchy (SELF JOIN + NVL)
SELECT e.emp_id AS ID,
       e.first_name || ' ' || e.last_name AS Employee,
       e.job_title AS Job_Title,
       NVL(m.first_name || ' ' || m.last_name, 'Top Management') AS Manager
FROM employees e
LEFT OUTER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;

-- 4. Above-Average Salaries (Single-Row Subquery)
SELECT emp_id AS ID,
       first_name || ' ' || last_name AS Employee,
       job_title AS Job_Title,
       salary AS Salary_EGP,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS Above_Avg_By
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;

-- 5. Set Operators: Full Staff History (UNION), Rehired (INTERSECT), Current-Only (MINUS)
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email FROM employees
UNION
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email FROM former_employees
ORDER BY ID;

SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email FROM employees
INTERSECT
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email FROM former_employees
ORDER BY ID;

SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email FROM employees
MINUS
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email FROM former_employees
ORDER BY ID;

-- 6. Unassigned Staff & Empty Departments (LEFT OUTER JOIN)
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
