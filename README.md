# Smart HR & Payroll Transfer System (Database II — Oracle SQL & Concurrency)

An **offline-first, interactive Computer Engineering Database II project** combining authentic **Oracle 19c/21c SQL scripts** (`oracle_sql/`) with an **in-browser SQLite WASM (`sql.js`) web application** (`web-app/`). Designed so two undergraduate students can defend every SQL query, ACID transaction, locking anomaly, Oracle architecture concept, and Big Data pipeline clearly on stage—without needing internet access or a heavy local Oracle server.

---

## 1-Command Quick Start (100% Offline Ready)

```bash
cd web-app
npm install
npm run dev
```

Open the local URL printed by Vite (e.g. `http://localhost:5173`).  
`npm install` automatically copies `sql-wasm.wasm` into `web-app/public/sql-wasm.wasm` via `postinstall`, and zero external CDNs are referenced.

### Running the Authentic Oracle SQL Scripts
Copy and paste [`oracle_sql/full_oracle_demo.sql`](./oracle_sql/full_oracle_demo.sql) directly into **Oracle Live SQL**, **SQL Developer**, or **SQL\*Plus** to create the 3NF schema, seed the Egyptian-tech dataset, execute Lectures 1–4 queries, and run the Lecture 7 `SAVEPOINT` / `COMMIT` demo.

---

## Project Structure

```text
smart-hr-payroll-db2/
├── oracle_sql/
│   ├── 01_schema.sql               # Authentic Oracle DDL (PK, FK, Self-FK, UNIQUE, CHECK)
│   ├── 02_seed_data.sql            # 5 Depts, 10 Employees, 11 Bank Accounts, Transfers, Former Staff
│   ├── 03_lec1_to_4_queries.sql    # Lec 1-4: Functions, GROUP BY/HAVING, Joins, Subqueries, Set Ops
│   ├── 04_lec7_to_11_tx.sql        # Lec 7-11: COMMIT/SAVEPOINT/ROLLBACK + Dual-Session Concurrency
│   └── full_oracle_demo.sql        # Single self-contained script ready for Oracle Live SQL
├── web-app/
│   ├── public/sql-wasm.wasm        # Local WASM binary for offline browser SQL execution
│   ├── src/
│   │   ├── db/                     # sql.js engine wrapper, schemaSql, strict types, resetDB()
│   │   ├── queries/                # Single source of truth for SQL queries & concurrency scenarios
│   │   ├── components/             # Reusable DataTable, SqlPreviewPanel, StatCard, StatusBadge
│   │   ├── views/                  # 5 clean feature tabs (1 file per tab)
│   │   ├── utils/                  # Pure formatting helpers
│   │   └── App.tsx                 # App shell, tab navigation & Reset Demo DB control
│   └── package.json
├── docs/
│   ├── screenshots/                # Live browser verification screenshots
│   ├── ARCHITECTURE_AND_BIGDATA.md # Report covering Lec 5 (SGA/PGA), Lec 6 (Storage), Lec 12 (Big Data)
│   └── STUDY_GUIDE_FOR_2_STUDENTS.md # Bilingual (Egyptian Arabic + English) split & 21 Q&As
└── README.md
```

---

## Course Coverage (Lectures 1–12)

| Tab | Course Lectures | What It Demonstrates Live |
| :--- | :--- | :--- |
| **1. HR & Accounts Overview** | Schema & 3NF | Live KPI cards, 3-table directory join, search/department filtering (shows `NULL` dept & `FROZEN` account #110). |
| **2. SQL Explorer** | **Lectures 1–4** | Interactive execution of `NVL`/`COALESCE`, `GROUP BY`/`HAVING`, `INNER`/`OUTER`/`SELF JOIN`, correlated subqueries, `UNION`/`INTERSECT`/`MINUS`, plus a **Custom SQL Sandbox**. |
| **3. Payroll & ACID Console** | **Lecture 7** | Real `BEGIN`, `SAVEPOINT sp_after_salary`, `ROLLBACK TO SAVEPOINT`, `COMMIT`, full `ROLLBACK`, `CHECK (balance >= 0)` overdraft protection, and frozen-account rejection. |
| **4. Concurrency & Locks** | **Lectures 8–11** | Side-by-side Session T1/T2 simulator for **Lost Update** vs `SELECT ... FOR UPDATE`, **Deadlock (`ORA-00060`)** with live **SVG Wait-For Graph**, **MVCC Undo** (No Dirty Reads), and **`SERIALIZABLE`**. |
| **5. Oracle Arch & Big Data** | **Lectures 5, 6 & 12** | SGA/PGA & `LGWR`/`DBWn` `COMMIT` trace, Logical-to-Physical storage (`Tablespace -> Block -> .dbf`), and Big Data **4Vs + Hadoop MapReduce** payroll aggregation. |

---

## Live Screenshots

| Overview & Directory | SQL Explorer (Lec 1–4) |
| :---: | :---: |
| ![Overview](./docs/screenshots/01_overview.png) | ![SQL Explorer](./docs/screenshots/02_sql_explorer.png) |

| Payroll & ACID Console (Lec 7) | Concurrency & Deadlock SVG (Lec 8–11) |
| :---: | :---: |
| ![Payroll ACID](./docs/screenshots/03_payroll_tx.png) | ![Concurrency](./docs/screenshots/04_concurrency.png) |

![Oracle Architecture & Big Data](./docs/screenshots/05_architecture.png)

---

## Documentation
- [Oracle Architecture, Storage & Big Data Report](./docs/ARCHITECTURE_AND_BIGDATA.md)
- [Bilingual Study Guide & Oral Defense Q&A (2 Students)](./docs/STUDY_GUIDE_FOR_2_STUDENTS.md)
