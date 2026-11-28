# Window Functions in MySQL

Window functions calculate values across a set of related rows while keeping every row. Learn OVER, PARTITION BY, ranking, LAG/LEAD, running totals and frames.

## What is a window function and why use it?

Think of a school result board. You want each student's marks **and** their rank in the class **and** the class average on the same line. `GROUP BY` cannot do this, because it squashes many rows into one. A window function looks at a "window" of rows around the current row, computes something, and **keeps every row**.

| | GROUP BY aggregate | Window function |
|---|---|---|
| Rows in output | one per group | same as input |
| Can show row details next to the aggregate | no | yes |
| Syntax | `SUM(x) ... GROUP BY g` | `SUM(x) OVER (PARTITION BY g)` |

Window functions arrived in **MySQL 8.0**.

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

## The OVER() clause

```
function_name(expr) OVER (
    [PARTITION BY col]     -- split rows into groups (windows)
    [ORDER BY col]         -- order rows inside each window
    [frame]                -- which rows around the current row to use
)
```

- `OVER ()` with nothing inside: the window is the whole result.
- `PARTITION BY`: like GROUP BY, but rows are not collapsed.
- `ORDER BY` inside OVER: needed for ranking, LAG/LEAD and running totals.

### Aggregates as window functions

```sql
SELECT name, dept_id, salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg,
       SUM(salary) OVER ()                     AS total_salary
FROM employees
ORDER BY dept_id, emp_id;
```

| name  | dept_id | salary | dept_avg   | total_salary |
|-------|---------|--------|------------|--------------|
| Asha  | 1       | 90000  | 75000.0000 | 405000       |
| Ravi  | 1       | 60000  | 75000.0000 | 405000       |
| Neha  | 2       | 75000  | 62500.0000 | 405000       |
| Karan | 2       | 50000  | 62500.0000 | 405000       |
| Priya | 3       | 65000  | 65000.0000 | 405000       |
| Arjun | 3       | 65000  | 65000.0000 | 405000       |

## Ranking functions: ROW_NUMBER, RANK, DENSE_RANK

```sql
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC, emp_id) AS row_num,
       RANK()       OVER (ORDER BY salary DESC)         AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC)         AS dense_rnk
FROM employees
ORDER BY salary DESC, emp_id;
```

| name  | salary | row_num | rnk | dense_rnk |
|-------|--------|---------|-----|-----------|
| Asha  | 90000  | 1       | 1   | 1         |
| Neha  | 75000  | 2       | 2   | 2         |
| Priya | 65000  | 3       | 3   | 3         |
| Arjun | 65000  | 4       | 3   | 3         |
| Ravi  | 60000  | 5       | 5   | 4         |
| Karan | 50000  | 6       | 6   | 5         |

| Function | Ties get | Gaps after ties | Use when |
|---|---|---|---|
| `ROW_NUMBER()` | different numbers | no | you need exactly one row per position (dedupe, pagination) |
| `RANK()` | same number | yes (1, 2, 3, 3, 5) | sports-style ranking |
| `DENSE_RANK()` | same number | no (1, 2, 3, 3, 4) | "Nth highest distinct value" |

> **Interview tip:** Remember with marks: two students tie for 3rd. RANK says the next is 5th (a gap). DENSE_RANK says the next is 4th (no gap). ROW_NUMBER just counts 1, 2, 3, 4...

### Ranking inside groups with PARTITION BY

```sql
SELECT name, dept_id, salary,
       RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dept_rank
FROM employees
ORDER BY dept_id, dept_rank;
```

| name  | dept_id | salary | dept_rank |
|-------|---------|--------|-----------|
| Asha  | 1       | 90000  | 1         |
| Ravi  | 1       | 60000  | 2         |
| Neha  | 2       | 75000  | 1         |
| Karan | 2       | 50000  | 2         |
| Priya | 3       | 65000  | 1         |
| Arjun | 3       | 65000  | 1         |

The rank restarts at 1 for every department.

### NTILE(n): split into buckets

`NTILE(3)` divides rows into 3 nearly equal groups (useful for quartiles, top/middle/bottom bands).

