# SELF, CROSS and NATURAL JOIN

A SELF JOIN joins a table to itself, a CROSS JOIN pairs every row with every row, and a NATURAL JOIN joins on same-named columns automatically.

## Why these three joins are special

Most joins connect two different tables through a key, like [INNER JOIN](02-inner-join.md) and [outer joins](03-outer-joins.md). These three are different:

| Join | Real-life analogy | What it does |
|---|---|---|
| SELF JOIN | An office register where the "reports to" column points to another person in the same register | Compares rows of one table with other rows of the same table |
| CROSS JOIN | A restaurant menu: every pizza size combined with every crust | Every row of A paired with every row of B (Cartesian product) |
| NATURAL JOIN | A clerk who matches two registers by "any column with the same heading" | Joins automatically on all columns with the same name |

## Sample data

We use the running example from the [joins overview](01-joins-overview.md).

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

`manager_id` is a foreign key that points back to `employees.emp_id` in the same table.

## SELF JOIN

There is no `SELF JOIN` keyword. You write a normal join and use the **same table twice with two different aliases**. Think of it as photocopying the register: one copy is "the employee", the other copy is "the manager".

### Employee and manager name

```sql
-- e = employee copy, m = manager copy
SELECT e.name AS employee, m.name AS manager
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;
```

| employee | manager |
|---|---|
| Priya | Aarav |
| Rohan | Aarav |
| Sneha | Aarav |
| Vikram | Rohan |
| Neha | Aarav |

Aarav is missing because his `manager_id` is NULL, so the INNER JOIN finds no match. Use a LEFT JOIN to keep the top boss.

```sql
-- keep employees who have no manager
SELECT e.name AS employee, COALESCE(m.name, 'No manager') AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;
```

| employee | manager |
|---|---|
| Aarav | No manager |
| Priya | Aarav |
| Rohan | Aarav |
| Sneha | Aarav |
| Vikram | Rohan |
| Neha | Aarav |

### Employees earning more than their manager

A classic interview question.

```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary > m.salary;
```

| employee | salary | manager | manager_salary |
|---|---|---|---|
| Vikram | 55000 | Rohan | 50000 |

### How many people report to each manager

```sql
SELECT m.name AS manager, COUNT(*) AS direct_reports
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
GROUP BY m.emp_id, m.name
ORDER BY direct_reports DESC;
```

| manager | direct_reports |
|---|---|
| Aarav | 4 |
| Rohan | 1 |

> **Tip:** Self joins are also used to compare rows of the same table, for example "pairs of employees in the same department": `ON a.dept_id = b.dept_id AND a.emp_id < b.emp_id`. The `<` avoids pairing a row with itself and avoids duplicate pairs (A,B) and (B,A).

```sql
SELECT a.name AS emp1, b.name AS emp2, a.dept_id
FROM employees a
JOIN employees b ON a.dept_id = b.dept_id AND a.emp_id < b.emp_id;
```

| emp1 | emp2 | dept_id |
|---|---|---|
| Aarav | Priya | 20 |
| Rohan | Vikram | 30 |

> **Note:** For deep hierarchies (manager of manager of manager...) a self join only goes one level per join. Use a recursive CTE instead, see [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md).

## CROSS JOIN

A CROSS JOIN returns the **Cartesian product**: every row of the first table combined with every row of the second. If A has m rows and B has n rows, the result has m x n rows. There is no `ON` condition.

Small example: a T-shirt shop with sizes and colours.

**sizes**: S, M, L  **colors**: Red, Blue

```sql
CREATE TABLE sizes  (size VARCHAR(5));
CREATE TABLE colors (color VARCHAR(10));
INSERT INTO sizes  VALUES ('S'), ('M'), ('L');
INSERT INTO colors VALUES ('Red'), ('Blue');

SELECT s.size, c.color
FROM sizes s
CROSS JOIN colors c
ORDER BY s.size, c.color;
```

| size | color |
|---|---|
| L | Blue |
| L | Red |
| M | Blue |
| M | Red |
| S | Blue |
| S | Red |

3 sizes x 2 colours = 6 product variants.

```sql
-- 6 employees x 4 departments
SELECT COUNT(*) AS total_rows
FROM employees CROSS JOIN departments;
```

| total_rows |
|---|
| 24 |

### Ways to write a cross join in MySQL

