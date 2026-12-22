# دليل المذاكرة والمناقشة لطالبين — Smart HR & Payroll (Database II)

الدليل ده مكتوب بـ **العربي المصري البسيط + المصطلحات الإنجليزية الأساسية** عشان إنت وزميلك تذاكروه بسرعة وتجاوبوا على أسئلة الدكتور بثقة في المناقشة.

---

## 1. تقسيمة الشغل بين الطالبين (Work Split)

### الطالب الأول (Student 1): قاعدة البيانات + تاب `Employees` + تاب `Reports`
- **الملفات المسئول عنها:**
  - تصميم الجداول والبيانات: `oracle_sql/full_oracle_demo.sql` (جزء الجداول والبيانات والتقارير), `web-app/src/db/schemaSql.ts`
  - استعلامات التقارير: `web-app/src/queries/queries.ts` (جزء الداشبورد والتقارير الـ 5)
  - الواجهات: `EmployeesView.tsx` و `ReportsView.tsx`
- **بيشرح إيه في المناقشة؟**
  - الجداول الـ 5 وعلاقات الـ **Primary Key (PK)** والـ **Foreign Key (FK)** والـ **Self-FK** (`manager_id`).
  - الـ Constraints زي `CHECK (balance >= 0)` و `CHECK (salary > 0)`.
  - تاب **Employees** (البحث والفلترة بالقسم) وتاب **Reports** (الـ 5 تقارير: `GROUP BY/HAVING`, `SELF JOIN`, `Subquery`, `UNION/INTERSECT`, `LEFT OUTER JOIN`).

### الطالب الثاني (Student 2): المعاملات المالية (Transactions) + تاب `Payroll Transfer` + الواجهة
- **الملفات المسئول عنها:**
  - محرك قاعدة البيانات: `web-app/src/db/database.ts` (`initDB`, `resetDB`, `executeQuery`, `beginTransaction`, `createSavepoint`, `rollbackToSavepoint`, `commitTransaction`, `rollbackTransaction`)
  - المكونات المشتركة: `DataTable.tsx`, `StatCard.tsx`, `StatusBadge.tsx`, `SqlToggle.tsx`
  - الواجهة والعمليات: `App.tsx` و `PayrollTransferView.tsx` و `oracle_sql/full_oracle_demo.sql` (جزء الـ `SAVEPOINT` والـ `COMMIT`)
- **بيشرح إيه في المناقشة؟**
  - التحويل المالي في **Quick Transfer** (يخصم من الخزنة + يضيف للموظف + يسجل في `payroll_transfers` كوحدة واحدة **Atomic**).
  - التعامل مع الأخطاء (لو الرصيد مش كفاية أو الحساب `FROZEN` بيعمل `ROLLBACK`).
  - وضع **Step-by-Step Mode** لإثبات الـ **`SAVEPOINT`** والـ **`ROLLBACK TO SAVEPOINT`** والـ **`COMMIT`**.

---

## 2. خطة العرض في 3 دقايق قدام الدكتور (Live Demo)

1. **تاب 1 (`Employees`) — الطالب 1 (45 ثانية):**
   - وري الدكتور الـ 4 كروت فوق وجدول الموظفين والحسابات البنكية.
   - جرب البحث بالاسم أو اختار فلتر `Unassigned` عشان يبان الموظف `Tarek Mostafa` (اللي ملوش قسم وحسابه `FROZEN`).
   - لو حابب توريه الكود، اضغط زرار **`Show SQL`** تحت الجدول.
2. **تاب 2 (`Reports`) — الطالب 1 (60 ثانية):**
   - افتح التقارير الـ 5 بالترتيب:
     1. `Department Payroll Summary`: بيحسب المرتبات لكل قسم بشرط `HAVING SUM(salary) >= 30000`.
     2. `Manager Hierarchy`: `SELF JOIN` بين الموظف ومديره.
     3. `Above-Average Salaries`: `Subquery` للموظفين اللي مرتبهم أعلى من المتوسط.
     4. `Full Staff History`: `UNION` للموظفين الحاليين والسابقين + زرار `Rehired Only (INTERSECT)`.
     5. `Unassigned Staff & Empty Departments`: `LEFT OUTER JOIN` بيطلع الموظف اللي بدون قسم والقسم الفاضي (`Legal and Compliance`).
3. **تاب 3 (`Payroll Transfer`) — الطالب 2 (75 ثانية):**
   - في **Quick Transfer**: جرب تحوّل لـ `Tarek Mostafa (FROZEN)` &rarr; يرفض ويعمل `ROLLBACK` والرصيد مايتغيرش. وبعدين حوّل لموظف `ACTIVE` &rarr; الرصيد يتحدث ويزيد سجل في **Transfer History**.
   - فعّل **Step-by-Step Mode**:
     1. اضغط `1. Start & Deduct Salary (Creates Savepoint)` &rarr; الرصيد يتخصم مؤقتاً (Status: `In Progress`).
     2. اضغط `2. Add Optional Bonus` &rarr; البونص يتضاف.
     3. اضغط `Undo Bonus (Rollback to Savepoint)` &rarr; البونص يتلغي بس المرتب يفضل متخصوم.
     4. اضغط `Confirm Transfer (Commit)` &rarr; التحويل يتثبت نهائياً.

