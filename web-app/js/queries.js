/**
 * Centralized SQL Query Catalog (Single Source of Truth).
 * Keeps all SQL queries separate from UI rendering logic.
 */
(function () {
  /** Tab 1 (Employees): Top 4 KPI summary values. */
  const DASHBOARD_STATS_QUERY = `SELECT
    (SELECT COUNT(*) FROM employees) AS employee_count,
    (SELECT balance FROM bank_accounts WHERE account_id = 1) AS treasury_balance,
    (SELECT ROUND(SUM(salary), 2) FROM employees) AS monthly_payroll_total,
    (SELECT COUNT(*) FROM payroll_transfers WHERE status = 'COMMITTED') AS completed_transfers;`;

  /** Tab 1 (Employees): Searchable & filterable Employee + Account directory. */
  const EMPLOYEES_DIRECTORY_QUERY = {
    sql: `SELECT
    e.emp_id AS ID,
    e.first_name || ' ' || e.last_name AS Employee,
    e.job_title AS Job_Title,
    COALESCE(d.dept_name, 'Unassigned') AS Department,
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
    oracleNote: "Oracle SQL uses NVL(d.dept_name, 'Unassigned') as an alternative to COALESCE.",
  };

  const DEPARTMENT_OPTIONS_QUERY = `SELECT dept_id, dept_name FROM departments ORDER BY dept_id;`;

  /** Tab 2 (Reports): Exactly 5 clean business reports. */
  const BUSINESS_REPORTS = [
    {
      id: 'dept-payroll',
      title: 'Department Payroll Summary',
      description: 'Headcount, salary range, average, and total monthly payroll for major departments (>= 30,000 EGP).',
      sql: `SELECT d.dept_id AS Dept_ID,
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
ORDER BY Total_Payroll DESC;`,
    },
    {
      id: 'manager-hierarchy',
      title: 'Manager Hierarchy',
      description: 'Shows every employee alongside their direct manager using a self-join.',
      sql: `SELECT e.emp_id AS ID,
       e.first_name || ' ' || e.last_name AS Employee,
       e.job_title AS Job_Title,
       COALESCE(m.first_name || ' ' || m.last_name, 'Top Management') AS Manager
FROM employees e
LEFT OUTER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;`,
      oracleNote: "Oracle SQL commonly writes NVL(m.first_name || ' ' || m.last_name, 'Top Management').",
    },
    {
      id: 'above-avg',
      title: 'Above-Average Salaries',
      description: 'Lists employees earning above the company-wide average monthly salary.',
      sql: `SELECT emp_id AS ID,
       first_name || ' ' || last_name AS Employee,
       job_title AS Job_Title,
       salary AS Salary_EGP,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS Above_Avg_By
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;`,
    },
    {
      id: 'staff-history',
      title: 'Full Staff History',
      description: 'Combines current and former employees, or filters strictly to rehired staff.',
      sql: `SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM employees
UNION
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM former_employees
ORDER BY ID;`,
      altToggleLabel: {
        primary: 'All Staff (UNION)',
        secondary: 'Rehired Only (INTERSECT)',
      },
      altSql: `SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM employees
INTERSECT
SELECT emp_id AS ID, first_name || ' ' || last_name AS Full_Name, email AS Email
FROM former_employees
ORDER BY ID;`,
      oracleNote: 'Note: For set difference, Oracle uses MINUS whereas SQLite uses EXCEPT.',
    },
    {
      id: 'unassigned-empty',
      title: 'Unassigned Staff & Empty Departments',
      description: 'Finds employees without an assigned department and departments with zero employees.',
      sql: `SELECT 'Unassigned Employee' AS Finding,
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
WHERE e.emp_id IS NULL;`,
      oracleNote: 'In Oracle SQL, departments with no staff can also be queried with RIGHT OUTER JOIN.',
    },
  ];

  /** Tab 3 (Payroll Transfer): Parameterized DML & TCL queries. */
  const TRANSFER_QUERIES = {
    fetchAccounts: `SELECT
    b.account_id,
    b.account_no,
    b.owner_name,
    b.account_type,
    b.emp_id,
    b.balance,
    b.status,
    e.salary,
    e.job_title
FROM bank_accounts b
LEFT JOIN employees e ON b.emp_id = e.emp_id
ORDER BY b.account_id;`,

    fetchTransfers: `SELECT
    pt.transfer_id AS ID,
    src.account_no AS From_Account,
    dst.account_no AS To_Account,
    dst.owner_name AS Recipient,
    pt.amount AS Amount_EGP,
    pt.transfer_type AS Type,
    pt.status AS Status,
    pt.note AS Note,
    pt.created_at AS Date_Time
FROM payroll_transfers pt
INNER JOIN bank_accounts src ON pt.from_account_id = src.account_id
INNER JOIN bank_accounts dst ON pt.to_account_id   = dst.account_id
ORDER BY pt.transfer_id DESC;`,

    nextTransferId: `SELECT COALESCE(MAX(transfer_id), 0) + 1 AS next_id FROM payroll_transfers;`,

    debitAccount: `UPDATE bank_accounts SET balance = balance - ? WHERE account_id = ?;`,

    creditAccount: `UPDATE bank_accounts SET balance = balance + ? WHERE account_id = ?;`,

    insertTransfer: `INSERT INTO payroll_transfers
  (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (?, ?, ?, ?, ?, ?, ?);`,

    transferSqlPreview: `-- Atomic Payroll Transfer with SAVEPOINT
UPDATE bank_accounts SET balance = balance - :salary WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + :salary WHERE account_id = :emp_acc;
INSERT INTO payroll_transfers (transfer_id, from_account_id, to_account_id, amount, transfer_type, status, note)
VALUES (:id, 1, :emp_acc, :salary, 'SALARY', 'COMMITTED', :note);

SAVEPOINT sp_after_salary;

-- Optional bonus step (can be undone without losing the salary):
UPDATE bank_accounts SET balance = balance - :bonus WHERE account_id = 1;
UPDATE bank_accounts SET balance = balance + :bonus WHERE account_id = :emp_acc;
-- ROLLBACK TO SAVEPOINT sp_after_salary;

COMMIT;`,
    transferOracleNote:
      'Oracle starts transactions implicitly on the first UPDATE/INSERT and ends them on COMMIT or ROLLBACK.',
  };

  window.HR_QUERIES = {
    DASHBOARD_STATS_QUERY,
    EMPLOYEES_DIRECTORY_QUERY,
    DEPARTMENT_OPTIONS_QUERY,
    BUSINESS_REPORTS,
    TRANSFER_QUERIES,
  };
})();
