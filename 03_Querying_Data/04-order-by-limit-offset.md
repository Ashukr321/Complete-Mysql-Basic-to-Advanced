# ORDER BY, LIMIT and OFFSET

ORDER BY sorts query results and LIMIT/OFFSET return only a slice. Learn multi-column sorting, top-N queries and fast pagination with keyset (seek).

## Why sorting and limiting matter

On Flipkart you click "Price: High to Low" and see 24 products per page. Two things happen: the list is **sorted** (`ORDER BY`) and only one **page** is shown (`LIMIT` / `OFFSET`).

> **Note:** Without `ORDER BY`, SQL does **not** guarantee any order. Rows often come back in primary key order, but you must never rely on it.

Our `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## ORDER BY basics

`ASC` (ascending, default) or `DESC` (descending).

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC;
```

| name | salary |
|---|---|
| Sneha | 90000.00 |
| Priya | 75000.00 |
| Amit | 60000.00 |
| Neha | 55000.00 |
| Rahul | 50000.00 |
| Vikram | 45000.00 |

## Sorting by multiple columns

MySQL sorts by the first column; the second column only breaks ties in the first, and so on. Each column has its own direction.

```sql
-- Department ascending, then highest salary first inside each department
SELECT name, dept_id, salary
FROM employees
ORDER BY dept_id ASC, salary DESC;
```

| name | dept_id | salary |
|---|---|---|
| Neha | NULL | 55000.00 |
| Amit | 10 | 60000.00 |
| Rahul | 10 | 50000.00 |
| Priya | 20 | 75000.00 |
| Vikram | 20 | 45000.00 |
| Sneha | 30 | 90000.00 |

> **Note:** In MySQL, NULL is treated as the smallest value: it comes **first** in ASC and **last** in DESC. See [NULL handling](05-null-handling.md) for how to change this.

> **Tip:** `ORDER BY dept_id, salary DESC` means dept_id ASC. `DESC` applies only to the column right before it.

## Ordering by expression, alias or function

```sql
-- By an alias (allowed, ORDER BY runs after SELECT)
SELECT name, salary * 12 AS yearly
FROM employees
ORDER BY yearly DESC
LIMIT 2;
```

| name | yearly |
|---|---|
| Sneha | 1080000.00 |
| Priya | 900000.00 |

```sql
-- By a function: shortest names first, then alphabetically
SELECT name
FROM employees
ORDER BY LENGTH(name), name;
```

| name |
|---|
| Amit |
| Neha |
| Priya |
| Rahul |
| Sneha |
| Vikram |

```sql
-- Custom order: HR (30) first, then Engineering (10), then Sales (20)
SELECT name, dept_id
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY FIELD(dept_id, 30, 10, 20), name;
```

| name | dept_id |
|---|---|
| Sneha | 30 |
| Amit | 10 |
| Rahul | 10 |
| Priya | 20 |
| Vikram | 20 |

You can also write `ORDER BY 2` (column position), but avoid it: it breaks silently when someone changes the SELECT list.

## LIMIT and OFFSET

| Syntax | Meaning |
|---|---|
| `LIMIT n` | first n rows |
| `LIMIT n OFFSET m` | skip m rows, then return n |
| `LIMIT m, n` | same as above (note: offset comes first!) |

```sql
-- Top 3 earners
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 3;
```

| name | salary |
|---|---|
| Sneha | 90000.00 |
| Priya | 75000.00 |
| Amit | 60000.00 |

