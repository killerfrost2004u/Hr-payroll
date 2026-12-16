/**
 * Centralized SQL Query Catalog (Single Source of Truth for Lec 1–4 & Dashboard).
 * Every item pairs the live SQLite query executed in the browser with its
 * authentic Oracle SQL equivalent and a concise explanation note.
 */

export type LectureGroup = 'Lec 1–2' | 'Lec 3' | 'Lec 4';

export interface SqlCatalogItem {
  id: string;
  lecture: LectureGroup;
  category: string;
  title: string;
  description: string;
  sqliteSql: string;
  oracleSql: string;
  oracleNote: string;
}

/** Dashboard KPI summary query (1 row with 4 aggregate metrics). */
export const DASHBOARD_STATS_QUERY = {
  sqliteSql: `SELECT
    (SELECT COUNT(*) FROM employees) AS employee_count,
    (SELECT balance FROM bank_accounts WHERE account_id = 1) AS treasury_balance,
    (SELECT ROUND(SUM(salary), 2) FROM employees) AS monthly_payroll_total,
    (SELECT COUNT(*) FROM payroll_transfers WHERE status = 'COMMITTED') AS committed_transfers;`,
  oracleSql: `SELECT
    (SELECT COUNT(*) FROM employees) AS employee_count,
    (SELECT balance FROM bank_accounts WHERE account_id = 1) AS treasury_balance,
    (SELECT ROUND(SUM(salary), 2) FROM employees) AS monthly_payroll_total,
    (SELECT COUNT(*) FROM payroll_transfers WHERE status = 'COMMITTED') AS committed_transfers
FROM DUAL;`,
  oracleNote: 'Oracle requires `FROM DUAL` when selecting scalar subqueries without a base table; SQLite permits omitting FROM.',
};

/** Dashboard directory query joining employees, departments, and bank accounts. */
export const DASHBOARD_DIRECTORY_QUERY = {
  sqliteSql: `SELECT
    e.emp_id AS ID,
    e.first_name || ' ' || e.last_name AS Employee,
    e.job_title AS Job_Title,
    COALESCE(d.dept_name, 'UNASSIGNED') AS Department,
    e.salary AS Salary_EGP,
    b.account_no AS Account_No,
    b.balance AS Balance_EGP,
    b.status AS Account_Status
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
INNER JOIN bank_accounts b ON b.emp_id = e.emp_id
WHERE (? = '' OR LOWER(e.first_name || ' ' || e.last_name || ' ' || e.job_title) LIKE '%' || LOWER(?) || '%')
  AND (? = 'ALL' OR (? = 'UNASSIGNED' AND e.dept_id IS NULL) OR CAST(e.dept_id AS TEXT) = ?)
ORDER BY e.emp_id;`,
  oracleSql: `SELECT
    e.emp_id AS ID,
    e.first_name || ' ' || e.last_name AS Employee,
    e.job_title AS Job_Title,
    NVL(d.dept_name, 'UNASSIGNED') AS Department,
    e.salary AS Salary_EGP,
    b.account_no AS Account_No,
    b.balance AS Balance_EGP,
    b.status AS Account_Status
FROM employees e
LEFT OUTER JOIN departments d ON e.dept_id = d.dept_id
INNER JOIN bank_accounts b ON b.emp_id = e.emp_id
ORDER BY e.emp_id;`,
  oracleNote: 'Oracle uses `NVL(expr, fallback)` instead of `COALESCE` for 2-argument NULL substitution.',
};

export const DEPARTMENT_FILTER_QUERY = `SELECT dept_id, dept_name FROM departments ORDER BY dept_id;`;

