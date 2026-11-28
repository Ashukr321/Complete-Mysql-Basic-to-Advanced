# Common Table Expressions (CTE)

A CTE is a named, temporary result set defined with WITH that lives only for one query. Learn simple, multiple and recursive CTEs in MySQL 8.

## What is a CTE and why use it?

When you solve a long maths problem, you write intermediate answers on rough paper and give them names: "Step A = total marks, Step B = average". A CTE is that rough paper for SQL. You calculate a step, **give it a name**, and then use that name in the main query as if it were a table.

```
WITH step_name AS (
    SELECT ...          -- any query
)
SELECT ... FROM step_name;
```

Why developers love CTEs:

- **Readability**: a long nested query becomes top-to-bottom steps.
- **Reuse**: the same CTE can be referenced more than once in the query.
- **Recursion**: only a CTE can call itself (hierarchies, series).

CTEs were added in **MySQL 8.0**. They do not exist in MySQL 5.7.

### Sample data

`employees`

| emp_id | name  | dept_id | salary | manager_id |
|--------|-------|---------|--------|------------|
| 1      | Asha  | 1       | 90000  | NULL       |
| 2      | Ravi  | 1       | 60000  | 1          |
| 3      | Neha  | 2       | 75000  | 1          |
| 4      | Karan | 2       | 50000  | 3          |
| 5      | Priya | 3       | 65000  | 1          |
| 6      | Arjun | 3       | 65000  | 5          |

`departments`: 1 Engineering, 2 Sales, 3 HR, 4 Marketing.

## A simple CTE

Employees earning more than their department average (compare with the [correlated subquery](02-correlated-subqueries.md) version):

```sql
WITH dept_avg AS (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
)
SELECT e.name, e.salary, d.avg_sal
FROM employees e
JOIN dept_avg d ON d.dept_id = e.dept_id
WHERE e.salary > d.avg_sal;
```

| name | salary | avg_sal    |
|------|--------|------------|
| Asha | 90000  | 75000.0000 |
| Neha | 75000  | 62500.0000 |

## Multiple CTEs

Separate CTEs with commas and write `WITH` only once. A later CTE can use an earlier one.

```sql
WITH dept_avg AS (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
),
company AS (
    SELECT AVG(salary) AS c_avg FROM employees
),
rich_depts AS (
    SELECT d.dept_id, d.avg_sal
    FROM dept_avg d CROSS JOIN company c
    WHERE d.avg_sal > c.c_avg
)
SELECT dp.dept_name, r.avg_sal
FROM rich_depts r
JOIN departments dp ON dp.dept_id = r.dept_id;
```

| dept_name   | avg_sal    |
|-------------|------------|
| Engineering | 75000.0000 |

> **Tip:** Name CTEs like steps in a recipe (`dept_avg`, `rich_depts`). Anyone reading the query understands the logic without comments.

## CTE vs subquery vs view vs temporary table

| Feature | CTE | Derived table (subquery) | View | Temporary table |
|---|---|---|---|---|
| Lifetime | one statement | one statement | permanent (until dropped) | current session |
| Has a name | yes | alias only | yes | yes |
| Reuse in same query | yes, many times | no, must repeat | yes | yes |
| Reuse across queries | no | no | yes | yes, in same session |
| Recursion | yes (`WITH RECURSIVE`) | no | no | no |
| Stored on disk | no | no | only the definition | yes (data, temporarily) |
| Can be indexed | no | no | no | yes |
| Best for | readable multi-step logic | quick one-off filter | reusable logic, security | big intermediate results used many times |

See [Views](../08_Database_Objects/01-views.md) for more on views.

## Recursive CTEs

A recursive CTE refers to itself. It always has two parts joined by `UNION ALL`:

1. **Anchor member**: the starting rows (runs once).
2. **Recursive member**: uses the CTE's previous rows to produce new rows. It repeats until it produces no new rows.

```
WITH RECURSIVE cte AS (
    anchor query              -- start
    UNION ALL
    recursive query FROM cte  -- next step, needs a stop condition
)
SELECT * FROM cte;
```

### Example 1: number series

```sql
WITH RECURSIVE nums AS (
    SELECT 1 AS n                         -- anchor
    UNION ALL
    SELECT n + 1 FROM nums WHERE n < 5    -- recursive, stops at 5
)
SELECT n FROM nums;
```

| n |
|---|
| 1 |
| 2 |
| 3 |
| 4 |
| 5 |

How it runs: anchor gives 1; then 2 from 1; 3 from 2; ...; when n = 5 the condition `n < 5` fails, no new row, recursion stops.

### Example 2: employee hierarchy (org chart)

`manager_id` points to another employee. Start with the boss (manager_id IS NULL) and walk down.