```sql
-- Skip 2, take 2 (same as LIMIT 2, 2)
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 2 OFFSET 2;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Neha | 55000.00 |

## Top-N and Nth-highest queries

The famous interview question: **find the second highest salary.**

```sql
-- DISTINCT handles ties (two people with the top salary)
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
```

| salary |
|---|
| 75000.00 |

For the Nth highest use `OFFSET N-1`. Other approaches: a subquery (`WHERE salary < (SELECT MAX(salary) ...)`) or `DENSE_RANK()` (see [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md)), which also solves **top-N per group**, e.g. top 2 earners in each department.

> **Note:** MySQL does not allow `LIMIT` inside an `IN (subquery)`. Wrap it in a derived table or use a window function.

## Pagination: OFFSET vs keyset (seek)

### OFFSET pagination

Page `p` with `size` rows: `LIMIT size OFFSET (p - 1) * size`.

```sql
-- Page 2, 3 rows per page
SELECT emp_id, name FROM employees
ORDER BY emp_id
LIMIT 3 OFFSET 3;
```

| emp_id | name |
|---|---|
| 4 | Sneha |
| 5 | Vikram |
| 6 | Neha |

Simple, but has two problems:

1. **Slow on deep pages:** `LIMIT 20 OFFSET 1000000` makes MySQL read and throw away one million rows.
2. **Unstable:** if a row is inserted or deleted while the user is paging, rows shift and the user sees duplicates or misses rows.

### Keyset (seek) pagination

Remember the last value the user saw and continue **after** it. With an index, MySQL jumps straight there.

```sql
-- Page 1
SELECT emp_id, name FROM employees
ORDER BY emp_id
LIMIT 3;
-- last emp_id seen = 3

-- Next page: seek past the last key
SELECT emp_id, name FROM employees
WHERE emp_id > 3
ORDER BY emp_id
LIMIT 3;
```

| emp_id | name |
|---|---|
| 4 | Sneha |
| 5 | Vikram |
| 6 | Neha |

When sorting by a non-unique column, add a unique tie-breaker and compare both:

```sql
-- Sorted by salary DESC, emp_id DESC; last row seen: salary 60000, emp_id 1
SELECT emp_id, name, salary FROM employees
WHERE (salary, emp_id) < (60000, 1)
ORDER BY salary DESC, emp_id DESC
LIMIT 3;
```

| emp_id | name | salary |
|---|---|---|
| 6 | Neha | 55000.00 |
| 3 | Rahul | 50000.00 |
| 5 | Vikram | 45000.00 |

| | OFFSET pagination | Keyset pagination |
|---|---|---|
| Speed on deep pages | Gets slower (scans skipped rows) | Constant (index seek) |
| Jump to page 57 | Easy | Not possible directly |
| Stable under inserts | No | Yes |
| Best for | Admin tables, small data | Infinite scroll, feeds, APIs |

## Common mistakes

- Expecting a fixed order without `ORDER BY`.
- Using LIMIT without ORDER BY for "top N" (you get random N).
- Sorting by a non-unique column only, so pages overlap or rows jump between pages; add a unique tie-breaker like the primary key.
- Mixing up `LIMIT 5, 10` (offset 5, count 10) with `LIMIT 5 OFFSET 10`.
- Forgetting DISTINCT in Nth-highest queries when salaries repeat.
- Using huge OFFSETs on big tables.

## Interview questions

**Q1. What is the default sort order?**
ASC. NULLs come first in ASC and last in DESC in MySQL.

**Q2. How do you find the 3rd highest salary?**
`SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 2;` or use `DENSE_RANK()`.

**Q3. What does `LIMIT 10, 5` mean?**
Skip 10 rows, return the next 5. It equals `LIMIT 5 OFFSET 10`.

**Q4. Why is OFFSET pagination slow for large offsets?**
MySQL must read all skipped rows before returning the page. Keyset pagination seeks directly using an index.

**Q5. Can ORDER BY use a column that is not in the SELECT list?**
Yes (unless the query uses DISTINCT or GROUP BY in a way that makes it ambiguous).

## Quick recap

- No `ORDER BY` means no guaranteed order.
- Each ORDER BY column has its own ASC/DESC; default is ASC.
- You can sort by aliases, expressions and functions like `FIELD()`.
- `LIMIT n OFFSET m` = `LIMIT m, n`.
- Nth highest: `DISTINCT` + `ORDER BY ... DESC` + `LIMIT 1 OFFSET N-1`.
- OFFSET pagination is simple but slow on deep pages and unstable.
- Keyset pagination (`WHERE id > last_id`) is fast and stable.