---

## 3. أهم أسئلة الدكتور وإجاباتها المختصرة (Basic Database II Q&A)

### أولاً: أسئلة الـ SQL والـ Schema
1. **Q: إيه الفرق بين `WHERE` و `HAVING`؟**  
   **A:** `WHERE` بتفلتر الصفوف **قبل** الـ `GROUP BY`، أما `HAVING` بتفلتر المجموعات **بعد** الـ `GROUP BY` (زي `HAVING SUM(salary) >= 30000`).
2. **Q: إيه الفرق بين `UNION` و `INTERSECT` و `MINUS`؟**  
   **A:** `UNION` بتجمع نتيجتين وتشيل التكرار؛ `INTERSECT` بترجع الصفوف المشتركة في الجدولين بس (الموظفين اللي اتعينوا تاني)؛ `MINUS` في Oracle (واسمها `EXCEPT` في SQLite) بترجع اللي في الأول ومش في التاني.
3. **Q: يعني إيه `SELF JOIN` واستخدمتوه فين؟**  
   **A:** إن الجدول يعمل Join مع نفسه، واستخدمناه في تقرير **Manager Hierarchy** بربط `e.manager_id = m.emp_id` عشان نجيب اسم المدير من نفس جدول `employees`.
4. **Q: ليه عملتوا `LEFT OUTER JOIN` في تقرير الأقسام الفاضية والموظف غير المعين؟**  
   **A:** لأن `INNER JOIN` كان هيخفي الموظف اللي `dept_id` بتاعه `NULL` والقسم اللي مفيهوش موظفين، أما `LEFT OUTER JOIN` بيحافظ عليهم.

### ثانياً: أسئلة الـ Transactions والـ ACID والـ Concurrency
5. **Q: إيه هي خصائص الـ ACID؟**  
   **A:**
   - **Atomicity (الكل أو لا شيء):** التحويل يا يتم كله (خصم + إضافة + تسجيل) يا يتلغي كله بـ `ROLLBACK`.
   - **Consistency:** قاعدة البيانات تفضل سليمة وتحترم القيود زي `CHECK (balance >= 0)`.
   - **Isolation:** المعاملات المتزامنة متلخبطش بيانات بعض.
   - **Durability:** بمجرد الـ `COMMIT` البيانات بتتحفظ بشكل دائم حتى لو الجهاز فصل.
6. **Q: إيه الفرق بين `ROLLBACK` و `ROLLBACK TO SAVEPOINT`؟**  
   **A:** `ROLLBACK` بتلغي كل التعديلات في الـ Transaction وترجعها لبدايتها؛ أما `ROLLBACK TO SAVEPOINT` بتلغي الجزء اللي بعد العلامة بس (زي إلغاء البونص مع الحفاظ على المرتب).
7. **Q: إيه هو الـ Dirty Read؟**  
   **A:** لما Transaction تانية تقرأ بيانات اتعدلت بس لسه متعملهاش `COMMIT`، وبعدين المعاملة الأولى تعمل `ROLLBACK` فتبقى التانية قرأت بيانات غلط مش موجودة.
8. **Q: إيه هو الـ Lost Update؟**  
   **A:** لما اتنين مستخدمين يقرأوا نفس الرصيد في نفس الوقت (مثلاً `250,000`) وكل واحد يخصم منه ويكتب النتيجة، فالتاني يمسح تعديل الأول.

### ثالثاً: أسئلة أساسية في Oracle Architecture & Big Data
9. **Q: إيه هي الـ SGA والـ Tablespaces باختصار؟**  
   **A:** الـ **SGA (System Global Area)** هي ذاكرة مشتركة في Oracle بتخزن البيانات المؤقتة (Buffer Cache) والـ SQL المترجم (Shared Pool) وسجل التعديلات (Redo Log Buffer) عشان الأداء يبقى سريع. والـ **Tablespace** هو وحدة تخزين منطقية بتتخزن فعلياً على الهارد في ملفات اسمها **Datafiles (`.dbf`)**.
10. **Q: إيه هي الـ 4Vs بتاعة الـ Big Data؟**  
    **A:**
    - **Volume:** حجم البيانات الضخم جداً (تيرابايت/بيتابايت).
    - **Velocity:** سرعة تدفق وتوليد البيانات.
    - **Variety:** تنوع أشكال البيانات (جداول، JSON، صور/PDF).
    - **Veracity:** دقة وموثوقية البيانات وجودتها.
11. **Q: ليه التطبيق شغال على SQLite في المتصفح ومش Oracle سيرفر؟**  
    **A:** عشان يشتغل **100% Offline** بسرعة في قاعة المناقشة بدون نت أو تثبيت سيرفر تقيل، وكمان جهزنا ملف `oracle_sql/full_oracle_demo.sql` واختبرناه عملياً على **Oracle FreeSQL** عشان نثبت إن كل الاستعلامات والـ `SAVEPOINT` شغالة على Oracle بالظبط.
