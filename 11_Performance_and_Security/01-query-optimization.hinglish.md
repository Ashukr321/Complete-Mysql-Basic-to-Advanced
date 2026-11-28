# MySQL mein Query Optimization

Query optimization ka matlab hai slow SQL query ko fast banana: execution plan padhna, sahi index lagana aur query aise likhna ki MySQL kam kaam kare.

## Kya aur kyun

Socho ek library hai jisme 1 lakh books hain. Aap librarian se "Database Systems by Korth" maangte ho aur koi catalogue nahi hai, to woh har shelf check karegi (yeh hai **full table scan**). Agar title ke hisaab se sorted catalogue (**index**) hai, to woh seedha sahi shelf pe jaayegi. Query optimization mostly yahi hai: MySQL ko achha catalogue dena aur sawaal aise poochna ki woh catalogue use kar sake.

Kyun zaroori hai:

- Ek query jo 2 second leti hai aur minute mein 1,000 baar chalti hai, poora server gira sakti hai.
- Fast query matlab kam locks, kam timeouts aur sasta hardware.
- "Slow query ko kaise optimize karoge?" backend interview ka sabse common sawaal hai.

Hum running example table use karenge:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Asha | 10 | 90000 | NULL | 2019-04-01 |
| 2 | Ravi | 20 | 60000 | 1 | 2021-07-15 |
| 3 | Neha | 10 | 75000 | 1 | 2022-01-10 |

Maan lo production mein isme 10 lakh (1 million) rows hain.

## Slow query ko kaise approach karein

Har baar yahi steps follow karo:

1. **Dhundo** — slow query log ya APM tool use karo, guess mat karo.
2. **Measure karo** — query chalao, time aur rows note karo.
3. **Plan padho** — `EXPLAIN` / `EXPLAIN ANALYZE`.
4. **Sabse badi problem pehle fix karo** — aksar missing index ya non-sargable `WHERE`.
5. **Dobara measure karo** — confirm karo ki plan aur time improve hua.
6. **Side effects check karo** — naye index `INSERT`/`UPDATE` ko slow karte hain aur disk lete hain.

## EXPLAIN padhna

`EXPLAIN` batata hai ki MySQL query ko kaise chalane ka plan bana raha hai, bina query chalaye.

```sql
EXPLAIN SELECT name, salary FROM employees WHERE dept_id = 10;
```

| id | select_type | table | type | possible_keys | key | rows | Extra |
|---|---|---|---|---|---|---|---|
| 1 | SIMPLE | employees | ALL | NULL | NULL | 998214 | Using where |

`type = ALL` aur `key = NULL` ka matlab hai lagbhag 10 lakh rows ka full table scan. Index add karo:

```sql
CREATE INDEX idx_emp_dept ON employees(dept_id);
EXPLAIN SELECT name, salary FROM employees WHERE dept_id = 10;
```

| id | select_type | table | type | possible_keys | key | rows | Extra |
|---|---|---|---|---|---|---|---|
| 1 | SIMPLE | employees | ref | idx_emp_dept | idx_emp_dept | 41230 | NULL |

### Kaam ke columns

| Column | Kya batata hai |
|---|---|
| `type` | Access method. Best se worst: `system` > `const` > `eq_ref` > `ref` > `range` > `index` > `ALL` |
| `possible_keys` | Woh indexes jo MySQL use kar sakta hai |
| `key` | Jo index actually choose kiya (`NULL` = koi nahi) |
| `rows` | Kitni rows check karni padengi (estimate) — kam = better |
| `Extra` | Extra kaam, neeche dekho |

| `Extra` value | Matlab |
|---|---|
| `Using index` | Covering index — sirf index se answer mil gaya, bahut achha |
| `Using where` | Rows padhne ke baad filter hui |
| `Using filesort` | Extra sort step, aksar `ORDER BY` jab usable index nahi hai |
| `Using temporary` | Temporary table bani, `GROUP BY` / `DISTINCT` mein common |

### EXPLAIN ANALYZE (MySQL 8.0.18+)

`EXPLAIN ANALYZE` query ko sach mein chalata hai aur estimate ke saath real time aur real row count dikhata hai.

```sql
EXPLAIN ANALYZE SELECT name FROM employees WHERE dept_id = 10;
```

```
-> Index lookup on employees using idx_emp_dept (dept_id=10)
   (cost=4520 rows=41230) (actual time=0.05..18.3 rows=41102 loops=1)
```

> **Tip:** Agar estimated `rows` aur actual `rows` mein bahut farak hai, to statistics purani hain. `ANALYZE TABLE employees;` chalao.

## Indexing strategy

Basics ke liye [Indexes](../08_Database_Objects/02-indexes.md) dekho. Rules of thumb:

