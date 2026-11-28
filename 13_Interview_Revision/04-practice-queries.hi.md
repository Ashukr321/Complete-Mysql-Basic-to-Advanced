# SQL प्रैक्टिस Queries: मॉक टेस्ट

एक छोटे schema पर 22 classic SQL interview problems का मॉक टेस्ट, हर एक में problem, MySQL 8 solution, result और छोटा explanation।

## इस मॉक टेस्ट का इस्तेमाल कैसे करें

इस पेज को मैच से पहले क्रिकेट का नेट सेशन समझें। Problem पढ़ें, solution छिपा दें, अपनी query लिखें, फिर तुलना करें। Setup script एक बार MySQL 8 पर चलाएँ, नीचे के सारे results बिल्कुल मेल खाएँगे।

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

## Section A: salary और ranking problems

### 1. दूसरी सबसे ज़्यादा salary

```sql
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
```

| salary |
|---|
| 75000 |

DISTINCT ज़रूरी है: अगर दो लोग top salary साझा करते, तो बिना DISTINCT के "दूसरी" row फिर से वही top salary होती। देखें [ORDER BY and LIMIT](../03_Querying_Data/04-order-by-limit-offset.md)।

### 2. बिना LIMIT के दूसरी सबसे ज़्यादा salary

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

| second_highest |
|---|
| 75000 |

Subquery top salary निकालती है; बाहर का MAX उससे नीचे की सबसे बड़ी value देता है। यह हर SQL dialect में चलता है और दूसरी salary न हो तो NULL देता है।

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

DENSE_RANK बराबरी (ties) को एक ही rank देता है और नंबर skip नहीं करता, इसलिए rank 3 सच में तीसरी distinct salary है। देखें [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md)।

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

GROUP BY हर value का एक bucket बनाता है, HAVING सिर्फ़ वे buckets रखता है जिनमें एक से ज़्यादा rows हैं। यही pattern duplicate emails, phone numbers आदि ढूँढता है।

### 5. Department-wise सबसे ज़्यादा कमाने वाला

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

PARTITION BY हर department के लिए ranking दोबारा शुरू करता है। RANK दोनों Sales employees को रखता है क्योंकि उनकी salary बराबर है।

### 6. हर department के top 2 कमाने वाले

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

ROW_NUMBER हर group में ठीक N rows देता है; ORDER BY में अतिरिक्त `emp_id` Priya/Karan की बराबरी को तय तरीके से तोड़ता है।

### 7. अपने department average से ज़्यादा कमाने वाले employees

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(salary) FROM employees x WHERE x.dept_id = e.dept_id);
```

| name | dept_id | salary |
|---|---|---|
| Amit | 2 | 90000 |

यह correlated subquery है: inner query हर outer row के `dept_id` के साथ चलती है। IT का average 80000 है, इसलिए सिर्फ़ Amit आता है। देखें [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md)।

### 8. अपने manager से ज़्यादा कमाने वाले employees

```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON m.emp_id = e.manager_id
WHERE e.salary > m.salary;
```

| employee | salary | manager | manager_salary |
|---|---|---|---|
| Vikram | 60000 | Sneha | 50000 |

Self join: एक ही table दो बार इस्तेमाल होती है, एक बार "employee" और एक बार "manager" के रूप में। देखें [Self join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md)।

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

7 rows में दोनों positions 4 हैं। Even count होने पर यह बीच की दो rows लेता है और AVG उनका औसत निकालता है।

## Section B: गायब और मेल खाती rows

### 10. बिना department वाले employees

```sql
SELECT name FROM employees WHERE dept_id IS NULL;
```

| name |
|---|
| Neha |

`IS NULL` इस्तेमाल करें, कभी `= NULL` नहीं (वह हमेशा unknown होता है)। देखें [NULL handling](../03_Querying_Data/05-null-handling.md)।

### 11. बिना employees वाले departments

```sql
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

| dept_name |
|---|
| Marketing |

LEFT JOIN हर department रखता है; जहाँ कोई employee match नहीं हुआ, वहाँ employee columns NULL होते हैं। यह "anti join" pattern [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) में है।

### 12. जिन customers ने कभी order नहीं किया

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

| name |
|---|
| Meena |

NOT EXISTS NULL-safe है; `NOT IN (SELECT customer_id ...)` कुछ return नहीं करता अगर subquery में एक भी NULL हो।

### 13. हर department में employee count, शून्य सहित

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

`COUNT(e.emp_id)` NULLs को skip करता है, इसलिए Marketing 0 दिखाता है। `COUNT(*)` गलती से 1 दिखाता।

### 14. 2 से ज़्यादा orders वाले customers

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

### 15. सबसे ज़्यादा खर्च करने वाला customer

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

> **Tip:** अगर बराबरी मायने रखती है, तो LIMIT 1 की जगह `RANK() OVER (ORDER BY SUM(o.amount) DESC)` इस्तेमाल करें और rank 1 रखें।

## Section C: running totals, dates और pivots

### 16. Orders का running total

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

