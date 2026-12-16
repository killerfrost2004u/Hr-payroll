# Bilingual Defense & Study Guide (2 Students) — Database II
**Project:** Smart HR & Payroll Transfer System  
**Format:** Egyptian Arabic explanations + exact English technical terms for oral defense.

---

## 1. Fair Task Split Between Student 1 & Student 2

### Student 1 — Relational Design, Lectures 1–4 SQL & Oracle Architecture (Lec 5–6)
- **Files Owned:**
  - `oracle_sql/01_schema.sql`, `oracle_sql/02_seed_data.sql`, `oracle_sql/03_lec1_to_4_queries.sql`
  - `web-app/src/db/schemaSql.ts`, `web-app/src/db/database.ts`
  - `web-app/src/queries/hrQueries.ts`
  - `web-app/src/views/OverviewView.tsx` (Tab 1) & `web-app/src/views/SqlExplorerView.tsx` (Tab 2)
- **Topics You Defend:**
  - 3NF Schema, Primary Keys, Foreign Keys, Self-FK (`manager_id`), `CHECK` constraints (`balance >= 0`, `salary > 0`).
  - Lec 1–2: Filtering, `NVL`/`COALESCE`, `CASE WHEN`, `GROUP BY`, `HAVING`.
  - Lec 3: `INNER JOIN`, `LEFT`/`RIGHT`/`FULL OUTER JOIN` (Emp #110 with `NULL` dept + Dept 50 Legal with 0 staff), `SELF JOIN`.
  - Lec 4: Single-row/Correlated subqueries & Set Operators (`UNION`, `INTERSECT`, `MINUS`/`EXCEPT`).
  - Lec 5–6: SGA (Buffer Cache, Shared Pool, Redo Buffer), PGA, `LGWR`/`DBWn`/`CKPT`, Tablespaces -> Segments -> Extents -> Blocks.

### Student 2 — ACID Transactions (Lec 7), Concurrency & Locks (Lec 8–11) & Big Data (Lec 12)
- **Files Owned:**
  - `oracle_sql/04_lec7_to_11_tx.sql`, `oracle_sql/full_oracle_demo.sql`
  - `web-app/src/queries/txQueries.ts`
  - `web-app/src/components/` (`DataTable.tsx`, `SqlPreviewPanel.tsx`, `StatCard.tsx`, `StatusBadge.tsx`)
  - `web-app/src/views/PayrollTransferView.tsx` (Tab 3), `web-app/src/views/ConcurrencyView.tsx` (Tab 4), `web-app/src/views/ArchitectureView.tsx` (Tab 5)
- **Topics You Defend:**
  - Lec 7: ACID properties, `BEGIN`, `SAVEPOINT`, `ROLLBACK TO SAVEPOINT`, `COMMIT`, `ROLLBACK` on `CHECK` failure and Frozen account rule.
  - Lec 8–9: Lost Update anomaly, 2PL, Shared (S) vs Exclusive (X) locks, `SELECT ... FOR UPDATE`, Deadlock (`ORA-00060`) & Wait-For Graph + prevention via ascending lock ordering.
  - Lec 10–11: Why Oracle has NO Dirty Reads (MVCC + Undo Segments + SCN), `READ COMMITTED` vs `SERIALIZABLE`.
  - Lec 12: Big Data 4Vs & Hadoop HDFS + MapReduce payroll aggregation.

---

## 2. 5-Minute Live Demo Script (What to Click & What to Say)

1. **Minute 0:00–1:00 (Student 1 — Tab 1 Overview):**
   - Point to the **"SQLite WASM • Offline Ready"** badge and 4 live KPI cards.
   - Filter by **Unassigned (NULL dept_id)** to show **Tarek Mostafa (#110)** (has `NULL` dept and `FROZEN` bank account), then switch back to All.
   - Open `SqlPreviewPanel` toggle (`Oracle SQL` vs `Live SQLite`) and explain `NVL` vs `COALESCE`.
2. **Minute 1:00–2:15 (Student 1 — Tab 2 SQL Explorer):**
   - Click **Lec 3: Joins** -> run `OUTER JOIN (Empty Dept)` (shows Dept 50 Legal = 0 staff) and `SELF JOIN` (shows CEO with `Top Management` and engineers reporting to Sara Mansour).
   - Click **Lec 4: Subqueries & Sets** -> run `INTERSECT` (shows rehired staff `103` & `108`) and `MINUS / EXCEPT` (shows the 8 non-former staff).
3. **Minute 2:15–3:30 (Student 2 — Tab 3 Payroll & ACID):**
   - Click **`Demo: Insufficient Funds (CHECK -> ROLLBACK)`** -> show Treasury stayed `250,000 EGP` (Atomicity).
   - Click **`Demo: Frozen Account #110 (ROLLBACK)`** -> explain Step 1 debited Treasury, Step 2 rejected `FROZEN`, and `ROLLBACK` reverted Step 1!
   - Click **`Demo: SAVEPOINT Partial Rollback -> COMMIT`** -> show Nour El-Din got `15,000 EGP` salary while the mistaken `50,000 EGP` bonus was undone cleanly.
4. **Minute 3:30–4:30 (Student 2 — Tab 4 Concurrency):**
   - Select **Lost Update**: step through `Without Locking` (balance ends at wrong `238,000`), toggle **`With SELECT ... FOR UPDATE`** and step through (balance ends at correct `223,000`).
   - Select **Deadlock (`ORA-00060`)**: step to Step 4–5 to show the red **Wait-For Graph cycle (`T1 -> T2 -> T1`)** and explain ascending lock order prevention.
5. **Minute 4:30–5:00 (Both — Tab 5 Oracle Arch & Big Data):**
   - Briefly trace `COMMIT` -> `LGWR` -> Redo Log on Disk (Lec 5), Tablespace/Undo (Lec 6), and MapReduce `(dept, salary)` (Lec 12).

---

## 3. Strict Professor Q&A Cheat Sheet (20+ Expected Questions)

### Schema & SQL (Lectures 1–4)
1. **Q: ليه عملتوا جدول `former_employees` وفيه موظفين موجودين في `employees`؟**  
   **A:** علشان نطبق Set Operators بشكل حقيقي ومفيد في **Lecture 4**: الموظفين `103` (عمر) و`108` (يوسف) اتعينوا تاني (Rehired)، فـ `INTERSECT` يطلعهم هم الاتنين، و`UNION` يشيل التكرار (12 صف)، و`UNION ALL` يسيب التكرار (14 صف)، و`MINUS`/`EXCEPT` يطلع الـ 8 اللي عمرهم ما سابوا الشركة.
2. **Q: إيه الفرق بين `WHERE` و `HAVING`؟**  
   **A:** الـ `WHERE` بتفلتر الصفوف الفردية **قبل** الـ `GROUP BY` (ومينفعش تستخدم معاها `SUM` أو `AVG`)، أما `HAVING` بتفلتر المجموعات **بعد** الـ `GROUP BY` زي `HAVING SUM(e.salary) >= 30000`.
3. **Q: ليه استخدمتوا `COUNT(e.emp_id)` مش `COUNT(*)` في الـ OUTER JOIN لقسم Legal؟**  
   **A:** لأن `COUNT(*)` بتعد الصف حتى لو الموظف `NULL` فهتطلع `1` بالغلط لقسم Legal الفاضي، لكن `COUNT(e.emp_id)` بتتجاهل الـ `NULL` فبتطلع `0` صح!
4. **Q: إيه الفرق بين Normal Subquery و Correlated Subquery؟**  
   **A:** الـ Normal Subquery بتتنفذ **مرة واحدة** قبل الـ Outer Query (زي `salary > (SELECT AVG(salary) FROM employees)`). أما الـ Correlated Subquery بتعتمد على عمود من الـ Outer Query (`WHERE e2.dept_id = e.dept_id`) فبتتنفذ **لكل صف** في الجدول الخارجي.
5. **Q: إيه هي الـ Self-Referencing Foreign Key؟**  
   **A:** عمود `manager_id` في جدول `employees` بيشاور على `emp_id` في نفس الجدول علشان يمثل شجرة المديرين (Hierarchy)، والـ CEO قيمته `NULL`.
6. **Q: هل جدول `employees` في الـ 3NF؟**  
   **A:** أيوه: 1NF (قيم ذرية بدون تكرار أعمدة)، 2NF (Primary Key عمود واحد `emp_id` فمفيش Partial Dependency)، و3NF (اسم القسم وموقعه في جدول `departments` مش جوه `employees` فمفيش Transitive Dependency).
7. **Q: إيه الفرق بين `NVL` في Oracle و `COALESCE` في SQLite؟**  
   **A:** `NVL(a, b)` خاصة بـ Oracle وبتاخد 2 arguments بس؛ `COALESCE(a, b, ...)` قياسية (ANSI SQL) بتاخد أي عدد وترجع أول قيمة مش `NULL` وبتشتغل في Oracle وSQLite.

### Oracle Architecture & Storage (Lectures 5–6)
8. **Q: لما الـ HR يدوس `COMMIT`، إيه اللي بيحصل جوه Oracle؟ هل `DBWn` بيكتب الداتا فوراً؟**  
   **A:** لأ! الـ `DBWn` بيكتب الـ Dirty Buffers في الـ Datafiles بشكل Lazy (وقت Checkpoint أو امتلاء الـ Cache). اللي بيكتب **فوراً** لحظة الـ `COMMIT` هو **`LGWR`** (Log Writer) اللي بينقل الـ Redo Log Buffer لـ Online Redo Log Files (Write-Ahead Logging) — وبكده الـ Durability مضمونة.
9. **Q: إيه الفرق بين `SGA` و `PGA`؟**  
   **A:** الـ **SGA (System Global Area)** ذاكرة مشتركة بين كل الـ Sessions (فيها Database Buffer Cache, Shared Pool, Redo Log Buffer). أما الـ **PGA (Program Global Area)** فذاكرة خاصة بكل Server Process لوحده (لـ Sort و Hash Join و Session Variables).
10. **Q: إيه وظيفة `SMON` و `PMON`؟**  
    **A:** **`PMON`** بينظف الـ User Process لو فصل فجأة ويفك الـ Locks بتاعته ويعمل Rollback؛ أما **`SMON`** بيعمل Instance/Crash Recovery لو السيرفر كله وقع باستخدام الـ Redo Logs والـ Undo.
11. **Q: رتب الـ Logical Storage Hierarchy في Oracle من الكبير للصغير.**  
    **A:** **Database &rarr; Tablespace &rarr; Segment &rarr; Extent &rarr; Data Block**. والـ Tablespace فيزيائياً متخزن في **Datafiles (`*.dbf`)**.

### Transactions & ACID (Lecture 7)
12. **Q: اشرحوا ACID على تحويل المرتب في مشروعكم.**  
    **A:** **Atomicity:** خصم من الخزنة + إضافة للموظف + تسجيل في `payroll_transfers` كلهم يتنفذوا يا كلهم يتلغوا (`ROLLBACK`). **Consistency:** الـ `CHECK (balance >= 0)` والـ FK يضمنوا إن الخزنة متبقاش بالسالب. **Isolation:** المعاملات المتزامنة متأثرش على بعض (بـ Locks و MVCC). **Durability:** بعد `COMMIT` التغيير محفوظ في Redo Log.
13. **Q: إيه الفرق بين `ROLLBACK` و `ROLLBACK TO SAVEPOINT sp_after_salary`؟**  
    **A:** `ROLLBACK` الكاملة بتلغي المعاملة كلها وترجعها لآخر `COMMIT` وبتنهي الـ Transaction. أما `ROLLBACK TO SAVEPOINT` بترجع جزء معين بس (زي إلغاء البونص الغلط مع الإبقاء على المرتب) وتسيب المعاملة مفتوحة لحد ما نعمل `COMMIT`.
14. **Q: ليه كود الـ Oracle مفيهوش `BEGIN TRANSACTION` زي SQLite؟**  
    **A:** في Oracle المعاملة بتبدأ **ضمنياً (Implicitly)** مع أول جملة DML (`INSERT`/`UPDATE`/`DELETE`) وبتنتهي عند `COMMIT` أو `ROLLBACK`.

### Concurrency, Locking, Deadlocks & Isolation (Lectures 8–11)
15. **Q: إيه هي مشكلة الـ Lost Update وإزاي حليتوها؟**  
    **A:** لو اتنين HR قرأوا رصيد الخزنة `250,000` في نفس الوقت، الأول خصم `15,000` والتاني خصم `12,000` من الـ `250,000` القديمة، التاني هيمسح تعديل الأول! الحل في Oracle هو `SELECT ... FOR UPDATE` اللي بياخد **Row-Level Exclusive (X) Lock** فالتاني يستنى لحد ما الأول يعمل `COMMIT`.
16. **Q: إيه الفرق بين Shared Lock (S) و Exclusive Lock (X)؟**  
    **A:** الـ **S-Lock** للقراءة وبيسمح لأكتر من Transaction تقرأ سوا (Compatible with S)، أما الـ **X-Lock** للكتابة/التعديل وبيتعارض مع أي S أو X تاني.
17. **Q: إمتى يحصل Deadlock وOracle بيتصرف إزاي؟**  
    **A:** بيحصل لما `T1` تحجز Resource A وتستنى B، و`T2` تحجز B وتستنى A — فيحصل Cycle في الـ **Wait-For Graph**. Oracle بيكتشفه أوتوماتيكياً ويرفع خطأ **`ORA-00060`** ويلغي جملة من أحد الطرفين علشان التاني يكمل. ونمنعه بترتيب الأقفال تصاعدياً (`account_id = 1` دايماً قبل `4`).
18. **Q: هل ممكن يحصل Dirty Read في Oracle؟**  
    **A:** **مستحيل في Oracle!** لأن Oracle بيستخدم **MVCC (Multi-Version Concurrency Control)** و**Undo Segments**؛ لو `T1` عدّل صف ولسه معملش `COMMIT` وجت `T2` تقرأه، Oracle بيبني لها صورة متوافقة من الـ Undo فيها القيمة القديمة الموثقة بدون ما `T2` تقف ولا تقرأ داتا Dirty.
19. **Q: إيه الفرق بين `READ COMMITTED` و `SERIALIZABLE` في Oracle؟**  
    **A:** في `READ COMMITTED` (الافتراضي) كل `SELECT` بياخد SCN لحظي وقت الجملة، فممكن نفس الاستعلام يرجع رقم مختلف لو غيرك عمل `COMMIT` في النص (Non-Repeatable Read). في `SERIALIZABLE` المعاملة كلها بتثبت على SCN بداية الـ Transaction من الـ Undo.

### Big Data & Offline Implementation (Lecture 12 + Engineering)
20. **Q: ليه استخدمتوا SQLite WASM في المتصفح مع إن الكورس Oracle؟**  
    **A:** علشان المشروع يشتغل **100% Offline** في قاعة المناقشة بدون الاعتماد على إنترنت أو Oracle Live SQL أو تثبيت Oracle XE تقيل على اللابتوب، مع الحفاظ على نفس الـ 3NF Schema والقيود، وعرضنا جنب كل استعلام الـ **Oracle SQL Equivalent** والفروقات (`NVL`, `MINUS`, `FOR UPDATE`) وكمان جهزنا ملف `full_oracle_demo.sql` جاهز للتشغيل المباشر على Oracle Live SQL.
21. **Q: إزاي MapReduce بيحسب إجمالي المرتبات لكل قسم في Big Data؟**  
    **A:** الـ **Mapper** بيطلع أزواج `(dept_name, amount)` من كل Block في HDFS، مرحلة الـ **Shuffle & Sort** بتجمع قيم كل قسم مع بعض `(dept_name, [a1, a2, ...])`، والـ **Reducer** بيجمع القائمة ويطلع النتيجة النهائية لكل قسم.
