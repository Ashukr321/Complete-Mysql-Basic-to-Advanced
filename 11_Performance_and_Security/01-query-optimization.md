# Query Optimization in MySQL

Query optimization means making a slow SQL query fast by reading its execution plan, adding the right indexes and rewriting it so MySQL does less work.

## What and why

Think of a library with 1 lakh books. If you ask the librarian for "Database Systems by Korth" and there is no catalogue, she walks every shelf (a **full table scan**). With a catalogue sorted by title (an **index**) she goes straight to the right shelf. Query optimization is mostly about giving MySQL a good catalogue and asking questions in a way it can use that catalogue.

Why it matters:

- A query that takes 2 seconds and runs 1,000 times a minute can bring a server down.
- Faster queries mean fewer locks held, fewer timeouts and cheaper hardware.
- "How do you optimize a slow query?" is one of the most asked backend interview questions.

We use the running example table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Asha | 10 | 90000 | NULL | 2019-04-01 |
| 2 | Ravi | 20 | 60000 | 1 | 2021-07-15 |
| 3 | Neha | 10 | 75000 | 1 | 2022-01-10 |

Assume it has 1 million rows in production.

## How to approach a slow query

Follow the same steps every time:

1. **Find it** — use the slow query log or your APM tool, do not guess.
2. **Measure it** — run it and note the time and rows returned.
3. **Read the plan** — `EXPLAIN` / `EXPLAIN ANALYZE`.
4. **Fix the biggest problem first** — usually a missing index or a non-sargable `WHERE`.
5. **Measure again** — confirm the plan and the time improved.
6. **Check side effects** — new indexes slow down `INSERT`/`UPDATE` and use disk.

## Reading EXPLAIN

`EXPLAIN` shows how MySQL plans to run the query without running it.

```sql
EXPLAIN SELECT name, salary FROM employees WHERE dept_id = 10;
```

| id | select_type | table | type | possible_keys | key | rows | Extra |
|---|---|---|---|---|---|---|---|
| 1 | SIMPLE | employees | ALL | NULL | NULL | 998214 | Using where |

`type = ALL` and `key = NULL` means a full table scan of about 1 million rows. Add an index:

```sql
CREATE INDEX idx_emp_dept ON employees(dept_id);
EXPLAIN SELECT name, salary FROM employees WHERE dept_id = 10;
```

| id | select_type | table | type | possible_keys | key | rows | Extra |
|---|---|---|---|---|---|---|---|
| 1 | SIMPLE | employees | ref | idx_emp_dept | idx_emp_dept | 41230 | NULL |

### The columns that matter

| Column | What it tells you |
|---|---|
| `type` | Access method. From best to worst: `system` > `const` > `eq_ref` > `ref` > `range` > `index` > `ALL` |
| `possible_keys` | Indexes MySQL could use |
| `key` | Index it actually chose (`NULL` = none) |
| `rows` | Estimated rows it must examine — smaller is better |
| `Extra` | Extra work, see below |

| `Extra` value | Meaning |
|---|---|
| `Using index` | Covering index — answered from the index alone, very good |
| `Using where` | Rows filtered after reading |
| `Using filesort` | Extra sort step, often for `ORDER BY` without a usable index |
| `Using temporary` | Temporary table, common with `GROUP BY` / `DISTINCT` |

### EXPLAIN ANALYZE (MySQL 8.0.18+)

`EXPLAIN ANALYZE` actually runs the query and shows real time and real row counts next to the estimates.

```sql
EXPLAIN ANALYZE SELECT name FROM employees WHERE dept_id = 10;
```

```
-> Index lookup on employees using idx_emp_dept (dept_id=10)
   (cost=4520 rows=41230) (actual time=0.05..18.3 rows=41102 loops=1)
```

> **Tip:** If estimated `rows` and actual `rows` are very different, statistics are stale. Run `ANALYZE TABLE employees;`.

## Indexing strategy

