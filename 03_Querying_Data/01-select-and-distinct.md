# SELECT and DISTINCT

SELECT reads data from tables. Learn to pick columns, rename them with aliases, compute values, remove duplicates with DISTINCT, and the order SQL runs a query.

## What is SELECT and why it matters

Think of a school register. The register holds everything (roll number, name, class, marks, address), but when the teacher calls attendance she only reads two columns: roll number and name. `SELECT` is exactly that: you tell MySQL **which columns** you want to read from **which table**.

`SELECT` is the most used SQL statement. Almost every interview SQL question starts with it.

We will use this `employees` table in all topics of this chapter:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  dept_id    INT,
  salary     DECIMAL(10,2),
  manager_id INT,
  hire_date  DATE
);

INSERT INTO employees VALUES
(1, 'Amit',   10, 60000, NULL, '2019-04-01'),
(2, 'Priya',  20, 75000, 1,    '2020-07-15'),
(3, 'Rahul',  10, 50000, 1,    '2021-01-10'),
(4, 'Sneha',  30, 90000, 1,    '2018-11-20'),
(5, 'Vikram', 20, 45000, 2,    '2022-03-05'),
(6, 'Neha',   NULL, 55000, 2,  '2023-06-01');
```

## Selecting specific columns

```sql
-- Only the columns we need
SELECT name, salary
FROM employees;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Priya | 75000.00 |
| Rahul | 50000.00 |
| Sneha | 90000.00 |
| Vikram | 45000.00 |
| Neha | 55000.00 |

## SELECT * and why to avoid it

`SELECT *` returns every column.

```sql
SELECT * FROM employees;
```

It is fine for a quick look in the terminal, but avoid it in application code:

| Problem with `SELECT *` | Why it hurts |
|---|---|
| Reads extra data | More disk I/O and network traffic, slower queries |
| Breaks covering indexes | MySQL may need to read the full row instead of only the index |
| Fragile code | If someone adds/reorders a column, your app may break or read wrong data |
| Unclear intent | The reader cannot tell which columns are actually used |

> **Interview tip:** "Why avoid SELECT *?" Answer: performance (extra I/O, no covering index), and maintainability (schema changes silently change results).

## Aliases with AS

An alias gives a temporary name to a column or a table, only for that query.

```sql
-- Column aliases; quotes needed when the alias has spaces
SELECT name AS employee_name,
       salary AS 'Monthly Salary'
FROM employees AS e
WHERE e.dept_id = 10;
```

| employee_name | Monthly Salary |
|---|---|
| Amit | 60000.00 |
| Rahul | 50000.00 |

`AS` is optional (`SELECT name employee_name` also works), but writing it makes the query easier to read.

## Expressions and computed columns

You can compute new values on the fly. Nothing is stored; the column exists only in the result.

```sql
-- Yearly salary and a 10% bonus
SELECT name,
       salary * 12        AS yearly_salary,
       salary * 0.10      AS bonus,
       CONCAT(name, ' (', emp_id, ')') AS label
FROM employees
WHERE dept_id = 20;
```

| name | yearly_salary | bonus | label |
|---|---|---|---|
| Priya | 900000.00 | 7500.0000 | Priya (2) |
| Vikram | 540000.00 | 4500.0000 | Vikram (5) |

You can also SELECT without a table: `SELECT 2 + 3 AS total, NOW();`

## DISTINCT: remove duplicate rows

A Flipkart order list may contain the same city many times. `DISTINCT` keeps only one copy of each unique row.

```sql
SELECT DISTINCT dept_id
FROM employees;
```

| dept_id |
|---|
| 10 |
| 20 |
| 30 |
| NULL |

> **Note:** `DISTINCT` treats all NULLs as one group, so NULL appears once.

### DISTINCT on multiple columns

`DISTINCT` applies to the **whole row** of selected columns, not just the first column.

```sql
SELECT DISTINCT dept_id, manager_id
FROM employees;
```

| dept_id | manager_id |
|---|---|
| 10 | NULL |
| 20 | 1 |
| 10 | 1 |
| 30 | 1 |
| 20 | 2 |
| NULL | 2 |

All six combinations are different here, so nothing is removed.

## COUNT(DISTINCT ...)

```sql
SELECT COUNT(*)                AS total_rows,
       COUNT(dept_id)          AS non_null_depts,
       COUNT(DISTINCT dept_id) AS unique_depts
FROM employees;
```

| total_rows | non_null_depts | unique_depts |
|---|---|---|
| 6 | 5 | 3 |

`COUNT(DISTINCT col)` ignores NULLs, so `unique_depts` is 3, not 4. More in [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md).

## Logical order of query execution

You **write** a query in one order, but MySQL **evaluates** it logically in another:

| Step | Clause | What happens |
|---|---|---|
| 1 | `FROM` / `JOIN` | Pick the tables and combine them |
| 2 | `WHERE` | Filter individual rows |
| 3 | `GROUP BY` | Make groups |
| 4 | `HAVING` | Filter groups |
| 5 | `SELECT` | Compute columns and aliases |
| 6 | `DISTINCT` | Remove duplicates |
| 7 | `ORDER BY` | Sort the result |
| 8 | `LIMIT` / `OFFSET` | Return only some rows |

This explains a classic error:

```sql
-- Fails: alias does not exist yet when WHERE runs
SELECT name, salary * 12 AS yearly
FROM employees
WHERE yearly > 600000;
-- ERROR 1054: Unknown column 'yearly' in 'where clause'

-- Works: repeat the expression
SELECT name, salary * 12 AS yearly
FROM employees
WHERE salary * 12 > 600000
ORDER BY yearly;   -- alias is allowed here, ORDER BY runs after SELECT
```

| name | yearly |
|---|---|
| Amit | 720000.00 |
| Priya | 900000.00 |
| Sneha | 1080000.00 |

> **Tip:** Memory trick for the order: "**F**rank **W**ent **G**ym **H**appily, **S**at **O**n **L**ounge" (FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT).

## Common mistakes

- Using `SELECT *` in production code.
- Using a SELECT alias inside `WHERE` (it is not defined yet).
- Thinking `DISTINCT name, dept_id` makes only `name` unique; it applies to the combination.
- Writing `SELECT DISTINCT(dept_id), name`: the brackets do nothing, DISTINCT still covers both columns.
- Forgetting that `COUNT(DISTINCT col)` skips NULLs.

## Interview questions

**Q1. What is the difference between `SELECT *` and selecting columns?**
`SELECT *` returns all columns; it reads more data and breaks when the schema changes. Listing columns is faster and clearer.

**Q2. Can you use a column alias in WHERE?**
No. WHERE runs before SELECT, so the alias does not exist yet. You can use it in ORDER BY (and in MySQL also in GROUP BY/HAVING).

**Q3. What does DISTINCT do with NULL values?**
It treats all NULLs as equal, so one NULL row is kept.

**Q4. Difference between `COUNT(*)`, `COUNT(col)` and `COUNT(DISTINCT col)`?**
`COUNT(*)` counts all rows, `COUNT(col)` counts non-NULL values, `COUNT(DISTINCT col)` counts unique non-NULL values.

**Q5. What is the logical order of execution of a SELECT query?**
FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.

## Quick recap

- `SELECT col1, col2 FROM table` reads chosen columns.
- Avoid `SELECT *` in real code: slower and fragile.
- `AS` gives temporary names to columns and tables.
- You can compute columns with expressions and functions.
- `DISTINCT` removes duplicate rows across all selected columns.
- `COUNT(DISTINCT col)` counts unique non-NULL values.
- Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
