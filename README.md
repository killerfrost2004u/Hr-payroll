# Smart HR & Payroll

A clean, zero-build, offline-ready **HR & Payroll Transfer System** built with **plain HTML, CSS, and Vanilla JavaScript + SQLite WASM (`sql.js`)**, paired with a verified **Oracle SQL** script (`oracle_sql/full_oracle_demo.sql`).

---

## Instant Offline Launch (Zero Install, Zero Server)

Simply **double-click `web-app/index.html`** to open it in any browser (works **100% offline** directly over `file://` with no `npm install`, no build step, and no local server required).

SQLite WASM is embedded inside `web-app/lib/sql-wasm-inline.js`, so everything runs in-browser with zero external network dependencies.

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
│   └── full_oracle_demo.sql        # Complete Oracle SQL script (schema, seed, 5 reports & SAVEPOINT demo)
├── web-app/
│   ├── index.html                  # HTML shell (open directly offline)
│   ├── css/
│   │   └── styles.css              # Minimalist stylesheet (system fonts)
│   ├── lib/
│   │   └── sql-wasm-inline.js      # Self-contained SQLite WASM library
│   └── js/
│       ├── schema.js               # 5-table SQLite DDL & seed data
│       ├── queries.js              # Centralized SQL queries & Oracle notes
│       ├── db.js                   # Database wrapper & transaction control
│       ├── ui.js                   # Reusable table, KPI, badge & SQL toggle helpers
│       └── app.js                  # Tab routing, state & event handlers
├── docs/
│   └── screenshots/                # Verified UI & Oracle FreeSQL screenshots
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
