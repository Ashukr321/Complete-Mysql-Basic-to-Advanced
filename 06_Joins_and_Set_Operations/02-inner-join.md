# INNER JOIN in Depth

INNER JOIN returns only the rows that have a matching value in both tables. It is the most used join in real projects and in interviews.

## What is an INNER JOIN and why do we need it?

Think of a school. The office keeps a **student register** (roll number, name, class_id) and a separate **class register** (class_id, class teacher). To print "student name + class teacher", you look up each student's class_id in the class register. Students whose class_id is missing from the class register simply do not appear on the printout.

That lookup is an INNER JOIN: **keep only the rows where the key matches on both sides**.

We keep data in separate tables (normalised) to avoid repetition. JOINs put it back together when we read it. See the [joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) for all join types.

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

Notice: Neha has no department, and Marketing has no employees.

## Basic syntax

```sql
SELECT columns
FROM table_a AS a
INNER JOIN table_b AS b
    ON a.key = b.key;
```

- `INNER` is optional: `JOIN` alone means `INNER JOIN` in MySQL.
- `ON` holds the join condition (usually primary key = foreign key).
- Table aliases (`e`, `d`) keep queries short and remove ambiguity.

## Your first INNER JOIN

```sql
-- Employee name with department name
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
INNER JOIN departments AS d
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

Only 5 rows come back:

- **Neha** is missing because her `dept_id` is NULL. `NULL = anything` is never true, so she matches nothing.
- **Marketing** is missing because no employee has `dept_id = 40`.

> **Note:** If you need the unmatched rows too, use a LEFT/RIGHT join. See [outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md).

## How MySQL thinks about it (step by step)

1. Take each row of `employees`.
2. Look for rows in `departments` where `e.dept_id = d.dept_id`.
3. For every match, output one combined row.
4. No match means no output for that row.

Logically, an INNER JOIN is a cartesian product filtered by the ON condition. In practice the optimizer uses indexes, so it does not really build all combinations.

## ON vs USING

When the join column has the **same name** in both tables, `USING` is a shortcut.

```sql
-- Same result as the ON version
SELECT emp_id, name, dept_id, dept_name
FROM employees
JOIN departments USING (dept_id)
ORDER BY emp_id;
```

| emp_id | name | dept_id | dept_name |
|---|---|---|---|
| 1 | Aarav | 20 | Engineering |
| 2 | Priya | 20 | Engineering |
| 3 | Rohan | 30 | Sales |
| 4 | Sneha | 10 | HR |
| 5 | Vikram | 30 | Sales |

| Point | `ON` | `USING` |
|---|---|---|
| Column names | Can differ (`e.dept = d.id`) | Must be identical |
| Extra conditions | Yes (`ON a.x = b.x AND b.active = 1`) | No, only equality on listed columns |
| Join column in `SELECT *` | Appears twice (`e.dept_id`, `d.dept_id`) | Appears once, unqualified |
| Readability | Explicit, works everywhere | Short and clean |

> **Tip:** With `USING`, refer to the shared column without a table prefix (`dept_id`). Most teams still prefer `ON` because it is explicit.

## Joining 3 or more tables

Add one more table: **projects** (each department owns projects).

| project_id | project_name | dept_id |
|---|---|---|
| 101 | Payroll System | 10 |
| 102 | Mobile App | 20 |
| 103 | Search Engine | 20 |
| 104 | CRM Rollout | 30 |

Just chain the joins. Each `JOIN ... ON` links the new table to one already in the query.

```sql
-- Which employee works in which department on which project
SELECT e.name, d.dept_name, p.project_name
FROM employees AS e
JOIN departments AS d ON e.dept_id = d.dept_id
JOIN projects    AS p ON p.dept_id = d.dept_id
ORDER BY e.emp_id, p.project_id;
```

| name | dept_name | project_name |
|---|---|---|
| Aarav | Engineering | Mobile App |
| Aarav | Engineering | Search Engine |
| Priya | Engineering | Mobile App |
| Priya | Engineering | Search Engine |
| Rohan | Sales | CRM Rollout |
| Sneha | HR | Payroll System |
| Vikram | Sales | CRM Rollout |

> **Note:** For N tables you normally need N-1 join conditions. Missing one gives a cartesian product for that table.

## Duplicates from one-to-many joins

In the result above, Aarav appears **twice** because Engineering has two projects. A join repeats the "one" side for every matching row on the "many" side. This is correct behaviour, but it breaks aggregates.

```sql
-- WRONG: salary is counted once per project
SELECT d.dept_name, SUM(e.salary) AS total_salary
FROM departments AS d
JOIN employees AS e ON e.dept_id = d.dept_id
JOIN projects  AS p ON p.dept_id = d.dept_id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | total_salary |
|---|---|
| Engineering | 330000 |
| HR | 45000 |
| Sales | 105000 |