- `WHERE`, `JOIN ... ON`, `ORDER BY` aur `GROUP BY` wale columns pe index lagao.
- High-selectivity columns (email, order_id) ko prefer karo, low wale (gender, 2 value wala status) ko nahi.
- **Composite index aur leftmost prefix:** `(dept_id, salary)` pe index `WHERE dept_id = 10` aur `WHERE dept_id = 10 AND salary > 50000` mein help karta hai, lekin akele `WHERE salary > 50000` mein nahi.
- Equality wale columns pehle, range wale last mein rakho.
- **Covering index:** query ke saare columns index mein daal do taaki MySQL table ko touch hi na kare.

```sql
CREATE INDEX idx_dept_salary_name ON employees(dept_id, salary, name);
EXPLAIN SELECT name FROM employees WHERE dept_id = 10 AND salary > 70000;
```

| type | key | rows | Extra |
|---|---|---|---|
| range | idx_dept_salary_name | 8120 | Using where; Using index |

> **Note:** Har index data ki ek copy hai jo har write pe update hoti hai. Har column pe index mat lagao.

## SELECT * se bacho

`SELECT *` har column padhta hai, network pe zyada bytes bhejta hai, covering index tod deta hai aur naye columns add hone pe code tod sakta hai. Sirf jo chahiye wahi maango:

```sql
-- Bad
SELECT * FROM employees WHERE dept_id = 10;
-- Good
SELECT emp_id, name, salary FROM employees WHERE dept_id = 10;
```

## Sargable WHERE clause

Condition **sargable** (Search ARGument ABLE) tab hoti hai jab MySQL uske liye index use kar sake. Indexed column ko function ya calculation mein lapetne se index bekaar ho jaata hai.

| Non-sargable (index ignore) | Sargable rewrite |
|---|---|
| `WHERE YEAR(hire_date) = 2022` | `WHERE hire_date >= '2022-01-01' AND hire_date < '2023-01-01'` |
| `WHERE salary * 12 > 900000` | `WHERE salary > 75000` |
| `WHERE LOWER(email) = 'a@x.com'` | email lower-case mein store karo, ya functional index use karo |
| `WHERE name LIKE '%sha'` | `WHERE name LIKE 'Ash%'` (shuru mein wildcard index use nahi kar sakta) |
| `WHERE phone = 9876543210` (phone VARCHAR hai) | `WHERE phone = '9876543210'` (implicit cast se bacho) |

Agar function sach mein chahiye to MySQL 8 functional index support karta hai:

```sql
CREATE INDEX idx_hire_year ON employees((YEAR(hire_date)));
```

## Joins ko optimize karna

- Dono side ke join columns pe index lagao, khaas kar foreign key (`employees.dept_id`) pe.
- Join columns ka data type aur collation same hona chahiye, warna index skip ho sakta hai.
- Pehle filter karo: badi tables join karne se pehle `WHERE` se rows kam karo.
- Sirf zaroori tables join karo.

```sql
EXPLAIN
SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
WHERE e.salary > 80000;
```

| table | type | key | rows |
|---|---|---|---|
| e | range | idx_salary | 5200 |
| d | eq_ref | PRIMARY | 1 |

`departments` pe `eq_ref` matlab har employee ke liye ek primary-key lookup — ideal. Join types [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) mein seekho.

## EXISTS vs IN

```sql
-- Woh customers jinhone kam se kam ek order diya
SELECT c.customer_id, c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

| | `IN (subquery)` | `EXISTS (subquery)` |
|---|---|---|
| Jaldi rukta hai | Nahi, poori list banata hai | Haan, pehle match pe ruk jaata hai |
| Kab achha | Subquery ka result chhota ho | Outer table chhoti, inner badi aur indexed |
| NULL trap | List mein ek NULL ho to `NOT IN` kuch return nahi karta | `NOT EXISTS` NULL-safe hai |

> **Note:** MySQL 8 aksar dono ko semi-join mein rewrite kar deta hai, isliye rule pe bharosa karne ki jagah `EXPLAIN` check karo. Hamesha `NOT IN` ki jagah `NOT EXISTS` prefer karo. Zyada [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md) mein.

## LIMIT aur keyset pagination

`LIMIT 20 OFFSET 100000` phir bhi 1,00,000 rows padhta hai aur phenk deta hai. Jitna deep page, utna slow.

```sql
-- Offset pagination: deep pages pe slow
SELECT emp_id, name FROM employees ORDER BY emp_id LIMIT 20 OFFSET 100000;

