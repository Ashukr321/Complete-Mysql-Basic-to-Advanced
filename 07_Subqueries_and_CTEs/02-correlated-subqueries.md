# Correlated Subqueries

A correlated subquery uses a value from the outer query, so it runs once for every outer row. Learn how it works, classic examples, and faster rewrites.

## What is a correlated subquery?

Think of a class teacher checking each student's marks against **that student's own section average**. For every student, the teacher looks up the average of that student's section, compares, and moves to the next student. The lookup changes for every student.

A correlated subquery works the same way: the inner query **refers to a column of the outer query**, so it cannot run on its own.

| | Non-correlated subquery | Correlated subquery |
|---|---|---|
| Uses outer columns | no | yes |
| Runs | once, before the outer query | logically once per outer row |
| Can run alone | yes | no |
| Example | `salary > (SELECT AVG(salary) FROM employees)` | `salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id)` |

If you are new to subqueries, read [Subqueries](01-subqueries.md) first.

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

Department averages: dept 1 = 75000, dept 2 = 62500, dept 3 = 65000.

## Example 1: employees earning above their department average

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(i.salary)
                  FROM employees i
                  WHERE i.dept_id = e.dept_id);
```

| name | dept_id | salary |
|------|---------|--------|
| Asha | 1       | 90000  |
| Neha | 2       | 75000  |

The link `i.dept_id = e.dept_id` is what makes it correlated. Aliases (`e` for outer, `i` for inner) are essential so MySQL knows which `dept_id` you mean.

## How it executes, row by row

Logically, MySQL does this:

1. Take the first row of the outer query.
2. Plug its values (here `e.dept_id`) into the inner query.
3. Run the inner query and get a result.
4. Evaluate the outer `WHERE` with that result; keep or drop the row.
5. Repeat for the next outer row.

| Outer row | e.dept_id | Inner query computes | salary > avg? | Kept? |
|---|---|---|---|---|
| Asha 90000 | 1 | AVG of dept 1 = 75000 | yes | yes |
| Ravi 60000 | 1 | AVG of dept 1 = 75000 | no | no |
| Neha 75000 | 2 | AVG of dept 2 = 62500 | yes | yes |
| Karan 50000 | 2 | AVG of dept 2 = 62500 | no | no |
| Priya 65000 | 3 | AVG of dept 3 = 65000 | no (equal) | no |
| Arjun 65000 | 3 | AVG of dept 3 = 65000 | no (equal) | no |

> **Note:** This is the logical model. The MySQL 8 optimizer may cache results or transform the query (for example into a semi-join for `EXISTS`), so always check the real plan with `EXPLAIN`.

## Example 2: latest order per customer

`customers`

| customer_id | name   |
|-------------|--------|
| 1           | Rahul  |
| 2           | Sneha  |
| 3           | Vikram |

`orders`

| order_id | customer_id | order_date | amount |
|----------|-------------|------------|--------|
| 101      | 1           | 2024-01-05 | 1200   |
| 102      | 1           | 2024-03-10 | 800    |
| 103      | 2           | 2024-02-14 | 1500   |
| 104      | 2           | 2024-02-20 | 300    |
| 105      | 1           | 2024-02-01 | 2000   |

```sql
SELECT o.order_id, o.customer_id, o.order_date, o.amount
FROM orders o
WHERE o.order_date = (SELECT MAX(i.order_date)
                      FROM orders i
                      WHERE i.customer_id = o.customer_id);
```

| order_id | customer_id | order_date | amount |
|----------|-------------|------------|--------|
| 102      | 1           | 2024-03-10 | 800    |
| 104      | 2           | 2024-02-20 | 300    |

> **Tip:** If one customer has two orders on the same latest date, both are returned. Use `ROW_NUMBER()` (below) if you want exactly one.

## Example 3: correlated subquery in SELECT

Count orders for each customer, including customers with zero orders:

```sql
SELECT c.name,
       (SELECT COUNT(*) FROM orders o
        WHERE o.customer_id = c.customer_id) AS order_count
