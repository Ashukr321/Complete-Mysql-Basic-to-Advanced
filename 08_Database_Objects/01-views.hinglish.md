# MySQL mein Views ko samjho

View ek saved SELECT query hai jo virtual table ki tarah behave karti hai. Views banana, badalna, drop karna, updatable views, WITH CHECK OPTION aur uses seekho.

## View kya hai aur kyun use karein?

Ek dukaan ki window socho. Dukaan mein bada storeroom hai (asli tables), lekin customers ko sirf wahi dikhta hai jo window mein sajaya gaya hai. **View** wahi window hai: ek naam wali stored `SELECT` query. Jab tum view ko query karte ho, MySQL saved query ko base tables par chalata hai aur result dikhata hai.

- View **query store karta hai, data nahi** (ye virtual table hai).
- View ka data hamesha current hota hai, kyunki har baar base tables se padha jaata hai.
- View se bilkul table ki tarah `SELECT` kar sakte ho, aur dusri tables ke saath join bhi.

### Sample data

`employees`

| emp_id | name  | dept_id | salary |
|--------|-------|---------|--------|
| 1      | Asha  | 1       | 90000  |
| 2      | Ravi  | 1       | 60000  |
| 3      | Neha  | 2       | 75000  |
| 4      | Karan | 2       | 50000  |
| 5      | Priya | 3       | 65000  |
| 6      | Arjun | 3       | 65000  |

`departments`: 1 Engineering, 2 Sales, 3 HR, 4 Marketing.

## CREATE VIEW

```sql
CREATE VIEW emp_details AS
SELECT e.emp_id, e.name, d.dept_name, e.salary
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id;

SELECT * FROM emp_details WHERE dept_name = 'Sales';
```

| emp_id | name  | dept_name | salary |
|--------|-------|-----------|--------|
| 3      | Neha  | Sales     | 75000  |
| 4      | Karan | Sales     | 50000  |

Ab kisi ko join yaad rakhne ki zaroorat nahi; bas `emp_details` query karo.

## CREATE OR REPLACE, ALTER VIEW aur DROP VIEW

```sql
-- view banao, ya agar pehle se hai to replace karo
CREATE OR REPLACE VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary > 60000;

-- existing view ki definition badlo
ALTER VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary >= 65000;

SELECT * FROM high_earners;
```

| emp_id | name  | dept_id | salary |
|--------|-------|---------|--------|
| 1      | Asha  | 1       | 90000  |
| 3      | Neha  | 2       | 75000  |
| 5      | Priya | 3       | 65000  |
| 6      | Arjun | 3       | 65000  |

Kaam ke commands:

```sql
SHOW CREATE VIEW high_earners;                 -- saved query dekho
SHOW FULL TABLES WHERE Table_type = 'VIEW';    -- current database ke views list karo
DROP VIEW IF EXISTS high_earners;              -- view delete karo (base data safe rehta hai)
```

| Tables_in_company_db | Table_type |
|----------------------|------------|
| emp_details          | VIEW       |
| high_earners         | VIEW       |

> **Note:** `DROP VIEW` sirf view ki definition hatata hai. `employees` ki rows par koi asar nahi.

## Updatable views

Kuch views par `INSERT`, `UPDATE` aur `DELETE` chala sakte ho; MySQL change ko base table tak pahuncha deta hai.

```sql
UPDATE high_earners SET salary = 70000 WHERE emp_id = 5;

SELECT emp_id, name, salary FROM employees WHERE emp_id = 5;
```

| emp_id | name  | salary |
|--------|-------|--------|
| 5      | Priya | 70000  |

View **updatable nahi** hota agar uski query mein inmein se kuch ho:

| View ko read-only banata hai |
|---|
| Aggregate functions (`SUM`, `COUNT`, `AVG`...) ya window functions |
| `DISTINCT` |
| `GROUP BY` ya `HAVING` |
| `UNION` / `UNION ALL` |
| SELECT list mein subquery |
| Kuch joins (multi-table views limited updates allow karte hain, usually ek baar mein ek hi base table) |
| `ALGORITHM = TEMPTABLE` |
| Sirf literal values, koi base table column nahi |

```sql
CREATE VIEW dept_summary AS
SELECT dept_id, COUNT(*) AS emp_count, AVG(salary) AS avg_sal
FROM employees GROUP BY dept_id;

UPDATE dept_summary SET emp_count = 10 WHERE dept_id = 1;
```

```
ERROR 1288 (HY000): The target table dept_summary of the UPDATE is not updatable
```

> **Tip:** View ke through `INSERT` ke liye, base table ka har woh column jo NOT NULL hai aur jiska default nahi hai, view mein hona chahiye.

## WITH CHECK OPTION

Bina check ke, tum `high_earners` ke through kisi row ko aisa update kar sakte ho ki wo view ki `WHERE` se match na kare (jaise salary 30000 kar do), aur row view se "gayab" ho jaayegi. `WITH CHECK OPTION` aise changes ko rok deta hai.

