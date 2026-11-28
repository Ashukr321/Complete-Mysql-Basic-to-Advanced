# GROUP BY and HAVING in MySQL

GROUP BY splits rows into groups so aggregates run per group, and HAVING filters those groups. Also covers ONLY_FULL_GROUP_BY and WITH ROLLUP.

## What is GROUP BY and why use it?

Imagine Flipkart's sales team. The manager does not want one grand total; she wants **total sales per city**. You take all order slips, put them into piles by city, then add up each pile. Making piles is `GROUP BY`; adding up each pile is the [aggregate function](01-aggregate-functions.md).

- `GROUP BY col` puts all rows with the same `col` value into one group.
- Every aggregate in the `SELECT` is then calculated **once per group**.
- The result has **one row per group**.

## Sample data

Same tables used across these notes:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

`departments`: (10, HR), (20, Engineering), (30, Sales), (40, Marketing).

## GROUP BY on one column

```sql
SELECT dept_id,
       COUNT(*)    AS headcount,
       SUM(salary) AS total_salary,
       AVG(salary) AS avg_salary
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | headcount | total_salary | avg_salary |
|---|---|---|---|
| NULL | 1 | 40000 | 40000.0000 |
| 10 | 1 | 45000 | 45000.0000 |
| 20 | 2 | 165000 | 82500.0000 |
| 30 | 2 | 105000 | 52500.0000 |

Things to notice:

- All NULL values form **one group** of their own (Neha).
- Marketing (40) does not appear — there are no rows for it in `employees`. To show zero-employee departments you need a [LEFT JOIN](../06_Joins_and_Set_Operations/03-outer-joins.md).
- MySQL 8 does **not** sort `GROUP BY` output automatically. Always add `ORDER BY` if order matters.

Showing department names with an [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md):

```sql
SELECT d.dept_name, COUNT(*) AS headcount, SUM(e.salary) AS total_salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name
ORDER BY total_salary DESC;
```

| dept_name | headcount | total_salary |
|---|---|---|
| Engineering | 2 | 165000 |
| Sales | 2 | 105000 |
| HR | 1 | 45000 |

## GROUP BY on many columns

With two columns, a group is each **unique combination** of values.

```sql
SELECT dept_id, YEAR(hire_date) AS join_year, COUNT(*) AS hires
FROM employees
GROUP BY dept_id, YEAR(hire_date)
ORDER BY dept_id, join_year;
```

| dept_id | join_year | hires |
|---|---|---|
| NULL | 2023 | 1 |
| 10 | 2022 | 1 |
| 20 | 2019 | 1 |
| 20 | 2020 | 1 |
| 30 | 2021 | 2 |

Rohan and Vikram are both (30, 2021), so they fall in one group. You can group by expressions such as `YEAR(hire_date)` too.

## HAVING: filter the groups

`WHERE` filters rows. `HAVING` filters **groups**, after aggregation, so it can use aggregates.

```sql
-- departments with at least 2 employees
SELECT dept_id, COUNT(*) AS headcount
FROM employees
GROUP BY dept_id
HAVING COUNT(*) >= 2
ORDER BY dept_id;
```

| dept_id | headcount |
|---|---|
| 20 | 2 |
| 30 | 2 |

### WHERE and HAVING together

```sql
-- among people hired from 2020 onwards, which departments have 2+ of them?
SELECT dept_id, COUNT(*) AS recent_hires
FROM employees
WHERE hire_date >= '2020-01-01'   -- row filter: removes Aarav
GROUP BY dept_id
HAVING COUNT(*) >= 2               -- group filter
ORDER BY dept_id;
```

| dept_id | recent_hires |
|---|---|
| 30 | 2 |

Engineering dropped out: after `WHERE` removed Aarav, only Priya was left there.

> **Tip:** MySQL lets you use a SELECT alias in HAVING, e.g. `HAVING headcount >= 2`. It is a MySQL extension; standard SQL wants the full expression.

## WHERE vs HAVING

| Point | WHERE | HAVING |
|---|---|---|
| Filters | individual rows | groups |
| Runs | before GROUP BY | after GROUP BY |
| Aggregates allowed? | No (error 1111) | Yes |
| Works without GROUP BY? | Yes | Yes (whole table is one group), but rare |
| Performance | can use indexes, reduces work early | runs on already grouped data |
| Example | `WHERE salary > 50000` | `HAVING AVG(salary) > 50000` |

> **Interview tip:** If a condition does not need an aggregate, put it in `WHERE`, not `HAVING`. Filtering early means fewer rows to group.

## Logical execution order

You write the query in one order, but MySQL logically processes it in another:

| Step | Clause | What happens |
|---|---|---|
| 1 | `FROM` / `JOIN ... ON` | build the working set of rows |
| 2 | `WHERE` | drop rows |
| 3 | `GROUP BY` | make groups |
| 4 | `HAVING` | drop groups |
| 5 | `SELECT` | compute columns and aliases |
| 6 | `DISTINCT` | remove duplicate result rows |
| 7 | `ORDER BY` | sort |
| 8 | `LIMIT` / `OFFSET` | cut the result |

This order explains most errors: you can't use an aggregate in `WHERE` (groups don't exist yet), but you can use a SELECT alias in `ORDER BY` (SELECT already ran).

## ONLY_FULL_GROUP_BY and error 1055

MySQL 8 has `ONLY_FULL_GROUP_BY` turned on by default. Rule: every column in `SELECT`, `HAVING` or `ORDER BY` must be either

1. in the `GROUP BY`, or
2. inside an aggregate, or
3. functionally dependent on the GROUP BY columns (e.g. you grouped by a primary key).

A classic wrong attempt to find "the top earner in each department":

```sql
SELECT dept_id, name, MAX(salary)
FROM employees
GROUP BY dept_id;
-- ERROR 1055 (42000): Expression #2 of SELECT list is not in GROUP BY clause
-- and contains nonaggregated column 'company.employees.name' which is not
-- functionally dependent on columns in GROUP BY clause; this is incompatible
-- with sql_mode=only_full_group_by
```

Why? A department has two names; MySQL cannot know which one you want. In old MySQL (5.6) it silently picked any name — usually the wrong one.

### Fixes

| Fix | When to use |
|---|---|
| Add the column to `GROUP BY` | you really want finer groups |
| Wrap it in an aggregate (`MIN(name)`, `GROUP_CONCAT(name)`) | any value / a list is fine |
| `ANY_VALUE(name)` | you know all values in the group are the same |
| Group by the primary key | other columns of that table are then allowed |
| Join back / window function | you need the row that has the max |

The correct way to get the top earner per department:

```sql
SELECT e.dept_id, e.name, e.salary
FROM employees e
JOIN (SELECT dept_id, MAX(salary) AS max_sal
      FROM employees
      GROUP BY dept_id) m
  ON e.dept_id = m.dept_id AND e.salary = m.max_sal
