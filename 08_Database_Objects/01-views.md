# Views in MySQL

A view is a saved SELECT query that behaves like a virtual table. Learn to create, change and drop views, updatable views, WITH CHECK OPTION and their uses.

## What is a view and why use it?

Think of a shop window. The shop has a huge storeroom (the real tables), but customers only see what is arranged in the window. A **view** is that window: a stored `SELECT` query with a name. When you query the view, MySQL runs the saved query on the base tables and shows the result.

- A view stores **the query, not the data** (it is a virtual table).
- Data shown by a view is always current, because it is read from the base tables every time.
- You can `SELECT` from a view exactly like a table, and join it with other tables.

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

Now nobody has to remember the join; they just query `emp_details`.

## CREATE OR REPLACE, ALTER VIEW and DROP VIEW

```sql
-- create the view, or replace it if it already exists
CREATE OR REPLACE VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary > 60000;

-- change the definition of an existing view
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

Useful commands:

```sql
SHOW CREATE VIEW high_earners;                 -- see the saved query
SHOW FULL TABLES WHERE Table_type = 'VIEW';    -- list views in the current database
DROP VIEW IF EXISTS high_earners;              -- delete the view (base data is untouched)
```

| Tables_in_company_db | Table_type |
|----------------------|------------|
| emp_details          | VIEW       |
| high_earners         | VIEW       |

> **Note:** `DROP VIEW` removes only the view definition. The rows in `employees` are not affected.

## Updatable views

You can run `INSERT`, `UPDATE` and `DELETE` on some views; MySQL passes the change to the base table.

```sql
UPDATE high_earners SET salary = 70000 WHERE emp_id = 5;

SELECT emp_id, name, salary FROM employees WHERE emp_id = 5;
```

| emp_id | name  | salary |
|--------|-------|--------|
| 5      | Priya | 70000  |

A view is **not updatable** if its query contains any of these:

| Makes a view read-only |
|---|
| Aggregate functions (`SUM`, `COUNT`, `AVG`...) or window functions |
| `DISTINCT` |
| `GROUP BY` or `HAVING` |
| `UNION` / `UNION ALL` |
| A subquery in the SELECT list |
| Certain joins (multi-table views allow limited updates, usually only one base table at a time) |
| `ALGORITHM = TEMPTABLE` |
| Only literal values, no base table columns |

```sql
CREATE VIEW dept_summary AS
SELECT dept_id, COUNT(*) AS emp_count, AVG(salary) AS avg_sal
FROM employees GROUP BY dept_id;

UPDATE dept_summary SET emp_count = 10 WHERE dept_id = 1;
```

```
ERROR 1288 (HY000): The target table dept_summary of the UPDATE is not updatable
```

> **Tip:** For `INSERT` through a view, every base-table column that has no default and is NOT NULL must be part of the view.

## WITH CHECK OPTION

Without a check, you could update a row through `high_earners` so that it no longer matches the view's `WHERE` (for example set salary to 30000), and the row would "disappear" from the view. `WITH CHECK OPTION` blocks such changes.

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

| Option | Meaning |
|---|---|
| `WITH CASCADED CHECK OPTION` (default) | checks this view's condition and those of all underlying views |
| `WITH LOCAL CHECK OPTION` | checks this view's condition, and underlying views only if they have their own check option |

## Uses of views

| Use | Example |
|---|---|
| Security | show employees without the salary column to interns |
| Simplicity | hide a complex 4-table join behind one name |
| Consistency | everyone uses the same "active customer" definition |
| Backward compatibility | rename/split a table but keep a view with the old name |

Security example:

```sql
CREATE VIEW emp_public AS
SELECT emp_id, name, dept_id FROM employees;

GRANT SELECT ON company_db.emp_public TO 'intern'@'localhost';
```

The intern can read names and departments but never sees salaries. See [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md).

## View vs table

| Point | Table | View |
|---|---|---|
| Stores data | yes | no, only the query |
| Takes storage | yes | almost none |
| Always up to date | it is the data | yes, reads base tables each time |
| Can have indexes | yes | no (uses base table indexes) |
| INSERT/UPDATE/DELETE | always | only if updatable |
| Speed | direct | same as running the underlying query |

## Materialized views: not native in MySQL

A **materialized view** stores the result physically and is refreshed from time to time (PostgreSQL and Oracle have it). MySQL does **not** support materialized views. The common workaround is a summary table that you refresh yourself:

```sql
CREATE TABLE dept_salary_summary AS
SELECT dept_id, COUNT(*) AS emp_count, AVG(salary) AS avg_sal
FROM employees
GROUP BY dept_id;

-- refresh (run manually, from a scheduled EVENT, or after big changes)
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

(dept 3 shows 67500 because Priya's salary was updated to 70000 earlier.) The refresh can be automated with a MySQL EVENT or kept in sync with triggers; see [Triggers](04-triggers.md).

## Common mistakes

- Thinking a view stores a copy of the data; it stores only the query.
- Expecting a view to be faster than its query; a plain view is not cached.
- Trying to update a view that uses `GROUP BY`, `DISTINCT` or aggregates.
- Forgetting `WITH CHECK OPTION`, letting updates push rows out of the view.
- Using `SELECT *` in a view: columns are fixed at creation time, so new base-table columns do not appear automatically.
- Building views on views on views, which makes debugging and performance hard.

## Interview questions

**Q1. What is a view?**
A virtual table defined by a stored SELECT query. It holds no data of its own.

**Q2. Can we update data through a view?**
Yes, if the view is updatable (simple, one base table, no aggregates, DISTINCT, GROUP BY, UNION etc.).

**Q3. What does WITH CHECK OPTION do?**
It rejects INSERT/UPDATE through the view if the resulting row would not satisfy the view's WHERE condition.

**Q4. Does MySQL support materialized views?**
No. Use a summary table refreshed by an event, procedure or triggers.

**Q5. Why use views?**
Security (hide columns/rows), simplicity (hide joins), consistency and backward compatibility.

## Quick recap

- A view is a named, stored SELECT, a virtual table with no data of its own.
- `CREATE VIEW`, `CREATE OR REPLACE VIEW`, `ALTER VIEW`, `DROP VIEW`.
- Simple views are updatable; aggregates, DISTINCT, GROUP BY, UNION make them read-only.
- `WITH CHECK OPTION` keeps changes inside the view's condition.
- Main uses: security, simplicity, consistency.
- MySQL has no materialized views; use a refreshed summary table.