FROM customers c;
```

| name   | order_count |
|--------|-------------|
| Rahul  | 3           |
| Sneha  | 2           |
| Vikram | 0           |

## EXISTS-based correlated queries

`EXISTS` is almost always correlated. It answers yes/no questions like "has this customer ever...?"

Customers who placed at least one order above 1000:

```sql
SELECT c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o
              WHERE o.customer_id = c.customer_id
                AND o.amount > 1000);
```

| name  |
|-------|
| Rahul |
| Sneha |

Customers who never ordered:

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o
                  WHERE o.customer_id = c.customer_id);
```

| name   |
|--------|
| Vikram |

`EXISTS` stops scanning as soon as it finds one matching row, so with an index on `orders(customer_id)` it is very fast.

## Performance and rewriting

Correlated subqueries are easy to read but can be slow on big tables, because in the worst case the inner query runs once per outer row (N outer rows x inner work).

**How to speed them up**

1. Index the correlation column (`orders.customer_id`, `employees.dept_id`).
2. Rewrite as a JOIN with a derived table (aggregate once).
3. Rewrite with a [window function](04-window-functions.md) (single pass over the table).

### Rewrite 1: JOIN with a derived table

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
JOIN (SELECT dept_id, AVG(salary) AS avg_sal
      FROM employees
      GROUP BY dept_id) d ON d.dept_id = e.dept_id
WHERE e.salary > d.avg_sal;
```

| name | dept_id | salary |
|------|---------|--------|
| Asha | 1       | 90000  |
| Neha | 2       | 75000  |

### Rewrite 2: window function

```sql
SELECT name, dept_id, salary
FROM (SELECT name, dept_id, salary,
             AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg
      FROM employees) t
WHERE salary > dept_avg;
```

| name | dept_id | salary |
|------|---------|--------|
| Asha | 1       | 90000  |
| Neha | 2       | 75000  |

### Latest order per customer with ROW_NUMBER

```sql
SELECT order_id, customer_id, order_date, amount
FROM (SELECT o.*,
             ROW_NUMBER() OVER (PARTITION BY customer_id
                                ORDER BY order_date DESC) AS rn
      FROM orders o) t
WHERE rn = 1;
```

| order_id | customer_id | order_date | amount |
|----------|-------------|------------|--------|
| 102      | 1           | 2024-03-10 | 800    |
| 104      | 2           | 2024-02-20 | 300    |

| Approach | Readability | Typical speed on big data |
|---|---|---|
| Correlated subquery | very clear | can be slow without an index |
| JOIN + derived table | clear | good, aggregates once |
| Window function | clear once learned | good, single scan |
| EXISTS | very clear for yes/no | fast with an index |

## Common mistakes

- Forgetting table aliases, so the inner `dept_id` refers to the inner table only and the query becomes non-correlated (wrong results).
- Using a correlated scalar subquery that returns more than one row (error 1242).
- Running a correlated subquery over millions of rows without an index on the joined column.
- Assuming "latest per group" returns one row per group even when dates tie.
- Using `NOT IN` instead of `NOT EXISTS` when the inner column can be NULL.

## Interview questions

**Q1. What is a correlated subquery?**
A subquery that references a column from the outer query, so it is evaluated once per outer row and cannot run alone.

**Q2. How is it different from a normal subquery?**
A normal subquery runs once and its result is reused; a correlated one depends on each outer row.

**Q3. Write a query to find employees earning more than their department's average.**
`SELECT name FROM employees e WHERE salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id);`

**Q4. Why can correlated subqueries be slow and how do you fix them?**
They may execute the inner query for every outer row. Add an index on the correlation column, or rewrite with a JOIN on a grouped derived table or a window function.

**Q5. Is EXISTS correlated?**
Usually yes; it checks for matching rows per outer row and stops at the first match.

## Quick recap

- A correlated subquery references the outer query, e.g. `WHERE i.dept_id = e.dept_id`.
- Logically it runs once for each outer row.
- Classic uses: above-department-average, latest record per group, count per row, EXISTS checks.
- Always alias outer and inner tables clearly.
- For big tables, index the correlation column or rewrite as JOIN or window function.
- Check the real execution plan with `EXPLAIN`.
