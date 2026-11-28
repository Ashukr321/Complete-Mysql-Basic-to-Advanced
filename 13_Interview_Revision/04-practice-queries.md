# SQL Practice Queries: Mock Test

A mock test of 22 classic SQL interview problems on one small schema, each with the problem, a MySQL 8 solution, the result and a short explanation.

## How to use this mock test

Think of this page as a cricket net session before the match. Read the problem, cover the solution, write your own query, then compare. Run the setup script once on MySQL 8 and every result below will match exactly.

## Setup: the sample schema

```sql
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50)
);

CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE
);

CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  name        VARCHAR(50),
  city        VARCHAR(50)
);

CREATE TABLE orders (
  order_id    INT PRIMARY KEY,
  customer_id INT,
  order_date  DATE,
  amount      INT
);

INSERT INTO departments VALUES (1,'HR'),(2,'IT'),(3,'Sales'),(4,'Marketing');

INSERT INTO employees VALUES
(1,'Amit',  2, 90000, NULL,'2019-01-10'),
(2,'Priya', 2, 75000, 1,   '2020-03-15'),
(3,'Rahul', 3, 60000, 1,   '2021-06-01'),
(4,'Sneha', 1, 50000, 1,   '2020-07-20'),
(5,'Vikram',3, 60000, 4,   '2022-02-11'),
(6,'Neha',  NULL,45000,1,  '2023-01-05'),
(7,'Karan', 2, 75000, 1,   '2021-09-30');

INSERT INTO customers VALUES
(1,'Ravi','Delhi'),(2,'Anjali','Mumbai'),(3,'Suresh','Pune'),(4,'Meena','Delhi');

INSERT INTO orders VALUES
(101,1,'2024-01-01',500),(102,1,'2024-01-02',300),(103,2,'2024-01-02',800),
(104,1,'2024-01-03',200),(105,2,'2024-01-05',400),(106,3,'2024-01-05',1000);
```

## Section A: salary and ranking problems

### 1. Second highest salary

```sql
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
```

| salary |
|---|
| 75000 |

DISTINCT matters: without it, if two people shared the top salary, the "second" row would be that top salary again. See [ORDER BY and LIMIT](../03_Querying_Data/04-order-by-limit-offset.md).

### 2. Second highest salary without LIMIT

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

| second_highest |
|---|
| 75000 |

The subquery finds the top salary; the outer MAX finds the biggest value below it. Works in every SQL dialect and returns NULL if there is no second salary.

### 3. Nth highest salary (N = 3)

```sql
WITH ranked AS (
  SELECT name, salary,
         DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
  FROM employees
)
SELECT name, salary FROM ranked WHERE rnk = 3;
```

| name | salary |
|---|---|
| Rahul | 60000 |
| Vikram | 60000 |

DENSE_RANK gives ties the same rank and does not skip numbers, so rank 3 is really the third distinct salary. See [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md).

### 4. Duplicate salaries

```sql
SELECT salary, COUNT(*) AS cnt
FROM employees
GROUP BY salary
HAVING COUNT(*) > 1
ORDER BY salary DESC;
```

| salary | cnt |
|---|---|
| 75000 | 2 |
| 60000 | 2 |

GROUP BY makes one bucket per value, HAVING keeps buckets with more than one row. Same pattern finds duplicate emails, phone numbers, etc.

### 5. Department-wise top earner

```sql
WITH r AS (
  SELECT d.dept_name, e.name, e.salary,
         RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS rnk
  FROM employees e
  JOIN departments d ON d.dept_id = e.dept_id
)
SELECT dept_name, name, salary FROM r WHERE rnk = 1 ORDER BY dept_name;
```

| dept_name | name | salary |
|---|---|---|
| HR | Sneha | 50000 |
| IT | Amit | 90000 |
| Sales | Rahul | 60000 |
| Sales | Vikram | 60000 |

PARTITION BY restarts the ranking for every department. RANK keeps both Sales employees because they tie.

### 6. Top 2 earners in each department

```sql
WITH r AS (
  SELECT dept_id, name, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, emp_id) AS rn
  FROM employees
  WHERE dept_id IS NOT NULL
)
SELECT dept_id, name, salary FROM r WHERE rn <= 2 ORDER BY dept_id, rn;
```

| dept_id | name | salary |
|---|---|---|
| 1 | Sneha | 50000 |
| 2 | Amit | 90000 |
| 2 | Priya | 75000 |
| 3 | Rahul | 60000 |
| 3 | Vikram | 60000 |

ROW_NUMBER gives exactly N rows per group; the extra `emp_id` in ORDER BY breaks the Priya/Karan tie in a predictable way.