```sql
SELECT name, salary,
       NTILE(3) OVER (ORDER BY salary DESC, emp_id) AS band
FROM employees;
```

| name  | salary | band |
|-------|--------|------|
| Asha  | 90000  | 1    |
| Neha  | 75000  | 1    |
| Priya | 65000  | 2    |
| Arjun | 65000  | 2    |
| Ravi  | 60000  | 3    |
| Karan | 50000  | 3    |

## LAG and LEAD: look at previous / next rows

`monthly_sales`

| sale_month | revenue |
|------------|---------|
| 2024-01    | 1000    |
| 2024-02    | 1500    |
| 2024-03    | 1200    |
| 2024-04    | 1800    |
| 2024-05    | 2100    |

```sql
SELECT sale_month, revenue,
       LAG(revenue)  OVER (ORDER BY sale_month) AS prev_month,
       LEAD(revenue) OVER (ORDER BY sale_month) AS next_month,
       revenue - LAG(revenue) OVER (ORDER BY sale_month) AS change_amt
FROM monthly_sales;
```

| sale_month | revenue | prev_month | next_month | change_amt |
|------------|---------|------------|------------|------------|
| 2024-01    | 1000    | NULL       | 1500       | NULL       |
| 2024-02    | 1500    | 1000       | 1200       | 500        |
| 2024-03    | 1200    | 1500       | 1800       | -300       |
| 2024-04    | 1800    | 1200       | 2100       | 600        |
| 2024-05    | 2100    | 1800       | NULL       | 300        |

`LAG(col, n, default)` looks n rows back (default 1); e.g. `LAG(revenue, 1, 0)` returns 0 instead of NULL.

## FIRST_VALUE and LAST_VALUE

Top earner's name in each department, shown on every row:

```sql
SELECT name, dept_id, salary,
       FIRST_VALUE(name) OVER (PARTITION BY dept_id
                               ORDER BY salary DESC, emp_id) AS top_earner
FROM employees
ORDER BY dept_id, salary DESC;
```

| name  | dept_id | salary | top_earner |
|-------|---------|--------|------------|
| Asha  | 1       | 90000  | Asha       |
| Ravi  | 1       | 60000  | Asha       |
| Neha  | 2       | 75000  | Neha       |
| Karan | 2       | 50000  | Neha       |
| Priya | 3       | 65000  | Priya      |
| Arjun | 3       | 65000  | Priya      |