OVER (ORDER BY ...) के साथ SUM मौजूदा row तक की सारी rows जोड़ता है, GROUP BY की तरह rows को एक में नहीं समेटता।

### 17. पिछले दिन से बदलाव (LAG)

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

LAG पिछली row की value पढ़ता है; पहली row की कोई पिछली row नहीं, इसलिए NULL।

### 18. लगातार 3 दिन order करने वाले customers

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

"Gaps and islands" ट्रिक: लगातार dates में date minus row number स्थिर रहता है (Ravi के तीनों दिनों के लिए 2023-12-31), इसलिए उस पर group करने से हर streak मिल जाती है।

### 19. 2020 में hire हुए employees (sargable)

```sql
SELECT name, hire_date
FROM employees
WHERE hire_date >= '2020-01-01' AND hire_date < '2021-01-01';
```

| name | hire_date |
|---|---|
| Priya | 2020-03-15 |
| Sneha | 2020-07-20 |

`WHERE YEAR(hire_date) = 2020` वही rows देता है लेकिन column को function में लपेट देता है, इसलिए `hire_date` का index इस्तेमाल नहीं हो पाता। देखें [Query optimization](../11_Performance_and_Security/01-query-optimization.md)।

### 20. Pivot: हर department की कुल salary columns में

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

MySQL में PIVOT keyword नहीं है; CASE के साथ conditional aggregation rows को columns में बदल देता है। देखें [CASE expression](../03_Querying_Data/06-case-expression.md)।

### 21. हर department का कुल salary में प्रतिशत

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

Scalar subquery कुल योग (455000) एक बार देती है; LEFT JOIN Neha को रखता है जिसका कोई department नहीं है।

## Section D: डेटा की सफ़ाई

### 22. Duplicates delete करें, एक row रखें

मान लीजिए एक `contacts` table में emails दोहराए गए हैं:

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

हर row delete होती है अगर उसी email और छोटी id वाली row मौजूद हो, इसलिए सबसे छोटी id बचती है। उसके बाद `UNIQUE (email)` लगाएँ ताकि duplicates वापस न आएँ।

> **Interview tip:** दूसरा तरीका है `DELETE FROM contacts WHERE id NOT IN (SELECT id FROM (SELECT MIN(id) AS id FROM contacts GROUP BY email) t);` अतिरिक्त derived table `t` इसलिए चाहिए क्योंकि MySQL जिस table से delete हो रहा है उसी से सीधे select नहीं करने देता।

## Common mistakes

- "Nth highest" problems में DISTINCT भूल जाना, जिससे बराबरी पर गलत जवाब आता है।
- जब सवाल कहे "top salary वाले सारे employees" तब ROW_NUMBER इस्तेमाल करना (RANK या DENSE_RANK इस्तेमाल करें)।
- ऐसी subquery के साथ `NOT IN` जो NULL दे सकती है: result खाली हो जाता है।
- LEFT JOIN के बाद `COUNT(*)`, जो NULL row को 1 गिन लेता है।
- Window function को WHERE में filter करना; window results SELECT के बाद ही बनते हैं, इसलिए CTE में wrap करें।
- `IS NULL` की जगह `WHERE col = NULL`।

## Interview questions

**Q1. Nth highest के लिए LIMIT/OFFSET की जगह DENSE_RANK क्यों?**
यह बराबरी संभालता है और उस salary के सारे employees देता है; PARTITION BY के साथ हर group के लिए भी काम करता है।

**Q2. "बिना orders वाले customers" के लिए NOT IN vs NOT EXISTS?**
NOT EXISTS NULL-safe है और आम तौर पर उतना ही या ज़्यादा तेज़ है; subquery एक भी NULL दे तो NOT IN टूट जाता है।

**Q3. RANK() निकालने वाली query में ही `WHERE rnk = 1` क्यों नहीं लिख सकते?**
WHERE, SELECT से पहले चलता है, जहाँ window functions निकाले जाते हैं। CTE या derived table में wrap करें।

**Q4. MySQL में pivot कैसे करते हैं?**
Conditional aggregation: हर output column के लिए `SUM(CASE WHEN ... THEN value ELSE 0 END)`।

**Q5. लगातार दिनों की streak कैसे ढूँढेंगे?**
Date में से ROW_NUMBER (दिनों में) घटाएँ; लगातार dates को एक ही group value मिलती है, फिर उस पर GROUP BY करें।

## Quick recap

- Nth highest: CTE में DENSE_RANK, या दूसरी सबसे ज़्यादा के लिए subquery के साथ MAX।
- Top-per-group: PARTITION BY वाला window function, outer query में filter।
- गायब rows: LEFT JOIN ... IS NULL या NOT EXISTS।
- Running totals और दिन-दर-दिन बदलाव: SUM() OVER और LAG()।
- लगातार दिन: date minus ROW_NUMBER ट्रिक।
- Pivot: SUM(CASE ...)।
- Duplicates delete: self join DELETE जो सबसे छोटी id रखे, फिर UNIQUE constraint लगाएँ।