```sql
WITH RECURSIVE org AS (
    SELECT emp_id, name, manager_id, 1 AS level,
           CAST(name AS CHAR(200)) AS path
    FROM employees
    WHERE manager_id IS NULL
    UNION ALL
    SELECT e.emp_id, e.name, e.manager_id, o.level + 1,
           CONCAT(o.path, ' > ', e.name)
    FROM employees e
    JOIN org o ON e.manager_id = o.emp_id
)
SELECT emp_id, name, level, path
FROM org
ORDER BY path;
```

| emp_id | name  | level | path                 |
|--------|-------|-------|----------------------|
| 1      | Asha  | 1     | Asha                 |
| 3      | Neha  | 2     | Asha > Neha          |
| 4      | Karan | 3     | Asha > Neha > Karan  |
| 5      | Priya | 2     | Asha > Priya         |
| 6      | Arjun | 3     | Asha > Priya > Arjun |
| 2      | Ravi  | 2     | Asha > Ravi          |

> **Note:** The column types of a recursive CTE are decided by the **anchor** part. Without `CAST(name AS CHAR(200))`, the `path` column would be only as wide as the longest name, and longer paths would fail with "Data too long" in strict mode.

### Example 3: date series (fill missing days)

`daily_sales`

| sale_date  | amount |
|------------|--------|
| 2024-01-01 | 500    |
| 2024-01-03 | 700    |
| 2024-01-04 | 200    |

A report must show every day, even days with no sales:

```sql
WITH RECURSIVE dates AS (
    SELECT DATE('2024-01-01') AS d
    UNION ALL
    SELECT d + INTERVAL 1 DAY FROM dates WHERE d < '2024-01-05'
)
SELECT dates.d AS sale_date, COALESCE(s.amount, 0) AS amount
FROM dates
LEFT JOIN daily_sales s ON s.sale_date = dates.d
ORDER BY dates.d;
```

| sale_date  | amount |
|------------|--------|
| 2024-01-01 | 500    |
| 2024-01-02 | 0      |
| 2024-01-03 | 700    |
| 2024-01-04 | 200    |
| 2024-01-05 | 0      |

### Rules for the recursive member

- It must reference the CTE exactly once, in its `FROM` clause (not inside a subquery).
- It cannot use aggregate functions, window functions, `GROUP BY`, `ORDER BY` or `DISTINCT`.
- It must have a stop condition, otherwise it loops until the recursion limit.

## Recursion limit: cte_max_recursion_depth

To protect the server from infinite loops, MySQL stops a recursive CTE after **1000** iterations by default.

```sql
WITH RECURSIVE nums AS (
    SELECT 1 AS n
    UNION ALL
    SELECT n + 1 FROM nums WHERE n < 5000
)
SELECT COUNT(*) FROM nums;
```

```
ERROR 3636 (HY000): Recursive query aborted after 1001 iterations.
Try increasing @@cte_max_recursion_depth to a larger value.
```

Increase it for your session when you really need more:

```sql
SET SESSION cte_max_recursion_depth = 10000;
```

After that, the same query returns:

| COUNT(*) |
|----------|
| 5000     |

> **Tip:** `max_execution_time` (in milliseconds) is another safety net that limits how long a SELECT can run.

## Common mistakes

- Using CTEs on MySQL 5.7 (syntax error); they need MySQL 8.0+.
- Writing `WITH` before every CTE instead of separating them with commas.
- Forgetting the `RECURSIVE` keyword for a self-referencing CTE.
- No stop condition, causing error 3636.
- Not casting string columns in the anchor, so recursive values get truncated or fail.
- Expecting a CTE to persist for the next query; it disappears after the statement.

## Interview questions

**Q1. What is a CTE?**
A named temporary result set defined with `WITH` that exists only for the duration of one statement.

**Q2. CTE vs derived table?**
Both are temporary, but a CTE has a name, can be referenced multiple times in the same query, can build on other CTEs, and can be recursive.

**Q3. CTE vs view?**
A view is a stored object reusable by any query; a CTE lives only inside one statement.

**Q4. Explain the parts of a recursive CTE.**
An anchor member that gives starting rows, and a recursive member joined by `UNION ALL` that references the CTE and repeats until no new rows appear.

**Q5. How do you print 1 to 10 without a table?**
`WITH RECURSIVE n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT x FROM n;`

**Q6. What is cte_max_recursion_depth?**
A system variable (default 1000) that limits recursion iterations; exceeding it raises error 3636.

## Quick recap

- `WITH name AS (query)` creates a temporary named result for one statement.
- Multiple CTEs: one `WITH`, separated by commas; later ones can use earlier ones.
- CTEs improve readability and can be referenced more than once.
- `WITH RECURSIVE` = anchor + `UNION ALL` + recursive member with a stop condition.
- Classic recursive uses: number series, org charts, date series.
- Default recursion limit is 1000 (`cte_max_recursion_depth`).
