# CASE expression समझें

CASE SQL में if-then-else logic लाता है। Simple और searched CASE, SELECT, ORDER BY, UPDATE और aggregates (pivot) में इसका इस्तेमाल, और IF() function सीखें।

## CASE क्या है और क्यों ज़रूरी है

Teacher marks को grades में बदलती है: 90+ तो A, 75+ तो B, वरना C। यह if-then-else logic है। सामान्य query के अंदर SQL में `if` statement नहीं होता, लेकिन **CASE expression** होता है, जो conditions के आधार पर एक value लौटाता है।

क्योंकि CASE एक **expression** है (value लौटाता है), इसे लगभग हर जगह इस्तेमाल कर सकते हैं जहाँ column या value की अनुमति है: SELECT, WHERE, ORDER BY, GROUP BY, UPDATE ... SET, और aggregate functions के अंदर।

हमारा `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## CASE के दो रूप

| रूप | Syntax | कब इस्तेमाल करें |
|---|---|---|
| Simple CASE | `CASE expr WHEN value THEN result ... END` | एक expression को तय values से बराबरी के लिए compare करना |
| Searched CASE | `CASE WHEN condition THEN result ... END` | कोई भी condition: ranges, AND/OR, IS NULL, LIKE |

### Simple CASE

```sql
SELECT name,
       CASE dept_id
         WHEN 10 THEN 'Engineering'
         WHEN 20 THEN 'Sales'
         WHEN 30 THEN 'HR'
         ELSE 'Unassigned'
       END AS department
FROM employees;
```

| name | department |
|---|---|
| Amit | Engineering |
| Priya | Sales |
| Rahul | Engineering |
| Sneha | HR |
| Vikram | Sales |
| Neha | Unassigned |

> **Note:** Simple CASE `=` इस्तेमाल करता है, इसलिए `CASE dept_id WHEN NULL THEN ...` कभी match नहीं करता (NULL = NULL UNKNOWN है)। Neha `ELSE` में जाती है। NULL जाँचने के लिए searched CASE में `WHEN dept_id IS NULL` लिखें।

### Searched CASE

```sql
SELECT name, salary,
       CASE
         WHEN salary >= 80000 THEN 'High'
         WHEN salary >= 55000 THEN 'Medium'
         ELSE 'Low'
       END AS salary_band
FROM employees;
```

| name | salary | salary_band |
|---|---|---|
| Amit | 60000.00 | Medium |
| Priya | 75000.00 | Medium |
| Rahul | 50000.00 | Low |
| Sneha | 90000.00 | High |
| Vikram | 45000.00 | Low |
| Neha | 55000.00 | Medium |

### याद रखने वाले नियम

1. WHEN clauses **ऊपर से नीचे** जाँचे जाते हैं; **पहला** TRUE वाला जीतता है। सबसे specific condition पहले रखें (अगर `>= 55000` पहले होता, तो Sneha "Medium" हो जाती)।
2. `ELSE` न हो तो unmatched rows को **NULL** मिलता है।
3. हर THEN/ELSE एक ही तरह का data type लौटाए।
4. हमेशा `END` से बंद करें (और column को alias दें)।

## ORDER BY में CASE (custom sorting)

```sql
-- HR पहले, फिर Engineering, फिर Sales, unassigned आख़िर में
SELECT name, dept_id
FROM employees
ORDER BY CASE dept_id
           WHEN 30 THEN 1
           WHEN 10 THEN 2
           WHEN 20 THEN 3
           ELSE 4
         END,
         name;
```

| name | dept_id |
|---|---|
| Sneha | 30 |
| Amit | 10 |
| Rahul | 10 |
| Priya | 20 |
| Vikram | 20 |
| Neha | NULL |

## Aggregates में CASE: conditional counting

Aggregates NULL ignore करते हैं, इसलिए `CASE ... THEN 1 END` (बिना ELSE) सिर्फ़ matching rows गिनता है।

```sql
SELECT dept_id,
       COUNT(*)                                      AS total,
       COUNT(CASE WHEN salary >= 55000 THEN 1 END)   AS earning_55k_plus,
       SUM(CASE WHEN salary < 55000 THEN 1 ELSE 0 END) AS below_55k
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | total | earning_55k_plus | below_55k |
|---|---|---|---|
| NULL | 1 | 1 | 0 |
| 10 | 2 | 1 | 1 |
| 20 | 2 | 1 | 1 |
| 30 | 1 | 1 | 0 |

> **Tip:** MySQL में condition 1 या 0 होती है, इसलिए `SUM(salary >= 55000)` छोटा रूप है। CASE दूसरे databases में भी चलता है।

## Pivot: rows को columns में बदलना

Manager को एक row चाहिए जिसमें departments columns हों। SUM के अंदर CASE यह "pivot" करता है:

```sql
SELECT
  SUM(CASE WHEN dept_id = 10 THEN salary END) AS engineering,
  SUM(CASE WHEN dept_id = 20 THEN salary END) AS sales,
  SUM(CASE WHEN dept_id = 30 THEN salary END) AS hr,
  COUNT(CASE WHEN dept_id IS NULL THEN 1 END) AS unassigned_people
FROM employees;
```

