# Correlated Subqueries समझें

Correlated subquery outer query की value इस्तेमाल करती है, इसलिए हर outer row के लिए चलती है। जानिए यह कैसे काम करती है, उदाहरण और तेज़ विकल्प।

## Correlated subquery क्या है?

मान लीजिए कक्षा अध्यापक हर छात्र के अंकों की तुलना **उसी छात्र के section के औसत** से कर रहा है। हर छात्र के लिए अध्यापक उसके section का औसत देखता है, तुलना करता है, फिर अगले छात्र पर जाता है। हर छात्र के लिए lookup बदल जाता है।

Correlated subquery ठीक ऐसे ही काम करती है: inner query **outer query के column को refer करती है**, इसलिए वह अकेले नहीं चल सकती।

| | Non-correlated subquery | Correlated subquery |
|---|---|---|
| Outer columns इस्तेमाल करती है | नहीं | हाँ |
| चलती है | एक बार, outer query से पहले | तार्किक रूप से हर outer row के लिए एक बार |
| अकेले चल सकती है | हाँ | नहीं |
| उदाहरण | `salary > (SELECT AVG(salary) FROM employees)` | `salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id)` |

अगर subqueries नई हैं, तो पहले [Subqueries](01-subqueries.md) पढ़ें।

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

Department औसत: dept 1 = 75000, dept 2 = 62500, dept 3 = 65000।

## उदाहरण 1: अपने department के औसत से ज़्यादा कमाने वाले employees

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

`i.dept_id = e.dept_id` वाला link ही इसे correlated बनाता है। Aliases (outer के लिए `e`, inner के लिए `i`) ज़रूरी हैं ताकि MySQL को पता हो कि कौन सा `dept_id` मतलब है।

## Row-दर-row कैसे execute होती है

तार्किक रूप से MySQL यह करता है:

1. Outer query की पहली row लें।
2. उसकी values (यहाँ `e.dept_id`) inner query में डालें।
3. Inner query चलाएँ और result लें।
4. उस result से outer `WHERE` जाँचें; row रखें या हटाएँ।
5. अगली outer row के लिए दोहराएँ।

| Outer row | e.dept_id | Inner query गणना करती है | salary > avg? | रखी गई? |
|---|---|---|---|---|
| Asha 90000 | 1 | dept 1 का AVG = 75000 | हाँ | हाँ |
| Ravi 60000 | 1 | dept 1 का AVG = 75000 | नहीं | नहीं |
| Neha 75000 | 2 | dept 2 का AVG = 62500 | हाँ | हाँ |
| Karan 50000 | 2 | dept 2 का AVG = 62500 | नहीं | नहीं |
| Priya 65000 | 3 | dept 3 का AVG = 65000 | नहीं (बराबर) | नहीं |
| Arjun 65000 | 3 | dept 3 का AVG = 65000 | नहीं (बराबर) | नहीं |

> **Note:** यह तार्किक मॉडल है। MySQL 8 का optimizer results cache कर सकता है या query को बदल सकता है (जैसे `EXISTS` को semi-join), इसलिए असली plan हमेशा `EXPLAIN` से जाँचें।

## उदाहरण 2: हर customer का सबसे नया order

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

> **Tip:** अगर एक customer के दो orders एक ही नवीनतम तारीख पर हैं, तो दोनों आएँगे। ठीक एक चाहिए तो नीचे वाला `ROW_NUMBER()` इस्तेमाल करें।

## उदाहरण 3: SELECT में correlated subquery

हर customer के orders गिनें, शून्य orders वाले customers समेत:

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

## EXISTS वाली correlated queries

`EXISTS` लगभग हमेशा correlated होता है। यह हाँ/ना वाले सवालों का जवाब देता है, जैसे "क्या इस customer ने कभी...?"

वे customers जिन्होंने कम से कम एक order 1000 से ऊपर का दिया:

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

वे customers जिन्होंने कभी order नहीं दिया:

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o
                  WHERE o.customer_id = c.customer_id);
```

| name   |
|--------|
| Vikram |

`EXISTS` पहली मिलती row मिलते ही scan रोक देता है, इसलिए `orders(customer_id)` पर index हो तो बहुत तेज़ है।

## Performance और rewriting

Correlated subqueries पढ़ने में आसान हैं लेकिन बड़ी tables पर धीमी हो सकती हैं, क्योंकि सबसे बुरी स्थिति में inner query हर outer row के लिए चलती है (N outer rows x inner काम)।

**Speed कैसे बढ़ाएँ**

1. Correlation column पर index लगाएँ (`orders.customer_id`, `employees.dept_id`)।
2. Derived table के साथ JOIN में बदलें (aggregate एक ही बार)।
3. [Window function](04-window-functions.md) से बदलें (table पर एक ही pass)।

### Rewrite 1: derived table के साथ JOIN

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

### ROW_NUMBER से हर customer का सबसे नया order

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

| तरीका | पढ़ने में आसानी | बड़े data पर आम speed |
|---|---|---|
| Correlated subquery | बहुत साफ़ | index के बिना धीमी हो सकती है |
| JOIN + derived table | साफ़ | अच्छी, aggregate एक बार |
| Window function | सीखने के बाद साफ़ | अच्छी, एक scan |
| EXISTS | हाँ/ना के लिए बहुत साफ़ | index के साथ तेज़ |

## Common mistakes

- Table aliases भूल जाना, जिससे inner `dept_id` सिर्फ़ inner table को refer करता है और query non-correlated बन जाती है (गलत results)।
- ऐसी correlated scalar subquery जो एक से ज़्यादा row लौटाए (error 1242)।
- लाखों rows पर correlated subquery चलाना, बिना जुड़े column पर index के।
- यह मान लेना कि "latest per group" हर group की एक ही row देगा, भले तारीखें बराबर हों।
- Inner column NULL हो सकता हो तब `NOT EXISTS` की जगह `NOT IN` इस्तेमाल करना।

## Interview questions

**Q1. Correlated subquery क्या है?**
ऐसी subquery जो outer query के column को refer करती है, इसलिए हर outer row के लिए evaluate होती है और अकेले नहीं चल सकती।

**Q2. यह सामान्य subquery से कैसे अलग है?**
सामान्य subquery एक बार चलती है और result दोबारा इस्तेमाल होता है; correlated हर outer row पर निर्भर करती है।

**Q3. अपने department के औसत से ज़्यादा कमाने वाले employees की query लिखें।**
`SELECT name FROM employees e WHERE salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id);`

**Q4. Correlated subqueries धीमी क्यों हो सकती हैं और इन्हें कैसे ठीक करें?**
Inner query हर outer row के लिए चल सकती है। Correlation column पर index लगाएँ, या grouped derived table के JOIN या window function से बदलें।

**Q5. क्या EXISTS correlated होता है?**
आमतौर पर हाँ; यह हर outer row के लिए मिलती rows जाँचता है और पहले match पर रुक जाता है।

## Quick recap

- Correlated subquery outer query को refer करती है, जैसे `WHERE i.dept_id = e.dept_id`।
- तार्किक रूप से यह हर outer row के लिए एक बार चलती है।
- आम उपयोग: department औसत से ऊपर, हर group का नवीनतम record, हर row की गिनती, EXISTS जाँच।
- Outer और inner tables को हमेशा साफ़ alias दें।
- बड़ी tables के लिए correlation column पर index लगाएँ या JOIN / window function में बदलें।
- असली execution plan `EXPLAIN` से जाँचें।
