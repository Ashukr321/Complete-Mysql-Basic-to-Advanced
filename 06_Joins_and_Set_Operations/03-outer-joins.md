# Outer Joins: LEFT, RIGHT and FULL

Outer joins keep the unmatched rows too and fill the missing side with NULL. Learn LEFT, RIGHT, emulated FULL JOIN, anti-joins and the ON vs WHERE trap.

## What is an outer join and why do we need it?

Imagine a teacher taking attendance. The **class list** has every student. The **submissions tray** has only the homework that was handed in. If the teacher wants "every student, with their homework if any", she cannot drop students who did not submit. She writes "not submitted" next to them.

That is an outer join: **keep every row from one (or both) tables, and put NULL where there is no match**.

An [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) would silently hide those students. Outer joins are how you answer questions like "customers who never ordered" or "departments with no employees".

## Sample data

**departments**

| dept_id | dept_name |
|---|---|
| 10 | HR |
| 20 | Engineering |
| 30 | Sales |
| 40 | Marketing |

**employees**

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

Neha has no department. Marketing has no employees. These two are what outer joins will "rescue".

## Types at a glance

| Join | Keeps all rows from | Unmatched side filled with | MySQL support |
|---|---|---|---|
| `LEFT [OUTER] JOIN` | Left table | NULL in right columns | Yes |
| `RIGHT [OUTER] JOIN` | Right table | NULL in left columns | Yes |
| `FULL [OUTER] JOIN` | Both tables | NULL on whichever side is missing | No, emulate with UNION |

The word `OUTER` is optional: `LEFT JOIN` = `LEFT OUTER JOIN`.

## LEFT JOIN

"Give me **all employees**, and their department if they have one."

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d
    ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

All 6 employees are present. Neha has no match, so `dept_name` is NULL. Marketing is not shown because it is on the right side and nobody matched it.

> **Tip:** Replace the NULL with friendly text using `COALESCE(d.dept_name, 'No department')`.

## RIGHT JOIN

"Give me **all departments**, and their employees if any."

```sql
SELECT d.dept_id, d.dept_name, e.name
FROM employees AS e
RIGHT JOIN departments AS d
    ON e.dept_id = d.dept_id
ORDER BY d.dept_id, e.emp_id;
```

| dept_id | dept_name | name |
|---|---|---|
| 10 | HR | Sneha |
| 20 | Engineering | Aarav |
| 20 | Engineering | Priya |
| 30 | Sales | Rohan |
| 30 | Sales | Vikram |
| 40 | Marketing | NULL |

Every department is present; Marketing gets NULL for the employee. Neha is gone because she is on the left side with no match.

> **Note:** `A RIGHT JOIN B` is exactly `B LEFT JOIN A`. Most teams write only LEFT JOINs and swap the table order, because a query reads easier when the "keep all" table comes first.

## FULL OUTER JOIN (emulated in MySQL)

MySQL has no `FULL OUTER JOIN`. Writing it gives a syntax error. Emulate it by combining a LEFT JOIN and a RIGHT JOIN:

```sql
-- All employees and all departments, matched where possible
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
UNION
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.dept_id = d.dept_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |
| NULL | NULL | Marketing |

7 rows: 5 matched, plus Neha (no department) and Marketing (no employee). Row order is not guaranteed without `ORDER BY`.

`UNION` removes the matched rows that both halves produce. But it also removes genuine duplicate rows. A safer and faster version uses `UNION ALL` and keeps only the unmatched rows in the second half:

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
UNION ALL
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

Same 7 rows. See [UNION vs UNION ALL](../06_Joins_and_Set_Operations/05-union-intersect-except.md) for details.

## Finding unmatched rows (anti-join)

An **anti-join** returns rows from one table that have **no match** in the other. Pattern: LEFT JOIN, then keep rows where the right side's key is NULL.

```sql
-- Employees without a department
SELECT e.emp_id, e.name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;
```

| emp_id | name |
|---|---|
| 6 | Neha |

```sql
-- Departments without employees
SELECT d.dept_id, d.dept_name
FROM departments AS d
LEFT JOIN employees AS e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

> **Tip:** Test the right table's **primary key** (or a NOT NULL column) for IS NULL. Testing a nullable column can give false results.

The same anti-join with `NOT EXISTS`, which is equally good and often clearer:

```sql
SELECT d.dept_id, d.dept_name
FROM departments AS d
WHERE NOT EXISTS (
    SELECT 1 FROM employees AS e WHERE e.dept_id = d.dept_id
);
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

> **Interview tip:** Avoid `NOT IN` here. `WHERE d.dept_id NOT IN (SELECT dept_id FROM employees)` returns **no rows**, because Neha's NULL makes every comparison UNKNOWN. LEFT JOIN ... IS NULL and NOT EXISTS do not have this trap.

## Counting with LEFT JOIN

"How many employees in each department, including empty ones?"

```sql
SELECT d.dept_name,
       COUNT(e.emp_id) AS emp_count,
       COUNT(*)        AS wrong_count
