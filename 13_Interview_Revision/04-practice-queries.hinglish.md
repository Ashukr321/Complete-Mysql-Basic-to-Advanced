# SQL Practice Queries: Mock Test

Ek chhote schema par 22 classic SQL interview problems ka mock test, har ek me problem, MySQL 8 solution, result aur chhota explanation.

## Is mock test ko kaise use karein

Is page ko match se pehle cricket ka net session samjho. Problem padho, solution chhupa do, apni query likho, phir compare karo. Setup script ek baar MySQL 8 par chalao, neeche ke saare results exactly match karenge.

## Setup: sample schema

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

## Section A: salary aur ranking problems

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

DISTINCT zaroori hai: agar do log top salary share karte, to bina DISTINCT ke "second" row phir se wahi top salary hoti. Dekho [ORDER BY and LIMIT](../03_Querying_Data/04-order-by-limit-offset.md).

### 2. Bina LIMIT ke second highest salary

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

| second_highest |
|---|
| 75000 |

Subquery top salary nikalti hai; bahar ka MAX usse neeche ki sabse badi value deta hai. Ye har SQL dialect me chalta hai aur second salary na ho to NULL deta hai.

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

DENSE_RANK ties ko same rank deta hai aur numbers skip nahi karta, isliye rank 3 sach me teesri distinct salary hai. Dekho [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md).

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

GROUP BY har value ka ek bucket banata hai, HAVING sirf wo buckets rakhta hai jinme ek se zyada rows hain. Yahi pattern duplicate emails, phone numbers wagairah dhoondhta hai.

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

PARTITION BY har department ke liye ranking dobara shuru karta hai. RANK dono Sales employees ko rakhta hai kyunki unka tie hai.

### 6. Har department ke top 2 earners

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

ROW_NUMBER har group me exactly N rows deta hai; ORDER BY me extra `emp_id` Priya/Karan ka tie predictable tarike se todta hai.

### 7. Apne department average se zyada kamaane wale employees

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(salary) FROM employees x WHERE x.dept_id = e.dept_id);
```

| name | dept_id | salary |
|---|---|---|
| Amit | 2 | 90000 |

Ye correlated subquery hai: inner query har outer row ke `dept_id` ke saath chalti hai. IT ka average 80000 hai, isliye sirf Amit aata hai. Dekho [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md).

### 8. Apne manager se zyada kamaane wale employees

```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON m.emp_id = e.manager_id
WHERE e.salary > m.salary;
```

| employee | salary | manager | manager_salary |
|---|---|---|---|
| Vikram | 60000 | Sneha | 50000 |

Self join: same table do baar use hoti hai, ek baar "employee" aur ek baar "manager" ke roop me. Dekho [Self join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md).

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

7 rows me dono positions 4 hain. Even count hone par ye beech ki do rows leta hai aur AVG unka average nikalta hai.

## Section B: missing aur matching rows

### 10. Bina department wale employees

```sql
SELECT name FROM employees WHERE dept_id IS NULL;
```

| name |
|---|
| Neha |

`IS NULL` use karo, kabhi `= NULL` nahi (wo hamesha unknown hota hai). Dekho [NULL handling](../03_Querying_Data/05-null-handling.md).

### 11. Bina employees wale departments

```sql
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

| dept_name |
|---|
| Marketing |

LEFT JOIN har department rakhta hai; jahan koi employee match nahi hua, wahan employee columns NULL hote hain. Ye "anti join" pattern [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) me hai.

### 12. Jin customers ne kabhi order nahi kiya

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

| name |
|---|
| Meena |

NOT EXISTS NULL-safe hai; `NOT IN (SELECT customer_id ...)` kuch return nahi karta agar subquery me ek bhi NULL ho.

### 13. Har department me employee count, zero ke saath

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

`COUNT(e.emp_id)` NULLs ko skip karta hai, isliye Marketing 0 dikhata hai. `COUNT(*)` galti se 1 dikhata.

### 14. 2 se zyada orders wale customers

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

### 15. Sabse zyada kharch karne wala customer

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

> **Tip:** Agar ties matter karte hain, to LIMIT 1 ki jagah `RANK() OVER (ORDER BY SUM(o.amount) DESC)` use karo aur rank 1 rakho.

## Section C: running totals, dates aur pivots

### 16. Orders ka running total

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

OVER (ORDER BY ...) ke saath SUM current row tak ki saari rows jodta hai, GROUP BY ki tarah rows ko collapse nahi karta.

