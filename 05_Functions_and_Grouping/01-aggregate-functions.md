# Aggregate Functions in MySQL

Aggregate functions turn many rows into one summary value. Learn COUNT, SUM, AVG, MIN, MAX and GROUP_CONCAT, and how each one treats NULL.

## What is aggregation and why do we need it?

Think of a school register with 60 students. The principal does not want to read all 60 rows. She asks: "How many students? What is the class average? Who scored the highest?" Each answer is **one number made from many rows**. That is aggregation.

In SQL, an **aggregate function** takes a set of rows (a whole table, or one group of rows) and returns a single value.

| Function | Returns | Works on |
|---|---|---|
| `COUNT()` | number of rows / non-NULL values | any type |
| `SUM()` | total | numbers |
| `AVG()` | average (mean) | numbers |
| `MIN()` | smallest value | numbers, text, dates |
| `MAX()` | largest value | numbers, text, dates |
| `GROUP_CONCAT()` | values joined into one string | any type |

Without `GROUP BY`, the whole table is one group, so you get **one row** back. With `GROUP BY` you get one row per group — see [GROUP BY and HAVING](02-group-by-and-having.md).

## Sample data

We use the same `employees` table across these notes.

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE
);

INSERT INTO employees VALUES
(1, 'Aarav',  20, 90000, NULL, '2019-04-10'),
(2, 'Priya',  20, 75000, 1,    '2020-06-15'),
(3, 'Rohan',  30, 50000, 1,    '2021-01-20'),
(4, 'Sneha',  10, 45000, 1,    '2022-03-01'),
(5, 'Vikram', 30, 55000, 3,    '2021-08-11'),
(6, 'Neha',   NULL, 40000, 1,  '2023-02-14');
```

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

Note that Neha has no department (`dept_id` is NULL) and Aarav has no manager.

## COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)

This is the most asked aggregate question in interviews.

- `COUNT(*)` counts **rows**, NULLs included.
- `COUNT(col)` counts rows where `col` is **not NULL**.
- `COUNT(DISTINCT col)` counts **unique non-NULL** values of `col`.

```sql
SELECT COUNT(*)                AS total_rows,
       COUNT(dept_id)          AS with_dept,
       COUNT(DISTINCT dept_id) AS unique_depts,
       COUNT(manager_id)       AS with_manager,
       COUNT(DISTINCT manager_id) AS unique_managers
FROM employees;
```

| total_rows | with_dept | unique_depts | with_manager | unique_managers |
|---|---|---|---|---|
| 6 | 5 | 3 | 5 | 2 |

- `COUNT(dept_id)` is 5 because Neha's NULL is skipped.
- `COUNT(DISTINCT dept_id)` is 3: the values 10, 20, 30.
- `COUNT(DISTINCT manager_id)` is 2: the values 1 and 3.

> **Tip:** `COUNT(1)` and `COUNT(*)` are the same thing in MySQL. Neither is faster. Use `COUNT(*)` because it is clearer.

## SUM, AVG, MIN, MAX

```sql
SELECT SUM(salary)            AS total_salary,
       AVG(salary)            AS avg_salary,
       ROUND(AVG(salary), 2)  AS avg_rounded,
       MIN(salary)            AS lowest,
       MAX(salary)            AS highest
FROM employees;
```

| total_salary | avg_salary | avg_rounded | lowest | highest |
|---|---|---|---|---|
| 355000 | 59166.6667 | 59166.67 | 40000 | 90000 |

`MIN` and `MAX` also work on text and dates:

```sql
SELECT MIN(hire_date) AS first_hire,
       MAX(hire_date) AS latest_hire,
       MIN(name)      AS first_alphabetically
FROM employees;
```

| first_hire | latest_hire | first_alphabetically |
|---|---|---|
| 2019-04-10 | 2023-02-14 | Aarav |

You can also filter before aggregating with `WHERE`:

```sql
-- total salary of the Engineering department (dept 20)
SELECT SUM(salary) AS eng_total, COUNT(*) AS eng_people
FROM employees
WHERE dept_id = 20;
```

| eng_total | eng_people |
|---|---|
| 165000 | 2 |

## How aggregate functions treat NULL

Rule: **every aggregate except `COUNT(*)` ignores NULL values.** NULL is "unknown", so it is not added, not averaged and not compared.

A small `students` table makes this clear:

| student_id | name | marks |
|---|---|---|
| 1 | Amit | 80 |
| 2 | Bhavna | NULL |
| 3 | Chirag | 60 |

```sql
SELECT COUNT(*)                 AS all_rows,
       COUNT(marks)             AS marked,
       SUM(marks)               AS total,
       AVG(marks)               AS avg_ignoring_null,
       AVG(COALESCE(marks, 0))  AS avg_null_as_zero