| engineering | sales | hr | unassigned_people |
|---|---|---|---|
| 110000.00 | 120000.00 | 90000.00 | 1 |

यही trick "हर महीने के orders columns में" या "हर student का present/absent count" जैसी reports बनाती है। Grouping की और बातें [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) में।

## WHERE में CASE

संभव है, लेकिन अक्सर सीधा AND/OR ज़्यादा साफ़ होता है:

```sql
-- Engineering को 55k+ चाहिए, बाकी सबको 70k+
SELECT name FROM employees
WHERE salary >= CASE WHEN dept_id = 10 THEN 55000 ELSE 70000 END;
```

| name |
|---|
| Amit |
| Priya |
| Sneha |

## IF() function

`IF(condition, value_if_true, value_if_false)` दो-रास्ते वाले CASE का MySQL छोटा रूप है।

```sql
SELECT name, salary,
       IF(salary >= 60000, 'Yes', 'No') AS senior_pay
FROM employees;
```

| name | salary | senior_pay |
|---|---|---|
| Amit | 60000.00 | Yes |
| Priya | 75000.00 | Yes |
| Rahul | 50000.00 | No |
| Sneha | 90000.00 | Yes |
| Vikram | 45000.00 | No |
| Neha | 55000.00 | No |

| Tool | Branches | Standard SQL? | किसके लिए best |
|---|---|---|---|
| `CASE` | कितनी भी | हाँ | multi-way logic, portable code |
| `IF()` | ठीक 2 | नहीं (सिर्फ़ MySQL) | जल्दी yes/no |
| `IFNULL()` / `COALESCE()` | NULL बदलना | COALESCE हाँ | default values |

> **Note:** Stored procedures के अंदर `CASE ... END CASE` **statement** यहाँ वाले CASE **expression** से अलग है। [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md) देखें।

## UPDATE में CASE

एक ही statement में अलग-अलग raise दें: Engineering +10%, Sales +5%, बाकी अपरिवर्तित।

```sql
UPDATE employees
SET salary = CASE dept_id
               WHEN 10 THEN salary * 1.10
               WHEN 20 THEN salary * 1.05
               ELSE salary            -- ज़रूरी: बाकी rows वैसी ही रहें
             END;

SELECT name, dept_id, salary FROM employees;
```

| name | dept_id | salary |
|---|---|---|
| Amit | 10 | 66000.00 |
| Priya | 20 | 78750.00 |
| Rahul | 10 | 55000.00 |
| Sneha | 30 | 90000.00 |
| Vikram | 20 | 47250.00 |
| Neha | NULL | 55000.00 |

> **Note:** `ELSE salary` के बिना Sneha और Neha की `salary = NULL` हो जाती। UPDATE CASE में हमेशा ELSE लगाएँ, या `WHERE dept_id IN (10, 20)` से rows सीमित करें।

## Common mistakes

- `END` भूल जाना, या सामान्य query में `END CASE` लिखना।
- WHEN का गलत क्रम, जिससे व्यापक condition rows को पहले ही पकड़ लेती है।
- UPDATE में ELSE न होना, जिससे values NULL हो जाती हैं।
- NULL जाँचने के लिए `CASE col WHEN NULL` इस्तेमाल करना।
- THEN branches में data types मिलाना (`THEN 1 ... THEN 'one'`), जिससे अजीब conversions होते हैं।
- `COUNT(CASE WHEN ... THEN 0 END)` इस्तेमाल करना: 0 NULL नहीं है, इसलिए वह भी गिना जाता है। COUNT के साथ `THEN 1 END` या SUM के साथ `ELSE 0` इस्तेमाल करें।

## Interview questions

**Q1. Simple और searched CASE में फ़र्क?**
Simple CASE एक expression को values से `=` से compare करता है। Searched CASE स्वतंत्र boolean conditions evaluate करता है, इसलिए ranges, IS NULL, LIKE आदि support करता है।

**Q2. कोई WHEN match न हो और ELSE न हो तो CASE क्या लौटाता है?**
NULL।

**Q3. हर group में condition से मेल खाने वाली rows कैसे गिनें?**
GROUP BY के साथ `SUM(CASE WHEN cond THEN 1 ELSE 0 END)` या `COUNT(CASE WHEN cond THEN 1 END)`।

**Q4. MySQL में rows को columns में pivot कैसे करें?**
MySQL में PIVOT keyword नहीं है; aggregate functions के साथ CASE इस्तेमाल करें, हर output column के लिए एक CASE।

**Q5. CASE vs IF()?**
CASE standard है और कई branches support करता है; IF() सिर्फ़ MySQL में है और ठीक दो परिणाम देता है।

## Quick recap

- CASE एक expression है जो conditions के आधार पर value लौटाता है।
- Simple CASE बराबरी जाँचता है; searched CASE कोई भी condition।
- पहला matching WHEN जीतता है; match न हो और ELSE न हो तो NULL।
- Custom sort order के लिए ORDER BY में CASE इस्तेमाल करें।
- SUM/COUNT के अंदर CASE से conditional counts और pivots बनते हैं।
- UPDATE में बाकी rows बचाने के लिए हमेशा `ELSE column` लगाएँ।
- `IF(cond, a, b)` MySQL का दो-रास्ते वाला shortcut है।