ORDER BY e.dept_id;
```

| dept_id | name | salary |
|---|---|---|
| 10 | Sneha | 45000 |
| 20 | Aarav | 90000 |
| 30 | Vikram | 55000 |

Neha is missing because `NULL = NULL` is not true in the join. A cleaner modern option is `ROW_NUMBER()` — see [window functions](../07_Subqueries_and_CTEs/04-window-functions.md).

> **Note:** Turning off `ONLY_FULL_GROUP_BY` in `sql_mode` makes the error go away but gives unpredictable results. Fix the query instead.

## WITH ROLLUP: subtotals and grand total

`WITH ROLLUP` adds extra summary rows: a subtotal for each higher level and a grand total. The summary row shows NULL in the rolled-up column; `GROUPING(col)` returns 1 on those rows so you can label them.

```sql
SELECT IF(GROUPING(d.dept_name) = 1, 'All departments', d.dept_name) AS dept,
       SUM(e.salary) AS total_salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
GROUP BY d.dept_name WITH ROLLUP
ORDER BY GROUPING(d.dept_name), d.dept_name;
```

| dept | total_salary |
|---|---|
| Engineering | 165000 |
| HR | 45000 |
| Sales | 105000 |
| All departments | 315000 |

The total is 315000 (not 355000) because the inner join dropped Neha.

With two GROUP BY columns, `GROUP BY a, b WITH ROLLUP` gives rows for each (a, b), a subtotal for each `a`, and one grand total.

> **Note:** `GROUPING()` and using `ORDER BY` together with `WITH ROLLUP` need MySQL 8.0.12 or later.

## Common mistakes

- Selecting a non-grouped, non-aggregated column → error 1055.
- Using `HAVING` for row conditions like `HAVING dept_id = 20` — works, but it should be in `WHERE`.
- Putting aggregates in `WHERE` → error 1111.
- Expecting groups to come back sorted — MySQL 8 needs an explicit `ORDER BY`.
- Forgetting that NULLs form their own group (and that a ROLLUP total row is also NULL — use `GROUPING()`).
- Expecting groups with zero rows (Marketing) to appear — use a LEFT JOIN from `departments`.

## Interview questions

**Q1. Difference between WHERE and HAVING?**
WHERE filters rows before grouping and can't use aggregates; HAVING filters groups after grouping and can use aggregates.

**Q2. What is the logical order of a SELECT query?**
FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.

**Q3. What causes error 1055 and how do you fix it?**
ONLY_FULL_GROUP_BY: a selected column is neither grouped nor aggregated. Add it to GROUP BY, aggregate it, use ANY_VALUE, or rewrite with a join/window function.

**Q4. Can you use HAVING without GROUP BY?**
Yes; the whole table becomes one group, e.g. `SELECT COUNT(*) FROM employees HAVING COUNT(*) > 5`.

**Q5. How are NULLs handled in GROUP BY?**
All NULLs go into one single group.

**Q6. What does WITH ROLLUP do?**
Adds subtotal and grand-total rows; GROUPING() tells you which rows are those super-aggregate rows.

## Quick recap

- `GROUP BY` makes one group per unique value (or combination); aggregates run per group.
- `HAVING` filters groups; `WHERE` filters rows — use WHERE whenever no aggregate is needed.
- Order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
- Under `ONLY_FULL_GROUP_BY`, every selected column must be grouped, aggregated or functionally dependent.
- NULLs form one group; MySQL 8 does not sort groups unless you add ORDER BY.
- `WITH ROLLUP` adds subtotals/grand total; label them with `GROUPING()`.