> **Note:** `LAST_VALUE` surprises many people. With `ORDER BY`, the default frame ends at the **current row**, so LAST_VALUE returns the current row itself. Add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` to get the real last value.

## Running totals, moving averages and frames

A **frame** says which rows around the current row are used.

| Frame keyword | Meaning |
|---|---|
| `UNBOUNDED PRECEDING` | first row of the partition |
| `n PRECEDING` | n rows before current |
| `CURRENT ROW` | the current row |
| `n FOLLOWING` | n rows after current |
| `UNBOUNDED FOLLOWING` | last row of the partition |

```sql
SELECT sale_month, revenue,
       SUM(revenue) OVER (ORDER BY sale_month
                          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(revenue) OVER (ORDER BY sale_month
                          ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg_3
FROM monthly_sales;
```

| sale_month | revenue | running_total | moving_avg_3 |
|------------|---------|---------------|--------------|
| 2024-01    | 1000    | 1000          | 1000.0000    |
| 2024-02    | 1500    | 2500          | 1250.0000    |
| 2024-03    | 1200    | 3700          | 1233.3333    |
| 2024-04    | 1800    | 5500          | 1500.0000    |
| 2024-05    | 2100    | 7600          | 1700.0000    |

| | ROWS | RANGE |
|---|---|---|
| Counts by | physical rows | values of the ORDER BY column |
| Ties (equal values) | treated as separate rows | treated as one group (peers) |
| Default when ORDER BY is present | no | yes: `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` |

> **Tip:** With the default RANGE frame, rows with the same ORDER BY value get the **same** running total. Write `ROWS ...` explicitly when you want a strict row-by-row total.

## Classic interview problems

### 1. Nth highest salary

Third highest distinct salary using DENSE_RANK:

```sql
WITH ranked AS (
    SELECT name, salary,
           DENSE_RANK() OVER (ORDER BY salary DESC) AS dr
    FROM employees
)
SELECT name, salary FROM ranked WHERE dr = 3;
```

| name  | salary |
|-------|--------|
| Priya | 65000  |
| Arjun | 65000  |

Without window functions:

```sql
SELECT DISTINCT salary FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 2;
```

| salary |
|--------|
| 65000  |

### 2. Top-N per group

Highest earner(s) in each department (ties included):

```sql
SELECT name, dept_id, salary
FROM (SELECT name, dept_id, salary,
             DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
      FROM employees) t
WHERE dr = 1
ORDER BY dept_id;
```

| name  | dept_id | salary |
|-------|---------|--------|
| Asha  | 1       | 90000  |
| Neha  | 2       | 75000  |
| Priya | 3       | 65000  |
| Arjun | 3       | 65000  |

Use `ROW_NUMBER()` instead if you need exactly one row per department, and `dr <= N` for top N.

### 3. Remove duplicates

`student_emails`

| id | email   |
|----|---------|
| 1  | a@x.com |
| 2  | b@x.com |
| 3  | a@x.com |
| 4  | c@x.com |
| 5  | b@x.com |

Find duplicates (keep the lowest id):

```sql
SELECT id, email
FROM (SELECT id, email,
             ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
      FROM student_emails) t
WHERE rn > 1;
```

| id | email   |
|----|---------|
| 3  | a@x.com |
| 5  | b@x.com |

Delete them:

```sql
DELETE s
FROM student_emails s
JOIN (SELECT id,
             ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
      FROM student_emails) d ON d.id = s.id
WHERE d.rn > 1;

SELECT * FROM student_emails;
```

| id | email   |
|----|---------|
| 1  | a@x.com |
| 2  | b@x.com |
| 4  | c@x.com |

## Common mistakes

- Using a window function in `WHERE` or `HAVING` (not allowed). Compute it in a subquery or CTE, then filter outside.
- Forgetting `ORDER BY` inside OVER for ROW_NUMBER, RANK, LAG, LEAD.
- Using RANK when the question asks for "Nth highest distinct salary" (use DENSE_RANK).
- Expecting LAST_VALUE to return the partition's last row with the default frame.
- Relying on ROW_NUMBER with ties but no tie-breaker column, giving unpredictable results.
- Forgetting the outer `ORDER BY`; window ORDER BY does not sort the final output.

## Interview questions

**Q1. Difference between ROW_NUMBER, RANK and DENSE_RANK?**
ROW_NUMBER gives unique numbers; RANK gives ties the same number and leaves gaps; DENSE_RANK gives ties the same number without gaps.

**Q2. GROUP BY vs PARTITION BY?**
GROUP BY collapses rows into one per group; PARTITION BY groups rows for the window calculation but keeps every row.

**Q3. How do you find the 2nd highest salary?**
`DENSE_RANK() OVER (ORDER BY salary DESC)` in a CTE and filter `= 2`, or `SELECT DISTINCT salary ... ORDER BY salary DESC LIMIT 1 OFFSET 1`.

**Q4. What do LAG and LEAD do?**
They return a value from a previous (LAG) or next (LEAD) row in the window, useful for month-over-month changes.

**Q5. How do you calculate a running total?**
`SUM(amount) OVER (ORDER BY date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`.

**Q6. Can window functions be used in WHERE?**
No. They are evaluated after WHERE, GROUP BY and HAVING; wrap the query and filter outside.

## Quick recap

- Window functions compute over related rows but keep every row (MySQL 8+).
- `OVER (PARTITION BY ... ORDER BY ... frame)` defines the window.
- ROW_NUMBER = unique, RANK = ties with gaps, DENSE_RANK = ties without gaps.
- NTILE makes buckets; LAG/LEAD look back/forward; FIRST_VALUE picks the first in the window.
- Frames (`ROWS BETWEEN ...`) power running totals and moving averages.
- Classic uses: Nth highest salary, top-N per group, removing duplicates.
- Filter on window results only in an outer query or CTE.
