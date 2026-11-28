# SELECT और DISTINCT समझें

SELECT table से data पढ़ता है। Columns चुनना, alias देना, values calculate करना, DISTINCT से duplicates हटाना और query का execution order सीखें।

## SELECT क्या है और क्यों ज़रूरी है

School register सोचिए। Register में सब कुछ होता है (roll number, नाम, class, marks, पता), लेकिन attendance लेते समय teacher सिर्फ़ दो columns पढ़ती है: roll number और नाम। `SELECT` ठीक यही करता है: आप MySQL को बताते हैं कि **कौन से columns** चाहिए और **किस table** से।

`SELECT` सबसे ज़्यादा इस्तेमाल होने वाला SQL statement है। लगभग हर SQL interview question इसी से शुरू होता है।

इस chapter के सभी topics में हम यही `employees` table इस्तेमाल करेंगे:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  dept_id    INT,
  salary     DECIMAL(10,2),
  manager_id INT,
  hire_date  DATE
);

INSERT INTO employees VALUES
(1, 'Amit',   10, 60000, NULL, '2019-04-01'),
(2, 'Priya',  20, 75000, 1,    '2020-07-15'),
(3, 'Rahul',  10, 50000, 1,    '2021-01-10'),
(4, 'Sneha',  30, 90000, 1,    '2018-11-20'),
(5, 'Vikram', 20, 45000, 2,    '2022-03-05'),
(6, 'Neha',   NULL, 55000, 2,  '2023-06-01');
```

## Specific columns select करना

```sql
-- सिर्फ़ वही columns जो चाहिए
SELECT name, salary
FROM employees;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Priya | 75000.00 |
| Rahul | 50000.00 |
| Sneha | 90000.00 |
| Vikram | 45000.00 |
| Neha | 55000.00 |

## SELECT * और इससे क्यों बचें

`SELECT *` सभी columns return करता है।

```sql
SELECT * FROM employees;
```

Terminal में जल्दी से data देखने के लिए ठीक है, लेकिन application code में इससे बचें:

| `SELECT *` की समस्या | नुकसान क्यों |
|---|---|
| Extra data पढ़ता है | ज़्यादा disk I/O और network traffic, query धीमी |
| Covering index टूट जाता है | MySQL को सिर्फ़ index की जगह पूरी row पढ़नी पड़ती है |
| Code नाज़ुक हो जाता है | कोई column add/reorder करे तो app टूट सकती है या गलत data पढ़ सकती है |
| इरादा साफ़ नहीं | पढ़ने वाला नहीं समझ पाता कि असल में कौन से columns इस्तेमाल हो रहे हैं |

> **Interview tip:** "SELECT * क्यों avoid करें?" जवाब: performance (extra I/O, covering index नहीं मिलता) और maintainability (schema बदलने पर result चुपचाप बदल जाता है)।

## AS के साथ aliases

Alias किसी column या table को अस्थायी नाम देता है, सिर्फ़ उसी query के लिए।

```sql
-- Column aliases; alias में space हो तो quotes चाहिए
SELECT name AS employee_name,
       salary AS 'Monthly Salary'
FROM employees AS e
WHERE e.dept_id = 10;
```

| employee_name | Monthly Salary |
|---|---|
| Amit | 60000.00 |
| Rahul | 50000.00 |

`AS` optional है (`SELECT name employee_name` भी चलता है), लेकिन लिखने से query पढ़ना आसान होता है।

## Expressions और computed columns

आप तुरंत नई values calculate कर सकते हैं। कुछ store नहीं होता; column सिर्फ़ result में दिखता है।

```sql
-- सालाना salary और 10% bonus
SELECT name,
       salary * 12        AS yearly_salary,
       salary * 0.10      AS bonus,
       CONCAT(name, ' (', emp_id, ')') AS label
FROM employees
WHERE dept_id = 20;
```

| name | yearly_salary | bonus | label |
|---|---|---|---|
| Priya | 900000.00 | 7500.0000 | Priya (2) |
| Vikram | 540000.00 | 4500.0000 | Vikram (5) |

बिना table के भी SELECT कर सकते हैं: `SELECT 2 + 3 AS total, NOW();`

## DISTINCT: duplicate rows हटाएँ

Flipkart की order list में एक ही शहर कई बार आ सकता है। `DISTINCT` हर unique row की सिर्फ़ एक copy रखता है।

```sql
SELECT DISTINCT dept_id
FROM employees;
```

| dept_id |
|---|
| 10 |
| 20 |
| 30 |
| NULL |

> **Note:** `DISTINCT` सभी NULLs को एक ही group मानता है, इसलिए NULL एक बार आता है।

### Multiple columns पर DISTINCT

`DISTINCT` चुने गए columns की **पूरी row** पर लगता है, सिर्फ़ पहले column पर नहीं।