### 7. Employees earning more than their department average

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(salary) FROM employees x WHERE x.dept_id = e.dept_id);
```

| name | dept_id | salary |
|---|---|---|
| Amit | 2 | 90000 |

A correlated subquery: the inner query runs per outer row using its `dept_id`. IT average is 80000, so only Amit qualifies. See [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md).

### 8. Employees earning more than their manager

```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON m.emp_id = e.manager_id
WHERE e.salary > m.salary;
```

| employee | salary | manager | manager_salary |
|---|---|---|---|
| Vikram | 60000 | Sneha | 50000 |

A self join: the same table is used twice, once as "employee" and once as "manager". See [Self join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md).

### 9. Median salary

```sql
WITH s AS (
  SELECT salary,
         ROW_NUMBER() OVER (ORDER BY salary) AS rn,
         COUNT(*) OVER () AS cnt
  FROM employees
)
SELECT AVG(salary) AS median
FROM s
WHERE rn IN (FLOOR((cnt + 1) / 2), CEIL((cnt + 1) / 2));
```

| median |
|---|
| 60000.0000 |

With 7 rows both positions are 4. With an even count it picks the two middle rows and AVG averages them.

## Section B: missing and matching rows

### 10. Employees without a department

```sql
SELECT name FROM employees WHERE dept_id IS NULL;
```

| name |
|---|
| Neha |

Use `IS NULL`, never `= NULL` (that is always unknown). See [NULL handling](../03_Querying_Data/05-null-handling.md).

### 11. Departments with no employees

```sql
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

| dept_name |
|---|
| Marketing |

LEFT JOIN keeps every department; where no employee matched, the employee columns are NULL. This "anti join" pattern is in [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md).

### 12. Customers who never ordered

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

| name |
|---|
| Meena |

NOT EXISTS is NULL-safe; `NOT IN (SELECT customer_id ...)` returns nothing if the subquery has a NULL.

### 13. Employee count per department, including zero

```sql
SELECT d.dept_name, COUNT(e.emp_id) AS emp_count
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name
ORDER BY d.dept_id;
```

| dept_name | emp_count |
|---|---|
| HR | 1 |
| IT | 3 |
| Sales | 2 |
| Marketing | 0 |

`COUNT(e.emp_id)` skips NULLs, so Marketing shows 0. `COUNT(*)` would wrongly show 1.

### 14. Customers with more than 2 orders

```sql
SELECT c.name, COUNT(*) AS orders_count
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.name
HAVING COUNT(*) > 2;
```

| name | orders_count |
|---|---|
| Ravi | 3 |

### 15. Highest-spending customer

```sql
SELECT c.name, SUM(o.amount) AS total_spent
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.name
ORDER BY total_spent DESC
LIMIT 1;
```

| name | total_spent |
|---|---|
| Anjali | 1200 |

> **Tip:** If ties matter, use `RANK() OVER (ORDER BY SUM(o.amount) DESC)` and keep rank 1 instead of LIMIT 1.

## Section C: running totals, dates and pivots

### 16. Running total of orders

```sql
SELECT order_id, order_date, amount,
       SUM(amount) OVER (ORDER BY order_date, order_id) AS running_total
FROM orders;
```

| order_id | order_date | amount | running_total |
|---|---|---|---|
| 101 | 2024-01-01 | 500 | 500 |
| 102 | 2024-01-02 | 300 | 800 |
| 103 | 2024-01-02 | 800 | 1600 |
| 104 | 2024-01-03 | 200 | 1800 |
| 105 | 2024-01-05 | 400 | 2200 |
| 106 | 2024-01-05 | 1000 | 3200 |

SUM with OVER (ORDER BY ...) adds up all rows up to the current one, without collapsing rows like GROUP BY.

### 17. Change from previous day (LAG)

```sql
WITH daily AS (
  SELECT order_date, SUM(amount) AS total
  FROM orders
  GROUP BY order_date
)
SELECT order_date, total,
       total - LAG(total) OVER (ORDER BY order_date) AS change_from_prev
FROM daily;
```

| order_date | total | change_from_prev |
|---|---|---|
| 2024-01-01 | 500 | NULL |
| 2024-01-02 | 1100 | 600 |
| 2024-01-03 | 200 | -900 |
| 2024-01-05 | 1400 | 1200 |

LAG reads the previous row's value; the first row has no previous row, so it is NULL.

### 18. Customers who ordered on 3 consecutive days

```sql
WITH d AS (
  SELECT DISTINCT customer_id, order_date FROM orders
),
n AS (
  SELECT customer_id, order_date,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn
  FROM d
),
g AS (
  SELECT customer_id, order_date, DATE_SUB(order_date, INTERVAL rn DAY) AS grp
  FROM n
)
SELECT c.name, MIN(g.order_date) AS start_date, MAX(g.order_date) AS end_date, COUNT(*) AS days
FROM g
JOIN customers c ON c.customer_id = g.customer_id
GROUP BY g.customer_id, c.name, g.grp
HAVING COUNT(*) >= 3;
```

| name | start_date | end_date | days |
|---|---|---|---|
| Ravi | 2024-01-01 | 2024-01-03 | 3 |