```sql
CREATE OR REPLACE VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary >= 65000
WITH CHECK OPTION;

UPDATE high_earners SET salary = 30000 WHERE emp_id = 3;
```

```
ERROR 1369 (HY000): CHECK OPTION failed 'company_db.high_earners'
```

| Option | Matlab |
|---|---|
| `WITH CASCADED CHECK OPTION` (default) | is view ki condition aur saare underlying views ki conditions check karta hai |
| `WITH LOCAL CHECK OPTION` | is view ki condition check karta hai, underlying views ki sirf tab jab unka apna check option ho |

## Views ke uses

| Use | Example |
|---|---|
| Security | interns ko salary column ke bina employees dikhao |
| Simplicity | complex 4-table join ko ek naam ke peeche chhupao |
| Consistency | sab log "active customer" ki ek hi definition use karein |
| Backward compatibility | table rename/split karo lekin purane naam ka view rakho |

Security example:

```sql
CREATE VIEW emp_public AS
SELECT emp_id, name, dept_id FROM employees;

GRANT SELECT ON company_db.emp_public TO 'intern'@'localhost';
```

Intern naam aur departments padh sakta hai lekin salary kabhi nahi dekh sakta. Dekho [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md).

## View vs table

| Point | Table | View |
|---|---|---|
| Data store karta hai | haan | nahi, sirf query |
| Storage leta hai | haan | lagbhag nahi |
| Hamesha up to date | ye khud data hai | haan, har baar base tables padhta hai |
| Indexes ho sakte hain | haan | nahi (base table ke indexes use karta hai) |
| INSERT/UPDATE/DELETE | hamesha | sirf agar updatable ho |
| Speed | direct | underlying query chalane jitni |

## Materialized views: MySQL mein native nahi

**Materialized view** result ko physically store karta hai aur samay-samay par refresh hota hai (PostgreSQL aur Oracle mein hai). MySQL materialized views **support nahi** karta. Common workaround ek summary table hai jise tum khud refresh karte ho:

```sql
CREATE TABLE dept_salary_summary AS
SELECT dept_id, COUNT(*) AS emp_count, AVG(salary) AS avg_sal
FROM employees
GROUP BY dept_id;

-- refresh (manually, scheduled EVENT se, ya bade changes ke baad chalao)
TRUNCATE TABLE dept_salary_summary;
INSERT INTO dept_salary_summary
SELECT dept_id, COUNT(*), AVG(salary) FROM employees GROUP BY dept_id;

SELECT * FROM dept_salary_summary;
```

| dept_id | emp_count | avg_sal    |
|---------|-----------|------------|
| 1       | 2         | 75000.0000 |
| 2       | 2         | 62500.0000 |
| 3       | 2         | 67500.0000 |

(dept 3 mein 67500 isliye kyunki Priya ki salary pehle 70000 update hui thi.) Refresh ko MySQL EVENT se automate kar sakte ho ya triggers se sync rakh sakte ho; dekho [Triggers](04-triggers.md).

## Common mistakes

- Sochna ki view data ki copy store karta hai; wo sirf query store karta hai.
- View ko uski query se fast expect karna; plain view cache nahi hota.
- `GROUP BY`, `DISTINCT` ya aggregates wale view ko update karne ki koshish.
- `WITH CHECK OPTION` bhool jaana, jisse updates rows ko view se bahar dhakel dete hain.
- View mein `SELECT *` use karna: columns creation time par fix ho jaate hain, isliye base table ke naye columns apne aap nahi aate.
- Views ke upar views ke upar views banana, jisse debugging aur performance mushkil ho jaati hai.

## Interview questions

**Q1. View kya hai?**
Stored SELECT query se define hui virtual table. Iska apna koi data nahi hota.

**Q2. Kya view ke through data update kar sakte hain?**
Haan, agar view updatable hai (simple, ek base table, bina aggregates, DISTINCT, GROUP BY, UNION aadi).

**Q3. WITH CHECK OPTION kya karta hai?**
Agar resulting row view ki WHERE condition satisfy na kare to view ke through INSERT/UPDATE reject kar deta hai.

**Q4. Kya MySQL materialized views support karta hai?**
Nahi. Event, procedure ya triggers se refresh hone wali summary table use karo.

**Q5. Views kyun use karein?**
Security (columns/rows chhupana), simplicity (joins chhupana), consistency aur backward compatibility.

## Quick recap

- View ek naam wali stored SELECT hai, bina apne data ki virtual table.
- `CREATE VIEW`, `CREATE OR REPLACE VIEW`, `ALTER VIEW`, `DROP VIEW`.
- Simple views updatable hote hain; aggregates, DISTINCT, GROUP BY, UNION unhe read-only banate hain.
- `WITH CHECK OPTION` changes ko view ki condition ke andar rakhta hai.
- Main uses: security, simplicity, consistency.
- MySQL mein materialized views nahi; refresh hone wali summary table use karo.