| Syntax | Result |
|---|---|
| `FROM a CROSS JOIN b` | Cartesian product (clearest) |
| `FROM a, b` (no WHERE) | Cartesian product (old comma style) |
| `FROM a JOIN b` (no ON) | In MySQL, `JOIN` without `ON` behaves like CROSS JOIN |

### Real use cases

- Generating all combinations: sizes x colours, dates x stores, students x subjects.
- Building a calendar/report grid, then LEFT JOIN the actual data so missing days show 0.
- Generating test data quickly.

> **Note:** A CROSS JOIN on two big tables explodes fast: 10,000 x 10,000 = 100 million rows. Most "accidental" cross joins come from a forgotten join condition in comma-style joins.

## NATURAL JOIN

A NATURAL JOIN joins two tables on **all columns that have the same name in both**, without you writing `ON` or `USING`. The common column appears only once in the output.

```sql
SELECT emp_id, name, dept_id, dept_name
FROM employees
NATURAL JOIN departments
ORDER BY emp_id;
```

| emp_id | name | dept_id | dept_name |
|---|---|---|---|
| 1 | Aarav | 20 | Engineering |
| 2 | Priya | 20 | Engineering |
| 3 | Rohan | 30 | Sales |
| 4 | Sneha | 10 | HR |
| 5 | Vikram | 30 | Sales |

Here the only common column is `dept_id`, so it equals `INNER JOIN departments USING (dept_id)`. Neha (no dept) and Marketing (no employees) are dropped, just like an inner join. MySQL also supports `NATURAL LEFT JOIN` and `NATURAL RIGHT JOIN`.

### Why NATURAL JOIN is risky

The join condition is decided by column names, not by you. Suppose someone later adds an audit column `created_at` to both tables, or a `name` column (department head's name) to `departments`:

```sql
ALTER TABLE departments ADD COLUMN name VARCHAR(50);

-- now silently joins ON dept_id AND name
SELECT * FROM employees NATURAL JOIN departments;
```

The same query now matches on `dept_id` **and** `name`, so it returns 0 rows (or wrong rows) with no error. Code that worked yesterday breaks today.

> **Interview tip:** Say "I avoid NATURAL JOIN in production because the join columns are implicit and can change when the schema changes. I prefer an explicit `ON` or `USING`."

## When to use which

| Situation | Use |
|---|---|
| Hierarchy inside one table (employee/manager, category/parent category) | SELF JOIN |
| Compare rows within the same table (pairs, duplicates, previous record) | SELF JOIN |
| Need every combination of two lists | CROSS JOIN |
| Build a grid to fill gaps in reports | CROSS JOIN + LEFT JOIN |
| Quick ad-hoc query where key names match and you understand both schemas | NATURAL JOIN (rarely) |
| Production code | Explicit `INNER/LEFT JOIN ... ON` |

## Common mistakes

- Forgetting aliases in a self join: `FROM employees JOIN employees` gives error 1066 "Not unique table/alias".
- Using INNER JOIN in the employee-manager query and losing the top boss (manager_id NULL).
- Pair queries with `a.emp_id <> b.emp_id` instead of `<`, which returns every pair twice.
- Writing `FROM a, b` and forgetting the WHERE condition, creating a huge accidental cross join.
- Trusting NATURAL JOIN when tables share extra columns like `name`, `status`, `created_at`.

## Interview questions

**Q1. What is a self join? Is there a SELF JOIN keyword?**
A join of a table with itself using two aliases. There is no keyword; you use INNER or LEFT JOIN with the same table twice.

**Q2. Find employees who earn more than their manager.**
`SELECT e.name FROM employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary;`

**Q3. If table A has 5 rows and B has 4, how many rows does A CROSS JOIN B return?**
5 x 4 = 20 rows.

**Q4. Difference between CROSS JOIN and INNER JOIN?**
CROSS JOIN has no condition and returns all combinations. INNER JOIN keeps only combinations that satisfy the ON condition (logically a cross join followed by a filter).

**Q5. What is a NATURAL JOIN and why is it discouraged?**
It joins automatically on all same-named columns. It is discouraged because adding a same-named column later silently changes the join condition.

## Quick recap

- SELF JOIN = same table twice with different aliases; perfect for employee-manager hierarchies.
- Use LEFT self join to keep rows with no parent (top boss).
- CROSS JOIN = Cartesian product, m x n rows, no ON clause.
- CROSS JOIN is useful for combinations and report grids, dangerous on big tables.
- NATURAL JOIN joins on all same-named columns and hides the common column duplicate.
- Prefer explicit `ON`/`USING` over NATURAL JOIN in real code.