See [Indexes](../08_Database_Objects/02-indexes.md) for the basics. Rules of thumb:

- Index columns used in `WHERE`, `JOIN ... ON`, `ORDER BY` and `GROUP BY`.
- Prefer high-selectivity columns (email, order_id) over low ones (gender, status with 2 values).
- **Composite index and leftmost prefix:** an index on `(dept_id, salary)` helps `WHERE dept_id = 10` and `WHERE dept_id = 10 AND salary > 50000`, but not `WHERE salary > 50000` alone.
- Put equality columns first, range columns last.
- **Covering index:** include every column the query needs so MySQL never touches the table.

```sql
CREATE INDEX idx_dept_salary_name ON employees(dept_id, salary, name);
EXPLAIN SELECT name FROM employees WHERE dept_id = 10 AND salary > 70000;
```

| type | key | rows | Extra |
|---|---|---|---|
| range | idx_dept_salary_name | 8120 | Using where; Using index |

> **Note:** Every index is a copy of data that must be updated on each write. Do not index every column.

## Avoid SELECT *

`SELECT *` reads every column, sends more bytes over the network, breaks covering indexes and can break code when columns are added. Ask only for what you need:

```sql
-- Bad
SELECT * FROM employees WHERE dept_id = 10;
-- Good
SELECT emp_id, name, salary FROM employees WHERE dept_id = 10;
```

## Sargable WHERE clauses

A condition is **sargable** (Search ARGument ABLE) when MySQL can use an index for it. Wrapping an indexed column in a function or calculation kills the index.

| Non-sargable (index ignored) | Sargable rewrite |
|---|---|
| `WHERE YEAR(hire_date) = 2022` | `WHERE hire_date >= '2022-01-01' AND hire_date < '2023-01-01'` |
| `WHERE salary * 12 > 900000` | `WHERE salary > 75000` |
| `WHERE LOWER(email) = 'a@x.com'` | store email lower-case, or use a functional index |
| `WHERE name LIKE '%sha'` | `WHERE name LIKE 'Ash%'` (leading wildcard cannot use index) |
| `WHERE phone = 9876543210` (phone is VARCHAR) | `WHERE phone = '9876543210'` (avoid implicit cast) |

MySQL 8 also supports functional indexes when you really need the function:

```sql
CREATE INDEX idx_hire_year ON employees((YEAR(hire_date)));
```

## Optimizing joins

- Index the join columns on both sides, especially the foreign key (`employees.dept_id`).
- Join columns must have the same data type and collation, otherwise indexes may be skipped.
- Filter early: reduce rows with `WHERE` before joining large tables.
- Join only the tables you really need.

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

`eq_ref` on `departments` means one primary-key lookup per employee — ideal. Learn join types in [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md).

## EXISTS vs IN

```sql
-- Customers who placed at least one order
SELECT c.customer_id, c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

| | `IN (subquery)` | `EXISTS (subquery)` |
|---|---|---|
| Stops early | No, builds the list | Yes, stops at first match |
| Good when | Subquery result is small | Outer table small, inner table large and indexed |
| NULL trap | `NOT IN` returns nothing if the list has a NULL | `NOT EXISTS` is NULL-safe |

> **Note:** MySQL 8 often rewrites both into a semi-join, so check `EXPLAIN` instead of trusting a rule. Always prefer `NOT EXISTS` over `NOT IN`. More in [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md).

## LIMIT and keyset pagination

`LIMIT 20 OFFSET 100000` still reads and throws away 100,000 rows. Deep pages get slower and slower.

```sql
-- Offset pagination: slow on deep pages
SELECT emp_id, name FROM employees ORDER BY emp_id LIMIT 20 OFFSET 100000;