FROM departments AS d
LEFT JOIN employees AS e ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name
ORDER BY d.dept_id;
```

| dept_name | emp_count | wrong_count |
|---|---|---|
| HR | 1 | 1 |
| Engineering | 2 | 2 |
| Sales | 2 | 2 |
| Marketing | 0 | 1 |

`COUNT(*)` counts the NULL-filled row, so Marketing shows 1. `COUNT(e.emp_id)` skips NULLs and correctly shows 0.

## The ON vs WHERE gotcha

For INNER JOIN, a filter in ON or WHERE gives the same result. For outer joins it does **not**.

**Filter in ON**: applied while matching. Unmatched left rows are still kept.

```sql
-- All departments, show only employees earning > 50000
SELECT d.dept_name, e.name, e.salary
FROM departments AS d
LEFT JOIN employees AS e
    ON e.dept_id = d.dept_id
   AND e.salary > 50000
ORDER BY d.dept_id, e.emp_id;
```

| dept_name | name | salary |
|---|---|---|
| HR | NULL | NULL |
| Engineering | Aarav | 90000 |
| Engineering | Priya | 75000 |
| Sales | Vikram | 55000 |
| Marketing | NULL | NULL |

**Filter in WHERE**: applied after the join. NULL-filled rows fail `e.salary > 50000` and disappear.

```sql
SELECT d.dept_name, e.name, e.salary
FROM departments AS d
LEFT JOIN employees AS e
    ON e.dept_id = d.dept_id
WHERE e.salary > 50000
ORDER BY d.dept_id, e.emp_id;
```

| dept_name | name | salary |
|---|---|---|
| Engineering | Aarav | 90000 |
| Engineering | Priya | 75000 |
| Sales | Vikram | 55000 |

HR and Marketing vanished. A WHERE condition on the right table turned the LEFT JOIN into an INNER JOIN.

| Where the filter is | Effect on a LEFT JOIN |
|---|---|
| `ON` (right-table condition) | Limits which right rows match; all left rows stay |
| `WHERE` (right-table condition) | Removes rows after the join; acts like INNER JOIN |
| `WHERE right.key IS NULL` | Intentional: anti-join |
| `WHERE` (left-table condition) | Normal filtering of left rows |

## Common mistakes

- **Writing `FULL OUTER JOIN` in MySQL**: not supported, use LEFT JOIN + UNION + RIGHT JOIN.
- **Right-table filter in WHERE** that silently converts a LEFT JOIN to an INNER JOIN.
- **Using `COUNT(*)`** after a LEFT JOIN, which counts the NULL row as 1.
- **Using `NOT IN`** with a subquery column that can contain NULL.
- **Mixing LEFT and RIGHT joins** in one query, which becomes hard to read. Stick to LEFT JOIN.
- **Chaining an INNER JOIN after a LEFT JOIN** on the right table, which drops the rows you tried to keep.

## Interview questions

**Q1. Difference between INNER JOIN and LEFT JOIN?**
INNER JOIN keeps only matching rows. LEFT JOIN keeps all rows from the left table and puts NULL in right columns where there is no match.

**Q2. Does MySQL support FULL OUTER JOIN?**
No. Emulate it with `LEFT JOIN ... UNION ... RIGHT JOIN` (or `UNION ALL` with `WHERE left.key IS NULL` in the second part).

**Q3. How do you find customers who never placed an order?**
`customers LEFT JOIN orders ON ... WHERE orders.order_id IS NULL`, or `NOT EXISTS`.

**Q4. Why did my LEFT JOIN return the same rows as an INNER JOIN?**
There is probably a condition on the right table in WHERE. Move it into the ON clause.

**Q5. Is RIGHT JOIN ever necessary?**
No. Any RIGHT JOIN can be rewritten as a LEFT JOIN by swapping the tables.

**Q6. Why is NOT IN dangerous for anti-joins?**
If the subquery returns even one NULL, `NOT IN` returns no rows.

## Quick recap

- Outer joins keep unmatched rows and fill the other side with NULL.
- LEFT JOIN keeps all left rows; RIGHT JOIN keeps all right rows; `A RIGHT JOIN B` = `B LEFT JOIN A`.
- MySQL has no FULL OUTER JOIN: use LEFT JOIN UNION RIGHT JOIN.
- Anti-join: LEFT JOIN ... WHERE right.pk IS NULL, or NOT EXISTS; avoid NOT IN with NULLs.
- Use `COUNT(right.col)`, not `COUNT(*)`, to get 0 for empty groups.
- Right-table filters go in ON to keep all left rows; in WHERE they turn the join into an INNER JOIN.