### 17. Pichhle din se change (LAG)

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

LAG pichhli row ki value padhta hai; pehli row ki koi pichhli row nahi, isliye NULL.

### 18. Lagatar 3 din order karne wale customers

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

"Gaps and islands" trick: lagatar dates me date minus row number constant rehta hai (Ravi ke teeno din ke liye 2023-12-31), isliye uspar group karne se har streak mil jaati hai.

### 19. 2020 me hire hue employees (sargable)

```sql
SELECT name, hire_date
FROM employees
WHERE hire_date >= '2020-01-01' AND hire_date < '2021-01-01';
```

| name | hire_date |
|---|---|
| Priya | 2020-03-15 |
| Sneha | 2020-07-20 |

`WHERE YEAR(hire_date) = 2020` same rows deta hai lekin column ko function me lapet deta hai, isliye `hire_date` ka index use nahi ho paata. Dekho [Query optimization](../11_Performance_and_Security/01-query-optimization.md).

### 20. Pivot: har department ki total salary columns me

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

MySQL me PIVOT keyword nahi hai; CASE ke saath conditional aggregation rows ko columns me badal deta hai. Dekho [CASE expression](../03_Querying_Data/06-case-expression.md).

### 21. Har department ka total salary me percentage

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

Scalar subquery grand total (455000) ek baar deti hai; LEFT JOIN Neha ko rakhta hai jiska koi department nahi hai.

## Section D: data cleaning

### 22. Duplicates delete karo, ek row rakho

Maan lo ek `contacts` table me emails repeat ho rahe hain:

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

Har row delete hoti hai agar same email aur chhoti id wali row maujood ho, isliye sabse chhoti id bachti hai. Uske baad `UNIQUE (email)` lagao taaki duplicates wapas na aayein.

> **Interview tip:** Doosra tareeka hai `DELETE FROM contacts WHERE id NOT IN (SELECT id FROM (SELECT MIN(id) AS id FROM contacts GROUP BY email) t);` Extra derived table `t` isliye chahiye kyunki MySQL jis table se delete ho raha hai usi se seedha select nahi karne deta.

## Common mistakes

- "Nth highest" problems me DISTINCT bhool jaana, jisse ties galat answer dete hain.
- Jab question kahe "top salary wale saare employees" tab ROW_NUMBER use karna (RANK ya DENSE_RANK use karo).
- Aisi subquery ke saath `NOT IN` jo NULL de sakti hai: result empty ho jaata hai.
- LEFT JOIN ke baad `COUNT(*)`, jo NULL row ko 1 gin leta hai.
- Window function ko WHERE me filter karna; window results SELECT ke baad hi bante hain, isliye CTE me wrap karo.
- `IS NULL` ki jagah `WHERE col = NULL`.

## Interview questions

**Q1. Nth highest ke liye LIMIT/OFFSET ki jagah DENSE_RANK kyun?**
Ye ties handle karta hai aur us salary ke saare employees deta hai; PARTITION BY ke saath per group bhi kaam karta hai.

**Q2. "Bina orders wale customers" ke liye NOT IN vs NOT EXISTS?**
NOT EXISTS NULL-safe hai aur aam taur par utna hi ya zyada fast hai; subquery ek bhi NULL de to NOT IN toot jaata hai.

**Q3. RANK() compute karne wali query me hi `WHERE rnk = 1` kyun nahi likh sakte?**
WHERE, SELECT se pehle chalta hai, jahan window functions compute hote hain. CTE ya derived table me wrap karo.

**Q4. MySQL me pivot kaise karte hain?**
Conditional aggregation: har output column ke liye `SUM(CASE WHEN ... THEN value ELSE 0 END)`.

**Q5. Lagatar dino ki streak kaise dhoondhoge?**
Date me se ROW_NUMBER (days me) ghatao; lagatar dates ko same group value milti hai, phir uspar GROUP BY karo.

## Quick recap

- Nth highest: CTE me DENSE_RANK, ya second highest ke liye subquery ke saath MAX.
- Top-per-group: PARTITION BY wala window function, outer query me filter.
- Missing rows: LEFT JOIN ... IS NULL ya NOT EXISTS.
- Running totals aur day-over-day change: SUM() OVER aur LAG().
- Lagatar din: date minus ROW_NUMBER trick.
- Pivot: SUM(CASE ...).
- Duplicates delete: self join DELETE jo sabse chhoti id rakhe, phir UNIQUE constraint lagao.