```sql
SELECT DISTINCT dept_id, manager_id
FROM employees;
```

| dept_id | manager_id |
|---|---|
| 10 | NULL |
| 20 | 1 |
| 10 | 1 |
| 30 | 1 |
| 20 | 2 |
| NULL | 2 |

यहाँ सभी छह combinations अलग हैं, इसलिए कुछ नहीं हटा।

## COUNT(DISTINCT ...)

```sql
SELECT COUNT(*)                AS total_rows,
       COUNT(dept_id)          AS non_null_depts,
       COUNT(DISTINCT dept_id) AS unique_depts
FROM employees;
```

| total_rows | non_null_depts | unique_depts |
|---|---|---|
| 6 | 5 | 3 |

`COUNT(DISTINCT col)` NULLs को ignore करता है, इसलिए `unique_depts` 3 है, 4 नहीं। ज़्यादा जानकारी [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) में।

## Query execution का logical order

Query आप एक क्रम में **लिखते** हैं, लेकिन MySQL उसे logically दूसरे क्रम में **evaluate** करता है:

| Step | Clause | क्या होता है |
|---|---|---|
| 1 | `FROM` / `JOIN` | Tables चुनें और combine करें |
| 2 | `WHERE` | अलग-अलग rows filter करें |
| 3 | `GROUP BY` | Groups बनाएँ |
| 4 | `HAVING` | Groups filter करें |
| 5 | `SELECT` | Columns और aliases calculate करें |
| 6 | `DISTINCT` | Duplicates हटाएँ |
| 7 | `ORDER BY` | Result sort करें |
| 8 | `LIMIT` / `OFFSET` | सिर्फ़ कुछ rows लौटाएँ |

इससे एक classic error समझ आता है:

```sql
-- Fail होगा: WHERE चलते समय alias मौजूद ही नहीं
SELECT name, salary * 12 AS yearly
FROM employees
WHERE yearly > 600000;
-- ERROR 1054: Unknown column 'yearly' in 'where clause'

-- चलेगा: expression दोबारा लिखें
SELECT name, salary * 12 AS yearly
FROM employees
WHERE salary * 12 > 600000
ORDER BY yearly;   -- यहाँ alias allowed है, ORDER BY SELECT के बाद चलता है
```

| name | yearly |
|---|---|
| Amit | 720000.00 |
| Priya | 900000.00 |
| Sneha | 1080000.00 |

> **Tip:** क्रम याद रखने की trick: "**F**rank **W**ent **G**ym **H**appily, **S**at **O**n **L**ounge" (FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT)।

## Common mistakes

- Production code में `SELECT *` इस्तेमाल करना।
- `WHERE` के अंदर SELECT का alias इस्तेमाल करना (वह अभी define ही नहीं हुआ)।
- यह सोचना कि `DISTINCT name, dept_id` सिर्फ़ `name` को unique बनाता है; यह combination पर लगता है।
- `SELECT DISTINCT(dept_id), name` लिखना: brackets कुछ नहीं करते, DISTINCT फिर भी दोनों columns पर लगता है।
- भूल जाना कि `COUNT(DISTINCT col)` NULLs छोड़ देता है।

## Interview questions

**Q1. `SELECT *` और columns select करने में क्या फ़र्क है?**
`SELECT *` सभी columns देता है; ज़्यादा data पढ़ता है और schema बदलने पर टूट जाता है। Columns list करना तेज़ और साफ़ है।

**Q2. क्या WHERE में column alias इस्तेमाल कर सकते हैं?**
नहीं। WHERE, SELECT से पहले चलता है, इसलिए alias तब तक मौजूद नहीं होता। ORDER BY में इस्तेमाल कर सकते हैं (और MySQL में GROUP BY/HAVING में भी)।

**Q3. DISTINCT NULL values के साथ क्या करता है?**
सभी NULLs को बराबर मानता है, इसलिए एक NULL row रखता है।

**Q4. `COUNT(*)`, `COUNT(col)` और `COUNT(DISTINCT col)` में फ़र्क?**
`COUNT(*)` सभी rows गिनता है, `COUNT(col)` non-NULL values, `COUNT(DISTINCT col)` unique non-NULL values।

**Q5. SELECT query का logical execution order क्या है?**
FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT।

## Quick recap

- `SELECT col1, col2 FROM table` चुने हुए columns पढ़ता है।
- असली code में `SELECT *` से बचें: धीमा और नाज़ुक।
- `AS` columns और tables को अस्थायी नाम देता है।
- Expressions और functions से columns calculate कर सकते हैं।
- `DISTINCT` सभी चुने गए columns के आधार पर duplicate rows हटाता है।
- `COUNT(DISTINCT col)` unique non-NULL values गिनता है।
- Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT।
