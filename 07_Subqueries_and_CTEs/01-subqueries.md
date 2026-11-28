# Subqueries in MySQL

A subquery is a query written inside another query. Learn where subqueries can appear, their types, EXISTS, and when a JOIN is the better choice.

## What is a subquery and why use it?

Imagine you ask a school clerk: "Give me the names of students who scored more than the class average." The clerk first calculates the average, then uses that number to filter the register. That is exactly a subquery: an **inner query** whose answer is used by an **outer query**.

```
SELECT ...            <- outer (main) query
FROM ...
WHERE col > ( SELECT AVG(col) FROM ... )   <- inner query (subquery)
```

- The subquery is always written inside parentheses `( )`.
- In a normal (non-correlated) subquery, the inner query runs first, then the outer query uses its result.
- Subqueries are also called **inner queries** or **nested queries**.

### Sample data used in this note

`employees`

| emp_id | name  | dept_id | salary | manager_id | hire_date  |
|--------|-------|---------|--------|------------|------------|
| 1      | Asha  | 1       | 90000  | NULL       | 2018-01-10 |
| 2      | Ravi  | 1       | 60000  | 1          | 2019-03-15 |
| 3      | Neha  | 2       | 75000  | 1          | 2020-07-01 |
| 4      | Karan | 2       | 50000  | 3          | 2021-02-20 |
| 5      | Priya | 3       | 65000  | 1          | 2021-06-11 |
| 6      | Arjun | 3       | 65000  | 5          | 2022-09-05 |

`departments`

| dept_id | dept_name   |
|---------|-------------|
| 1       | Engineering |
| 2       | Sales       |
| 3       | HR          |
| 4       | Marketing   |

The company-wide average salary is 405000 / 6 = 67500.

## Where can a subquery appear?

| Place | What it returns | Example use |
|---|---|---|
| `WHERE` | a value or a list | filter rows by a computed value |
| `SELECT` list | exactly one value (scalar) | show a computed column |
| `FROM` (derived table) | a whole table | aggregate first, then filter/join |
| `HAVING` | a value | filter groups by a computed value |

### 1. Subquery in WHERE

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

| name | salary |
|------|--------|
| Asha | 90000  |
| Neha | 75000  |

### 2. Subquery in SELECT (scalar subquery)

```sql
SELECT name,
       salary,
       (SELECT AVG(salary) FROM employees) AS company_avg
FROM employees
WHERE dept_id = 1;
```

| name | salary | company_avg |
|------|--------|-------------|
| Asha | 90000  | 67500.0000  |
| Ravi | 60000  | 67500.0000  |

### 3. Subquery in FROM (derived table)

A subquery in `FROM` produces a temporary result set called a **derived table**. In MySQL it **must have an alias**.

```sql
SELECT d.dept_id, d.avg_sal
FROM (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
) AS d
WHERE d.avg_sal > 63000;
```

| dept_id | avg_sal    |
|---------|------------|
| 1       | 75000.0000 |
| 3       | 65000.0000 |

### 4. Subquery in HAVING

```sql
SELECT dept_id, AVG(salary) AS avg_sal
FROM employees
GROUP BY dept_id
HAVING AVG(salary) > (SELECT AVG(salary) FROM employees);
```

| dept_id | avg_sal    |
|---------|------------|
| 1       | 75000.0000 |

> **Note:** You cannot use an aggregate directly in `WHERE` (`WHERE salary > AVG(salary)` is an error). Wrapping the aggregate in a subquery solves it. See [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md).

## Types of subqueries

| Type | Returns | Operators used |
|---|---|---|
| Scalar / single-row | 1 row, 1 column | `=`, `>`, `<`, `>=`, `<=`, `<>` |
| Multi-row | many rows, 1 column | `IN`, `NOT IN`, `ANY`, `SOME`, `ALL` |
| Multi-column (row) | 1+ rows, many columns | `(a, b) = (...)`, `(a, b) IN (...)` |
| Table subquery | full table | used in `FROM` as a derived table |
| Correlated | depends on outer row | see [Correlated subqueries](02-correlated-subqueries.md) |

### Scalar (single-row) subquery

Must return exactly one value. If it returns more than one row you get `ERROR 1242 (21000): Subquery returns more than 1 row`.

```sql
SELECT name FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);
```

| name |
|------|
| Asha |

### Multi-row subquery with IN

```sql
SELECT name
FROM employees
WHERE dept_id IN (SELECT dept_id FROM departments
                  WHERE dept_name IN ('Engineering', 'HR'));
```

| name  |
|-------|
| Asha  |
| Ravi  |
| Priya |
| Arjun |

### ANY and ALL

- `> ANY (list)` means greater than **at least one** value, i.e. greater than the minimum.
- `> ALL (list)` means greater than **every** value, i.e. greater than the maximum.
- `= ANY` is the same as `IN`; `<> ALL` is the same as `NOT IN`.

Sales (dept 2) salaries are 75000 and 50000.

```sql
SELECT name, salary FROM employees
WHERE dept_id <> 2
  AND salary > ANY (SELECT salary FROM employees WHERE dept_id = 2);
```