/** Curated Lecture 1–4 SQL Catalog displayed and executed in Tab 2 (SQL Lab). */
export const HR_QUERY_CATALOG: SqlCatalogItem[] = [
  {
    id: 'lec1-filter',
    lecture: 'Lec 1–2',
    category: 'Basic SELECT & Filtering',
    title: 'Salary Range & NULL Filtering (BETWEEN, LIKE, IS NULL)',
    description:
      'Demonstrates Lec 1 WHERE clauses: BETWEEN range filtering, pattern matching with LIKE, and explicit IS NULL checks.',
    sqliteSql: `SELECT emp_id,
       first_name || ' ' || last_name AS full_name,
       job_title,
       salary,
       commission_pct
FROM employees
WHERE salary BETWEEN 12000 AND 25000
  AND (commission_pct IS NULL OR LOWER(first_name) LIKE 's%')
ORDER BY salary DESC;`,
    oracleSql: `SELECT emp_id,
       first_name || ' ' || last_name AS full_name,
       job_title,
       salary,
       commission_pct
FROM employees
WHERE salary BETWEEN 12000 AND 25000
  AND (commission_pct IS NULL OR LOWER(first_name) LIKE 's%')
ORDER BY salary DESC;`,
    oracleNote:
      'Standard ANSI SQL (BETWEEN, LIKE, IS NULL, || concatenation) works identically in both Oracle SQL and SQLite.',
  },
  {
    id: 'lec2-single-row',
    lecture: 'Lec 1–2',
    category: 'Single-Row Functions & CASE',
    title: 'Compensation Calculation with UPPER, NULL Handling & CASE',
    description:
      'Formats employee names, replaces NULL commission with 0, computes total monthly pay, and classifies pay grades.',
    sqliteSql: `SELECT emp_id,
       UPPER(last_name) || ', ' || first_name AS formatted_name,
       salary AS base_salary,
       COALESCE(commission_pct, 0) AS comm_rate,
       ROUND(salary * (1 + COALESCE(commission_pct, 0)), 2) AS total_monthly_comp,
       CASE
           WHEN salary >= 20000 THEN 'Executive / Lead'
           WHEN salary >= 15000 THEN 'Senior Tier'
           ELSE 'Associate / Standard'
       END AS pay_grade
FROM employees
ORDER BY total_monthly_comp DESC;`,
    oracleSql: `SELECT emp_id,
       UPPER(last_name) || ', ' || INITCAP(first_name) AS formatted_name,
       TO_CHAR(salary, '99,999.00') AS base_salary,
       NVL(commission_pct, 0) AS comm_rate,
       ROUND(salary * (1 + NVL(commission_pct, 0)), 2) AS total_monthly_comp,
       CASE
           WHEN salary >= 20000 THEN 'Executive / Lead'
           WHEN salary >= 15000 THEN 'Senior Tier'
           ELSE 'Associate / Standard'
       END AS pay_grade
FROM employees
ORDER BY total_monthly_comp DESC;`,
    oracleNote:
      'Oracle uses `NVL(commission_pct, 0)`, `INITCAP()`, and `TO_CHAR()` for formatted numeric output; ANSI `COALESCE` also works in Oracle.',
  },
  {
    id: 'lec2-aggregates',
    lecture: 'Lec 1–2',
    category: 'Group Functions (GROUP BY / HAVING)',
    title: 'Department Payroll Summary (HAVING >= 30,000 EGP)',
    description:
      'Aggregates headcount, min, max, average, and total payroll per department, filtering groups with HAVING.',
    sqliteSql: `SELECT d.dept_id,
       d.dept_name,
       COUNT(e.emp_id) AS headcount,
       MIN(e.salary) AS min_salary,
       MAX(e.salary) AS max_salary,
       ROUND(AVG(e.salary), 2) AS avg_salary,
       SUM(e.salary) AS total_payroll
FROM departments d
JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name
HAVING SUM(e.salary) >= 30000
ORDER BY total_payroll DESC;`,
    oracleSql: `SELECT d.dept_id,
       d.dept_name,
       COUNT(e.emp_id) AS headcount,
       MIN(e.salary) AS min_salary,
       MAX(e.salary) AS max_salary,
       ROUND(AVG(e.salary), 2) AS avg_salary,
       SUM(e.salary) AS total_payroll
FROM departments d
JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name
HAVING SUM(e.salary) >= 30000
ORDER BY total_payroll DESC;`,
    oracleNote:
      'Remember the rule: WHERE filters individual rows BEFORE grouping; HAVING filters aggregated groups AFTER GROUP BY.',
  },
  {
    id: 'lec3-inner-join',
    lecture: 'Lec 3',
    category: 'INNER JOIN (3-Table)',
    title: 'Assigned Employees with Department & Bank Account',
    description:
      'Joins employees, departments, and bank_accounts. Notice Tarek Mostafa (dept_id NULL) and Dept 50 (0 staff) are excluded.',
    sqliteSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       d.dept_name,
       b.account_no,
       b.balance,
       b.status AS account_status
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
INNER JOIN bank_accounts b ON b.emp_id = e.emp_id
ORDER BY e.emp_id;`,
    oracleSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       d.dept_name,
       b.account_no,
       b.balance,
       b.status AS account_status
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
INNER JOIN bank_accounts b ON b.emp_id = e.emp_id
ORDER BY e.emp_id;`,
    oracleNote:
      'INNER JOIN returns only rows with matching keys across all joined tables.',
  },
  {
    id: 'lec3-left-outer-emp',
    lecture: 'Lec 3',
    category: 'LEFT OUTER JOIN',
    title: 'All Employees Including Unassigned Consultant (dept_id NULL)',
    description:
      'Preserves every employee on the left side, revealing Visiting Consultant Tarek Mostafa whose dept_id is NULL.',
    sqliteSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       e.job_title,
       COALESCE(d.dept_name, 'UNASSIGNED') AS department_name
FROM employees e
LEFT OUTER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;`,
    oracleSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       e.job_title,
       NVL(d.dept_name, 'UNASSIGNED') AS department_name
FROM employees e
LEFT OUTER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;`,
    oracleNote:
      'Oracle also supports legacy `(+)` syntax (`WHERE e.dept_id = d.dept_id(+)`), though ANSI `LEFT OUTER JOIN` is preferred.',
  },
  {
    id: 'lec3-left-outer-dept',
    lecture: 'Lec 3',
    category: 'OUTER JOIN (Empty Dept)',
    title: 'All Departments Including Empty Legal & Compliance (Dept 50)',
    description:
      'Starts from departments so Legal & Compliance (0 employees) still appears with employee_count = 0.',
    sqliteSql: `SELECT d.dept_id,
       d.dept_name,
       d.location,
       d.budget,
       COUNT(e.emp_id) AS employee_count
FROM departments d
LEFT OUTER JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name, d.location, d.budget
ORDER BY d.dept_id;`,
    oracleSql: `SELECT d.dept_id,
       d.dept_name,
       d.location,
       d.budget,
       COUNT(e.emp_id) AS employee_count
FROM employees e
RIGHT OUTER JOIN departments d ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name, d.location, d.budget
ORDER BY d.dept_id;`,
    oracleNote:
      'In Oracle, `employees e RIGHT OUTER JOIN departments d` is equivalent to `departments d LEFT OUTER JOIN employees e`. Notice `COUNT(e.emp_id)` returns 0 (not 1) for NULLs.',
  },
  {
    id: 'lec3-self-join',
    lecture: 'Lec 3',
    category: 'SELF JOIN',
    title: 'Employee Reporting Hierarchy (Employee -> Manager)',
    description:
      'Joins the employees table to itself via manager_id = emp_id to display each employee alongside their direct manager.',
    sqliteSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       e.job_title,
       COALESCE(m.first_name || ' ' || m.last_name, 'Top Management') AS manager_name,
       COALESCE(m.job_title, 'Board / None') AS manager_title
FROM employees e
LEFT OUTER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;`,
    oracleSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       e.job_title,
       NVL(m.first_name || ' ' || m.last_name, 'Top Management') AS manager_name,
       NVL(m.job_title, 'Board / None') AS manager_title
FROM employees e
LEFT OUTER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;`,
    oracleNote:
      'A SELF JOIN requires two distinct table aliases (`e` and `m`). Using LEFT OUTER JOIN keeps the CEO (`manager_id IS NULL`) in the result.',
  },
  {
    id: 'lec4-single-subquery',
    lecture: 'Lec 4',
    category: 'Single-Row Subquery',
    title: 'Employees Earning Above Company Average Salary',
    description:
      'Inner scalar subquery computes AVG(salary); outer query filters employees strictly above that threshold.',
    sqliteSql: `SELECT emp_id,
       first_name || ' ' || last_name AS employee_name,
       job_title,
       salary,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS above_avg_by
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;`,
    oracleSql: `SELECT emp_id,
       first_name || ' ' || last_name AS employee_name,
       job_title,
       salary,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS above_avg_by
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;`,
    oracleNote:
      'Single-row subqueries return exactly one value and pair with `>`, `=`, `<`, `>=`, or `<=`.',
  },
  {
    id: 'lec4-correlated-subquery',
    lecture: 'Lec 4',
    category: 'Correlated Subquery',
    title: 'Highest-Paid Employee in Each Department',
    description:
      'Correlated subquery references the outer row (e.dept_id) to find the maximum salary within each employee’s own department.',
    sqliteSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       d.dept_name,
       e.salary
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
WHERE e.salary = (
    SELECT MAX(e2.salary)
    FROM employees e2
    WHERE e2.dept_id = e.dept_id
)
ORDER BY e.dept_id;`,
    oracleSql: `SELECT e.emp_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       d.dept_name,
       e.salary
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
WHERE e.salary = (
    SELECT MAX(e2.salary)
    FROM employees e2
    WHERE e2.dept_id = e.dept_id
)
ORDER BY e.dept_id;`,
    oracleNote:
      'Unlike a normal subquery, a correlated subquery executes once per candidate outer row because it depends on `e.dept_id`.',
  },
  {
    id: 'lec4-set-union',
    lecture: 'Lec 4',
    category: 'Set Operator: UNION',
    title: 'Combined Staff Roster (Deduplicated Current + Former)',
    description:
      'Combines employees and former_employees while removing duplicate rows for rehired staff (103 Omar, 108 Youssef).',
    sqliteSql: `SELECT emp_id, first_name, last_name, email FROM employees
UNION
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;`,
    oracleSql: `SELECT emp_id, first_name, last_name, email FROM employees
UNION
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;`,
    oracleNote:
      'UNION sorts and removes duplicates (12 unique rows). Use `UNION ALL` if you want all 14 rows including duplicates without sorting overhead.',
  },
  {
    id: 'lec4-set-intersect',
    lecture: 'Lec 4',
    category: 'Set Operator: INTERSECT',
    title: 'Rehired Employees (Present in Both Current & Former Tables)',
    description:
      'Finds employees who previously left and were rehired (103 Omar Khaled & 108 Youssef Tarek).',
    sqliteSql: `SELECT emp_id, first_name, last_name, email FROM employees
INTERSECT
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;`,
    oracleSql: `SELECT emp_id, first_name, last_name, email FROM employees
INTERSECT
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;`,
    oracleNote:
      'INTERSECT requires both SELECT lists to have the same column count and compatible data types.',
  },
  {
    id: 'lec4-set-minus',
    lecture: 'Lec 4',
    category: 'Set Operator: MINUS / EXCEPT',
    title: 'Current Employees Who Were Never Former Staff',
    description:
      'Returns the 8 current employees who do not appear in former_employees (Oracle uses MINUS; SQLite uses EXCEPT).',
    sqliteSql: `SELECT emp_id, first_name, last_name, email FROM employees
EXCEPT
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;`,
    oracleSql: `SELECT emp_id, first_name, last_name, email FROM employees
MINUS
SELECT emp_id, first_name, last_name, email FROM former_employees
ORDER BY emp_id;`,
    oracleNote:
      'Oracle names the set-difference operator `MINUS`, whereas ANSI SQL & SQLite name the exact same operator `EXCEPT`.',
  },
];