The "gaps and islands" trick: for consecutive dates, date minus row number is constant (2023-12-31 for all of Ravi's three days), so grouping by it finds each streak.

### 19. Employees hired in 2020 (sargable)

```sql
SELECT name, hire_date
FROM employees
WHERE hire_date >= '2020-01-01' AND hire_date < '2021-01-01';
```

| name | hire_date |
|---|---|
| Priya | 2020-03-15 |
| Sneha | 2020-07-20 |

`WHERE YEAR(hire_date) = 2020` gives the same rows but wraps the column in a function, so an index on `hire_date` cannot be used. See [Query optimization](../11_Performance_and_Security/01-query-optimization.md).

### 20. Pivot: total salary per department as columns

```sql
SELECT
  SUM(CASE WHEN dept_id = 1 THEN salary ELSE 0 END) AS hr_total,
  SUM(CASE WHEN dept_id = 2 THEN salary ELSE 0 END) AS it_total,
  SUM(CASE WHEN dept_id = 3 THEN salary ELSE 0 END) AS sales_total
FROM employees;
```

| hr_total | it_total | sales_total |
|---|---|---|
| 50000 | 240000 | 120000 |

MySQL has no PIVOT keyword; conditional aggregation with CASE turns rows into columns. See [CASE expression](../03_Querying_Data/06-case-expression.md).

### 21. Percentage of total salary per department

```sql
SELECT COALESCE(d.dept_name, 'No dept') AS dept,
       SUM(e.salary) AS total,
       ROUND(100 * SUM(e.salary) / (SELECT SUM(salary) FROM employees), 2) AS pct
FROM employees e
LEFT JOIN departments d ON d.dept_id = e.dept_id
GROUP BY d.dept_name
ORDER BY total DESC;
```

| dept | total | pct |
|---|---|---|
| IT | 240000 | 52.75 |
| Sales | 120000 | 26.37 |
| HR | 50000 | 10.99 |
| No dept | 45000 | 9.89 |

The scalar subquery gives the grand total (455000) once; LEFT JOIN keeps Neha, who has no department.

## Section D: cleaning data

### 22. Delete duplicates, keeping one row

Suppose a `contacts` table has repeated emails:

```sql
CREATE TABLE contacts (id INT PRIMARY KEY, email VARCHAR(50));
INSERT INTO contacts VALUES (1,'a@x.com'),(2,'b@x.com'),(3,'a@x.com'),(4,'a@x.com');

DELETE c1
FROM contacts c1
JOIN contacts c2 ON c1.email = c2.email AND c1.id > c2.id;

SELECT * FROM contacts;
```

| id | email |
|---|---|
| 1 | a@x.com |
| 2 | b@x.com |

Each row is deleted if a row with the same email and a smaller id exists, so the lowest id survives. Afterwards add `UNIQUE (email)` so duplicates cannot come back.

> **Interview tip:** An alternative is `DELETE FROM contacts WHERE id NOT IN (SELECT id FROM (SELECT MIN(id) AS id FROM contacts GROUP BY email) t);` The extra derived table `t` is needed because MySQL will not let you select from the table you are deleting from directly.

## Common mistakes

- Forgetting DISTINCT in "Nth highest" problems, so ties give wrong answers.
- Using ROW_NUMBER when the question says "all employees with the top salary" (use RANK or DENSE_RANK).
- `NOT IN` with a subquery that can return NULL: the result becomes empty.
- `COUNT(*)` after a LEFT JOIN, which counts the NULL row as 1.
- Filtering a window function in WHERE; window results exist only after SELECT, so wrap them in a CTE.
- `WHERE col = NULL` instead of `IS NULL`.

## Interview questions

**Q1. Why use DENSE_RANK instead of LIMIT/OFFSET for Nth highest?**
It handles ties and returns all employees at that salary; it also works per group with PARTITION BY.

**Q2. NOT IN vs NOT EXISTS for "customers with no orders"?**
NOT EXISTS is NULL-safe and usually as fast or faster; NOT IN breaks if the subquery returns any NULL.

**Q3. Why can't you write `WHERE rnk = 1` in the same query that computes RANK()?**
WHERE runs before SELECT, where window functions are computed. Wrap it in a CTE or derived table.

**Q4. How do you pivot in MySQL?**
Conditional aggregation: `SUM(CASE WHEN ... THEN value ELSE 0 END)` per output column.

**Q5. How do you find consecutive-day streaks?**
Subtract ROW_NUMBER (in days) from the date; consecutive dates get the same group value, then GROUP BY it.

## Quick recap

- Nth highest: DENSE_RANK in a CTE, or MAX with a subquery for second highest.
- Top-per-group: window function with PARTITION BY, filtered in an outer query.
- Missing rows: LEFT JOIN ... IS NULL or NOT EXISTS.
- Running totals and day-over-day change: SUM() OVER and LAG().
- Consecutive days: date minus ROW_NUMBER trick.
- Pivot: SUM(CASE ...).
- Delete duplicates: self join DELETE keeping the smallest id, then add a UNIQUE constraint.