FROM students;
```

| all_rows | marked | total | avg_ignoring_null | avg_null_as_zero |
|---|---|---|---|---|
| 3 | 2 | 140 | 70.0000 | 46.6667 |

`AVG(marks)` is 140 / 2 = 70, **not** 140 / 3. If Bhavna was absent and should count as 0, convert the NULL first with `COALESCE` or `IFNULL` (see [NULL handling](../03_Querying_Data/05-null-handling.md)).

### Aggregates on zero rows

```sql
-- Marketing (dept 40) has no employees
SELECT COUNT(*) AS cnt, SUM(salary) AS total, MAX(salary) AS top
FROM employees
WHERE dept_id = 40;
```

| cnt | total | top |
|---|---|---|
| 0 | NULL | NULL |

`COUNT` returns 0 on an empty set, but `SUM`, `AVG`, `MIN`, `MAX` return **NULL**. Use `COALESCE(SUM(salary), 0)` if your app expects 0.

> **Interview tip:** "What does SUM return if no rows match?" Answer: NULL, not 0. Only COUNT returns 0.

## GROUP_CONCAT: join values into one string

`GROUP_CONCAT` is a MySQL aggregate that glues the values of a group into a comma-separated string. Handy for reports like "list all employees of each department in one cell".

```sql
SELECT dept_id,
       GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS team
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | team |
|---|---|
| NULL | Neha |
| 10 | Sneha |
| 20 | Aarav, Priya |
| 30 | Rohan, Vikram |

Useful options:

| Option | Meaning |
|---|---|
| `DISTINCT` | remove duplicate values: `GROUP_CONCAT(DISTINCT city)` |
| `ORDER BY` | order inside the string |
| `SEPARATOR` | delimiter, default is `,` |

> **Note:** The result is cut at `group_concat_max_len` (default 1024 bytes) without an error, only a warning. For long lists run `SET SESSION group_concat_max_len = 100000;`.

## DISTINCT inside other aggregates

`SUM(DISTINCT col)` and `AVG(DISTINCT col)` first remove duplicates, then aggregate. For example, if salaries were 50000, 50000, 60000, then `SUM(salary)` = 160000 but `SUM(DISTINCT salary)` = 110000. Use it rarely and on purpose — it often hides a duplicate-row bug.

## Where can aggregates be used?

| Clause | Aggregate allowed? |
|---|---|
| `SELECT` | Yes |
| `HAVING` | Yes |
| `ORDER BY` | Yes |
| `WHERE` | **No** — WHERE runs before grouping |

```sql
SELECT name FROM employees WHERE salary > AVG(salary);
-- ERROR 1111 (HY000): Invalid use of group function
```

Fix it with a subquery (see [subqueries](../07_Subqueries_and_CTEs/01-subqueries.md)):

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

| name | salary |
|---|---|
| Aarav | 90000 |
| Priya | 75000 |

## Common mistakes

- Using `COUNT(col)` when you meant to count rows — NULLs silently drop out.
- Expecting `AVG` to treat NULL as 0. It skips NULLs; use `AVG(COALESCE(col, 0))` if needed.
- Expecting `SUM` to return 0 when nothing matches — it returns NULL.
- Putting an aggregate in `WHERE` (error 1111). Use `HAVING` or a subquery.
- Mixing an aggregate with a plain column without `GROUP BY`, e.g. `SELECT name, MAX(salary)` — this fails under `ONLY_FULL_GROUP_BY` and does **not** give the name of the top earner.
- Forgetting the `group_concat_max_len` limit and getting a truncated list.

## Interview questions

**Q1. Difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?**
COUNT(*) counts all rows; COUNT(col) counts non-NULL values of col; COUNT(DISTINCT col) counts unique non-NULL values.

**Q2. Do aggregate functions consider NULL?**
No. All aggregates ignore NULL except COUNT(*), which counts rows.

**Q3. Is COUNT(1) faster than COUNT(*)?**
No. MySQL treats them the same. Prefer COUNT(*).

**Q4. What do SUM and COUNT return on an empty table?**
COUNT returns 0; SUM (and AVG, MIN, MAX) return NULL.

**Q5. Why can't you use an aggregate in WHERE?**
WHERE filters single rows before groups are formed, so the aggregate value does not exist yet. Use HAVING or a subquery.

**Q6. How do you list all names of a department in one row?**
Use `GROUP_CONCAT(name ORDER BY name SEPARATOR ', ')` with `GROUP BY dept_id`.

## Quick recap

- Aggregates collapse many rows into one value: COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT.
- `COUNT(*)` counts rows; `COUNT(col)` skips NULLs; `COUNT(DISTINCT col)` counts unique values.
- All aggregates except `COUNT(*)` ignore NULL; `AVG` divides by non-NULL count only.
- On zero rows, COUNT gives 0 and the others give NULL.
- `MIN`/`MAX` work on numbers, text and dates.
- Aggregates are allowed in SELECT, HAVING, ORDER BY — never in WHERE.
- `GROUP_CONCAT` builds a list string; watch `group_concat_max_len`.