| name  | salary |
|-------|--------|
| Asha  | 90000  |
| Ravi  | 60000  |
| Priya | 65000  |
| Arjun | 65000  |

```sql
SELECT name, salary FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 2);
```

| name | salary |
|------|--------|
| Asha | 90000  |

### Multi-column (row) subquery

Compare a pair of columns at once. Highest-paid employee(s) in every department:

```sql
SELECT name, dept_id, salary
FROM employees
WHERE (dept_id, salary) IN (SELECT dept_id, MAX(salary)
                            FROM employees
                            GROUP BY dept_id);
```

| name  | dept_id | salary |
|-------|---------|--------|
| Asha  | 1       | 90000  |
| Neha  | 2       | 75000  |
| Priya | 3       | 65000  |
| Arjun | 3       | 65000  |

### Nested subqueries

A subquery can contain another subquery. Who earns the second highest salary?

```sql
SELECT name, salary
FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees
                WHERE salary < (SELECT MAX(salary) FROM employees));
```

| name | salary |
|------|--------|
| Neha | 75000  |

Read nested queries from the innermost one outwards: max = 90000, then max below 90000 = 75000, then who earns 75000.

## EXISTS and NOT EXISTS

`EXISTS` returns TRUE as soon as the subquery finds **at least one row**. It does not care what columns are selected, so `SELECT 1` is common.

Departments that have at least one employee:

```sql
SELECT dept_name
FROM departments d
WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
```

| dept_name   |
|-------------|
| Engineering |
| Sales       |
| HR          |

Departments with no employees:

```sql
SELECT dept_name
FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
```

| dept_name |
|-----------|
| Marketing |

> **Tip:** Prefer `NOT EXISTS` over `NOT IN` when the subquery column can contain NULL. If the list has even one NULL, `x NOT IN (...)` is never TRUE and returns zero rows.

| | IN | EXISTS |
|---|---|---|
| Checks | value is in a list | at least one row exists |
| NULL in subquery | `NOT IN` breaks | `NOT EXISTS` is safe |
| Stops early | builds the list | stops at first match |
| Typical form | non-correlated | correlated |

## Subquery vs JOIN

Many subqueries can be rewritten as a [JOIN](../06_Joins_and_Set_Operations/01-joins-overview.md). The same "employees in Engineering or HR" as a join:

```sql
SELECT e.name
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
WHERE d.dept_name IN ('Engineering', 'HR');
```

| name  |
|-------|
| Asha  |
| Ravi  |
| Priya |
| Arjun |

| Point | Subquery | JOIN |
|---|---|---|
| Readability | reads like a question, step by step | compact for combining tables |
| Columns from both tables | no (only outer table columns) | yes |
| Performance | MySQL 8 often converts `IN`/`EXISTS` to semi-joins; correlated ones can be slow | usually well optimised with indexes |
| Best for | aggregate comparisons, existence checks, "not in" | showing data from several tables |

**When to use which**

- Need columns from both tables in the output? Use a JOIN.
- Comparing with an aggregate (average, max)? Use a subquery.
- Checking "has / has not" relationships? Use `EXISTS` / `NOT EXISTS` (or a LEFT JOIN ... IS NULL).
- Unsure about speed? Write both and compare with `EXPLAIN` (see [Indexes](../08_Database_Objects/02-indexes.md)).

## Common mistakes

- Using `=` with a subquery that returns several rows (error 1242). Use `IN` or make it return one row.
- Forgetting the alias on a derived table: `ERROR 1248: Every derived table must have its own alias`.
- Using `NOT IN` when the subquery can return NULL, which silently returns no rows.
- Putting `ORDER BY` inside a subquery and expecting the outer result to be sorted. Sort in the outer query.
- Writing a subquery where a simple JOIN is clearer and faster.

## Interview questions

**Q1. What is a subquery?**
A query nested inside another query (in SELECT, FROM, WHERE or HAVING). Its result is used by the outer query.

**Q2. Difference between a scalar and a multi-row subquery?**
A scalar subquery returns one value and works with `=`, `>` etc. A multi-row subquery returns a list and needs `IN`, `ANY` or `ALL`.

**Q3. What is the difference between `> ANY` and `> ALL`?**
`> ANY` means greater than the smallest value in the list; `> ALL` means greater than the largest.

**Q4. IN vs EXISTS?**
`IN` compares a value against a list; `EXISTS` only checks whether any row is returned and stops at the first match. `NOT EXISTS` is NULL-safe, `NOT IN` is not.

**Q5. What is a derived table?**
A subquery in the `FROM` clause that acts like a temporary table. MySQL requires it to have an alias.

## Quick recap

- A subquery is a query inside parentheses inside another query.
- It can appear in `SELECT`, `FROM` (derived table), `WHERE` and `HAVING`.
- Scalar subqueries return one value; multi-row ones need `IN`, `ANY`, `ALL`.
- Row subqueries compare several columns at once: `(a, b) IN (...)`.
- `EXISTS` checks for at least one row; prefer `NOT EXISTS` over `NOT IN` when NULLs are possible.
- Use JOINs to show columns from many tables, subqueries for aggregate comparisons and existence checks.
