# Smart HR & Payroll

A clean, offline-ready **HR & Payroll Transfer System** built with **React + TypeScript + SQLite WASM (`sql.js`)**, paired with authentic **Oracle SQL** scripts verified on Oracle FreeSQL.

---

## 1-Command Offline Launch

```bash
cd web-app
npm install
npm run dev
```

Open the local URL printed by Vite (`http://localhost:5173`).  
The `sql-wasm.wasm` runtime is bundled locally in `web-app/public/sql-wasm.wasm`, so the app runs **100% offline** with zero external network dependencies.

---

## Features (3 Clean Tabs)

1. **Employees:** 4 live KPI cards (Active Employees, Company Treasury, Monthly Payroll, Completed Transfers) and a searchable, department-filterable Employee & Account Directory.
2. **Reports:** 5 core business reports (`Department Payroll Summary`, `Manager Hierarchy`, `Above-Average Salaries`, `Full Staff History` with `UNION`/`INTERSECT`, and `Unassigned Staff & Empty Departments` via `LEFT OUTER JOIN`).
3. **Payroll Transfer:** Atomic salary & bonus payouts supporting both **Quick Transfer** (`Transfer & Commit` with overdraft/frozen-account rollback) and **Step-by-Step Mode** (`SAVEPOINT`, `ROLLBACK TO SAVEPOINT`, full `ROLLBACK`, and `COMMIT`), plus live **Transfer History**.

Every view includes a collapsed **`Show SQL`** toggle to inspect the underlying query on demand.

---

## Project Structure

```text
smart-hr-payroll-db2/
├── oracle_sql/
│   ├── 01_schema.sql               # 5-table 3NF Oracle DDL (PK, FK, Self-FK, CHECK)
│   ├── 02_seed_data.sql            # Sample departments, employees, accounts & transfers
│   ├── 03_lec1_to_4_queries.sql    # Directory & 5 report queries in Oracle SQL
│   ├── 04_lec7_to_11_tx.sql        # COMMIT, SAVEPOINT, ROLLBACK scripts
│   └── full_oracle_demo.sql        # Single combined script for Oracle FreeSQL / Live SQL
├── web-app/
│   ├── public/sql-wasm.wasm        # Local WASM runtime for offline browser SQL
│   ├── src/
│   │   ├── db/                     # sql.js engine wrapper, schemaSql, types
│   │   ├── queries/queries.ts      # Single source of truth for all SQL queries
│   │   ├── components/             # DataTable, StatCard, StatusBadge, SqlToggle
│   │   ├── views/                  # EmployeesView, ReportsView, PayrollTransferView
│   │   ├── utils/formatters.ts     # Formatting helpers
│   │   └── App.tsx
│   └── package.json
├── docs/
│   ├── screenshots/                # Verified UI & Oracle FreeSQL screenshots
│   └── STUDY_GUIDE_FOR_2_STUDENTS.md
└── README.md
```

---

## Screenshots

| Employees | Reports |
| :---: | :---: |
| ![Employees](./docs/screenshots/01_employees.png) | ![Reports](./docs/screenshots/02_reports.png) |

| Payroll Transfer | Oracle FreeSQL Verification |
| :---: | :---: |
| ![Payroll Transfer](./docs/screenshots/03_payroll_transfer.png) | ![Oracle FreeSQL](./docs/screenshots/oracle_freesql_verified.png) |