Engineering's real salary total is 90000 + 75000 = 165000, but it shows 330000 (doubled by 2 projects).

```sql
-- RIGHT: aggregate before joining, or do not join the extra table
SELECT d.dept_name, SUM(e.salary) AS total_salary
FROM departments AS d
JOIN employees AS e ON e.dept_id = d.dept_id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | total_salary |
|---|---|
| Engineering | 165000 |
| HR | 45000 |
| Sales | 105000 |

> **Interview tip:** "Why are my totals too big after a join?" The answer is almost always a one-to-many fan-out. Fix it by aggregating in a subquery first, or by using `COUNT(DISTINCT ...)` when counting.

## Explicit JOIN vs old comma join

Before SQL-92, people wrote joins with commas and a WHERE clause:

```sql
-- Old style (implicit join)
SELECT e.name, d.dept_name
FROM employees e, departments d
WHERE e.dept_id = d.dept_id;
```

It returns the same 5 rows as the INNER JOIN. But if you forget the WHERE:

```sql
SELECT COUNT(*) AS row_count
FROM employees e, departments d;
```

| row_count |
|---|
| 24 |

6 employees x 4 departments = 24 rows, a cartesian product.

| Point | `JOIN ... ON` | Comma + `WHERE` |
|---|---|---|
| Join logic vs filters | Separated (ON vs WHERE) | Mixed in WHERE |
| Forgetting the condition | Easy to notice | Silent cartesian product |
| Switching to LEFT JOIN | Change one word | Must rewrite |
| Performance | Same plan in MySQL | Same plan in MySQL |

> **Note:** In MySQL, `JOIN`, `INNER JOIN` and `CROSS JOIN` are syntactic equivalents. `CROSS JOIN` with an `ON` behaves like an inner join. Use the name that shows your intent.

## Filtering an INNER JOIN

For INNER JOIN, putting a filter in `ON` or `WHERE` gives the same result:

```sql
SELECT e.name, d.dept_name, e.salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE e.salary > 50000
ORDER BY e.salary DESC;
```

| name | dept_name | salary |
|---|---|---|
| Aarav | Engineering | 90000 |
| Priya | Engineering | 75000 |
| Vikram | Sales | 55000 |

This is **not** true for outer joins, as explained in [outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md). Keep join conditions in `ON` and row filters in `WHERE` as a habit.

## Common mistakes

- **Ambiguous column**: `SELECT dept_id ...` with both tables having `dept_id` gives `Error 1052: Column 'dept_id' in field list is ambiguous`. Prefix it: `e.dept_id`.
- **Forgetting the join condition** in comma joins, which produces a cartesian product.
- **Expecting NULL keys to match**: rows with NULL in the join column never match in an INNER JOIN.
- **Wrong totals after joining a one-to-many table** (fan-out duplicates).
- **Using INNER JOIN when you need "all rows"** (e.g. all departments, even empty ones). That needs a LEFT JOIN.
- **Joining on non-indexed columns** on big tables. Index the foreign key columns.

## Interview questions

**Q1. What does an INNER JOIN return?**
Only the rows where the join condition is true in both tables. Unmatched rows from either side are dropped.

**Q2. Is `JOIN` the same as `INNER JOIN`?**
Yes. In MySQL `JOIN` defaults to `INNER JOIN`.

**Q3. Difference between ON and USING?**
`ON` takes any condition and allows different column names. `USING (col)` needs the same column name in both tables and shows that column only once.

**Q4. Will a row with NULL in the join column appear in an INNER JOIN?**
No. `NULL = NULL` is not true (it is UNKNOWN), so the row has no match.

**Q5. Why do I get more rows than expected after a join?**
A one-to-many relationship repeats the "one" side for each match, or a missing join condition creates a cartesian product.

**Q6. Is the comma join slower than explicit JOIN?**
No, MySQL builds the same plan. Explicit JOIN is preferred for readability and safety.

## Quick recap

- INNER JOIN keeps only matching rows from both tables; `JOIN` = `INNER JOIN`.
- NULL keys never match, so such rows disappear.
- `USING (col)` is a shortcut when the column name is the same in both tables.
- Chain joins for 3+ tables: N tables need N-1 join conditions.
- One-to-many joins repeat rows; aggregate carefully to avoid inflated totals.
- Prefer explicit `JOIN ... ON` over comma joins to avoid accidental cartesian products.
- Always qualify column names with table aliases.