-- Keyset (seek) pagination: remember the last emp_id of the previous page
SELECT emp_id, name FROM employees
WHERE emp_id > 100020
ORDER BY emp_id
LIMIT 20;
```

| Method | Page 1 | Page 5000 | Jump to any page |
|---|---|---|---|
| OFFSET | fast | slow | yes |
| Keyset | fast | fast | no (next/previous only) |

## Slow query log

Let MySQL tell you which queries are slow:

```sql
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;                    -- seconds
SET GLOBAL log_queries_not_using_indexes = 'ON';
SHOW VARIABLES LIKE 'slow_query_log_file';
```

| Variable_name | Value |
|---|---|
| slow_query_log_file | /var/lib/mysql/host-slow.log |

Summarise the log with `mysqldumpslow -s t /var/lib/mysql/host-slow.log` (sorted by total time) or Percona's `pt-query-digest`.

## The N+1 problem

An app loads 100 departments, then runs one query per department to load its employees: 1 + 100 = 101 queries. Each is fast, but the round trips kill performance. This is common with ORMs.

```sql
-- N+1: run once per department in a loop
SELECT * FROM employees WHERE dept_id = ?;

-- Fix: one query with a JOIN (or IN list)
SELECT d.dept_name, e.name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id;
```

In ORMs use eager loading (`include` in Sequelize, `JOIN FETCH` in Hibernate).

## Configuration knobs

| Setting | What it does | Typical guidance |
|---|---|---|
| `innodb_buffer_pool_size` | RAM cache for InnoDB data and indexes | 50–75% of RAM on a dedicated DB server |
| `max_connections` | Max client connections | Use a connection pool instead of raising blindly |
| `innodb_log_file_size` / `innodb_redo_log_capacity` | Redo log size | Larger helps write-heavy loads |
| `tmp_table_size`, `max_heap_table_size` | In-memory temp table limit | Raise if many `Using temporary` go to disk |

```sql
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
```

| Variable_name | Value |
|---|---|
| innodb_buffer_pool_size | 134217728 |

The default 128 MB is far too small for production.

> **Interview tip:** Say "I fix the query and the index first, and tune the server last." Config cannot rescue a full table scan.

## Common mistakes

- Adding indexes without checking `EXPLAIN` before and after.
- Indexing low-selectivity columns or creating many overlapping indexes.
- Using functions on indexed columns in `WHERE`.
- Using `SELECT *` everywhere.
- Using `OFFSET` for infinite scroll on huge tables.
- Using `NOT IN` with a subquery that may return NULL.
- Ignoring the N+1 pattern hidden inside ORM code.

## Interview questions

**Q1. How do you optimize a slow SQL query?**
Find it with the slow query log, run `EXPLAIN`, add or fix indexes, make `WHERE` sargable, select only needed columns, avoid N+1, then measure again.

**Q2. What does `type = ALL` in EXPLAIN mean?**
A full table scan — MySQL reads every row. Usually means a missing or unusable index.

**Q3. What is a covering index?**
An index that contains all columns a query needs, so MySQL answers from the index alone (`Using index` in Extra).

**Q4. Why is `WHERE YEAR(hire_date) = 2022` slow?**
The function hides the column from the index. Rewrite as a date range.

**Q5. EXISTS or IN — which is faster?**
It depends; `EXISTS` stops at the first match and is NULL-safe. MySQL 8 often converts both to semi-joins, so check the plan.

**Q6. How do you paginate efficiently in SQL?**
Use keyset pagination (`WHERE id > last_id ORDER BY id LIMIT n`) instead of large `OFFSET`.

## Quick recap

- Measure first: slow query log, then `EXPLAIN` / `EXPLAIN ANALYZE`.
- In EXPLAIN watch `type`, `key`, `rows` and `Extra`.
- Index `WHERE`, `JOIN`, `ORDER BY` columns; respect the leftmost prefix rule.
- Keep `WHERE` sargable — no functions on indexed columns.
- Avoid `SELECT *`, deep `OFFSET`, `NOT IN` and N+1 queries.
- Tune `innodb_buffer_pool_size` last, after queries and indexes.
