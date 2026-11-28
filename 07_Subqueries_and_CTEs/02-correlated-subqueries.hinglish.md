# Correlated Subqueries ko samjho

Correlated subquery outer query ki value use karti hai, isliye har outer row ke liye chalti hai. Seekho ye kaise kaam karti hai, classic examples aur fast rewrites.

## Correlated subquery kya hai?

Socho class teacher har student ke marks ko **usi student ke section ke average** se compare kar raha hai. Har student ke liye teacher uske section ka average dekhta hai, compare karta hai, phir agle student par jaata hai. Har student ke liye lookup badal jaata hai.

Correlated subquery bilkul aise hi kaam karti hai: inner query **outer query ke column ko refer karti hai**, isliye wo akeli nahi chal sakti.

| | Non-correlated subquery | Correlated subquery |
|---|---|---|
| Outer columns use karti hai | nahi | haan |
| Chalti hai | ek baar, outer query se pehle | logically har outer row ke liye ek baar |
| Akeli chal sakti hai | haan | nahi |
| Example | `salary > (SELECT AVG(salary) FROM employees)` | `salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id)` |

Agar subqueries naye ho, to pehle [Subqueries](01-subqueries.md) padho.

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

## Example 1: apne department ke average se zyada kamane wale employees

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

`i.dept_id = e.dept_id` wala link hi isko correlated banata hai. Aliases (outer ke liye `e`, inner ke liye `i`) zaroori hain taaki MySQL ko pata ho kaunsa `dept_id` matlab hai.

## Row by row kaise execute hoti hai

Logically MySQL ye karta hai:

1. Outer query ki pehli row lo.
2. Uski values (yahan `e.dept_id`) inner query mein daalo.
3. Inner query chalao aur result lo.
4. Us result se outer `WHERE` check karo; row rakho ya hatao.
5. Agli outer row ke liye repeat karo.

| Outer row | e.dept_id | Inner query calculate karti hai | salary > avg? | Rakhi? |
|---|---|---|---|---|
| Asha 90000 | 1 | dept 1 ka AVG = 75000 | haan | haan |
| Ravi 60000 | 1 | dept 1 ka AVG = 75000 | nahi | nahi |
| Neha 75000 | 2 | dept 2 ka AVG = 62500 | haan | haan |
| Karan 50000 | 2 | dept 2 ka AVG = 62500 | nahi | nahi |
| Priya 65000 | 3 | dept 3 ka AVG = 65000 | nahi (barabar) | nahi |
| Arjun 65000 | 3 | dept 3 ka AVG = 65000 | nahi (barabar) | nahi |

> **Note:** Ye logical model hai. MySQL 8 ka optimizer results cache kar sakta hai ya query transform kar sakta hai (jaise `EXISTS` ko semi-join), isliye asli plan hamesha `EXPLAIN` se check karo.

## Example 2: har customer ka latest order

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

> **Tip:** Agar ek customer ke do orders same latest date par hain, to dono aayenge. Exactly ek chahiye to neeche wala `ROW_NUMBER()` use karo.

## Example 3: SELECT mein correlated subquery

Har customer ke orders count karo, zero orders wale customers bhi:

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

## EXISTS wali correlated queries

`EXISTS` almost hamesha correlated hota hai. Ye yes/no sawaalon ka jawab deta hai jaise "kya is customer ne kabhi...?"

Woh customers jinhone kam se kam ek order 1000 se upar ka diya:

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

Woh customers jinhone kabhi order nahi diya:

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o
                  WHERE o.customer_id = c.customer_id);
```

| name   |
|--------|
| Vikram |

`EXISTS` pehli matching row milte hi scan rok deta hai, isliye `orders(customer_id)` par index ho to bahut fast hai.

## Performance aur rewriting

Correlated subqueries padhne mein easy hain lekin badi tables par slow ho sakti hain, kyunki worst case mein inner query har outer row ke liye chalti hai (N outer rows x inner kaam).

**Speed kaise badhayein**

1. Correlation column par index lagao (`orders.customer_id`, `employees.dept_id`).
2. Derived table ke saath JOIN mein rewrite karo (aggregate ek hi baar).
3. [Window function](04-window-functions.md) se rewrite karo (table par single pass).

### Rewrite 1: derived table ke saath JOIN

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

### ROW_NUMBER se har customer ka latest order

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

| Approach | Readability | Bade data par typical speed |
|---|---|---|
| Correlated subquery | bahut clear | index ke bina slow ho sakti hai |
| JOIN + derived table | clear | achhi, aggregate ek baar |
| Window function | seekhne ke baad clear | achhi, single scan |
| EXISTS | yes/no ke liye bahut clear | index ke saath fast |

## Common mistakes

- Table aliases bhool jaana, jisse inner `dept_id` sirf inner table ko refer karta hai aur query non-correlated ban jaati hai (galat results).
- Aisi correlated scalar subquery jo ek se zyada row return kare (error 1242).
- Lakhon rows par correlated subquery chalana bina joined column par index ke.
- Ye maan lena ki "latest per group" har group ki ek hi row dega, chahe dates tie hon.
- Inner column NULL ho sakta ho tab `NOT EXISTS` ki jagah `NOT IN` use karna.

## Interview questions

**Q1. Correlated subquery kya hai?**
Aisi subquery jo outer query ke column ko refer karti hai, isliye har outer row ke liye evaluate hoti hai aur akeli nahi chal sakti.

**Q2. Normal subquery se kaise alag hai?**
Normal subquery ek baar chalti hai aur result reuse hota hai; correlated har outer row par depend karti hai.

**Q3. Apne department ke average se zyada kamane wale employees ki query likho.**
`SELECT name FROM employees e WHERE salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id);`

**Q4. Correlated subqueries slow kyun ho sakti hain aur fix kaise karein?**
Inner query har outer row ke liye chal sakti hai. Correlation column par index lagao, ya grouped derived table ke JOIN ya window function se rewrite karo.

**Q5. Kya EXISTS correlated hota hai?**
Usually haan; ye har outer row ke liye matching rows check karta hai aur pehle match par ruk jaata hai.

## Quick recap

- Correlated subquery outer query ko refer karti hai, jaise `WHERE i.dept_id = e.dept_id`.
- Logically ye har outer row ke liye ek baar chalti hai.
- Classic uses: department average se upar, har group ka latest record, har row ka count, EXISTS checks.
- Outer aur inner tables ko hamesha clear alias do.
- Badi tables ke liye correlation column par index lagao ya JOIN / window function mein rewrite karo.
- Asli execution plan `EXPLAIN` se check karo.