-- Keyset (seek) pagination: pichhle page ka last emp_id yaad rakho
SELECT emp_id, name FROM employees
WHERE emp_id > 100020
ORDER BY emp_id
LIMIT 20;
```

| Method | Page 1 | Page 5000 | Kisi bhi page pe jump |
|---|---|---|---|
| OFFSET | fast | slow | haan |
| Keyset | fast | fast | nahi (sirf next/previous) |

## Slow query log

MySQL ko khud batane do ki kaun si queries slow hain:

```sql
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;                    -- seconds mein
SET GLOBAL log_queries_not_using_indexes = 'ON';
SHOW VARIABLES LIKE 'slow_query_log_file';
```

| Variable_name | Value |
|---|---|
| slow_query_log_file | /var/lib/mysql/host-slow.log |

Log ka summary `mysqldumpslow -s t /var/lib/mysql/host-slow.log` (total time se sorted) ya Percona ke `pt-query-digest` se nikalo.

## N+1 problem

App 100 departments load karta hai, phir har department ke employees ke liye ek alag query chalata hai: 1 + 100 = 101 queries. Har query fast hai, lekin itne round trips performance maar dete hain. ORMs mein yeh bahut common hai.

```sql
-- N+1: loop mein har department ke liye ek baar
SELECT * FROM employees WHERE dept_id = ?;

-- Fix: JOIN (ya IN list) ke saath ek hi query
SELECT d.dept_name, e.name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id;
```

ORMs mein eager loading use karo (Sequelize mein `include`, Hibernate mein `JOIN FETCH`).

## Configuration knobs

| Setting | Kya karta hai | Typical guidance |
|---|---|---|
| `innodb_buffer_pool_size` | InnoDB data aur indexes ka RAM cache | Dedicated DB server pe RAM ka 50–75% |
| `max_connections` | Max client connections | Andha-dhundh badhane ki jagah connection pool use karo |
| `innodb_log_file_size` / `innodb_redo_log_capacity` | Redo log size | Bada size write-heavy load mein help karta hai |
| `tmp_table_size`, `max_heap_table_size` | In-memory temp table limit | Agar bahut saari `Using temporary` disk pe jaa rahi hain to badhao |

```sql
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
```

| Variable_name | Value |
|---|---|
| innodb_buffer_pool_size | 134217728 |

Default 128 MB production ke liye bahut kam hai.

> **Interview tip:** Bolo "Main pehle query aur index fix karta hoon, server tuning sabse last mein." Config kisi full table scan ko nahi bacha sakta.

## Common mistakes

- `EXPLAIN` before aur after check kiye bina index add karna.
- Low-selectivity columns pe index ya bahut saare overlapping indexes banana.
- `WHERE` mein indexed columns pe function lagana.
- Har jagah `SELECT *` use karna.
- Badi tables pe infinite scroll ke liye `OFFSET` use karna.
- Aisi subquery ke saath `NOT IN` jo NULL return kar sakti hai.
- ORM code ke andar chhupe N+1 pattern ko ignore karna.

## Interview questions

**Q1. Slow SQL query ko kaise optimize karoge?**
Slow query log se dhundo, `EXPLAIN` chalao, index add/fix karo, `WHERE` ko sargable banao, sirf zaroori columns select karo, N+1 se bacho, phir dobara measure karo.

**Q2. EXPLAIN mein `type = ALL` ka kya matlab hai?**
Full table scan — MySQL har row padhta hai. Aksar missing ya unusable index ka sign hai.

**Q3. Covering index kya hai?**
Aisa index jisme query ke saare columns hon, taaki MySQL sirf index se answer de (Extra mein `Using index`).

**Q4. `WHERE YEAR(hire_date) = 2022` slow kyun hai?**
Function column ko index se chhupa deta hai. Isko date range mein rewrite karo.

**Q5. EXISTS ya IN — kaun fast hai?**
Depend karta hai; `EXISTS` pehle match pe ruk jaata hai aur NULL-safe hai. MySQL 8 aksar dono ko semi-join bana deta hai, isliye plan check karo.

**Q6. SQL mein efficient pagination kaise karein?**
Bade `OFFSET` ki jagah keyset pagination (`WHERE id > last_id ORDER BY id LIMIT n`) use karo.

## Quick recap

- Pehle measure karo: slow query log, phir `EXPLAIN` / `EXPLAIN ANALYZE`.
- EXPLAIN mein `type`, `key`, `rows` aur `Extra` dekho.
- `WHERE`, `JOIN`, `ORDER BY` columns pe index; leftmost prefix rule yaad rakho.
- `WHERE` ko sargable rakho — indexed columns pe function nahi.
- `SELECT *`, deep `OFFSET`, `NOT IN` aur N+1 queries se bacho.
- `innodb_buffer_pool_size` sabse last mein tune karo, queries aur indexes ke baad.
