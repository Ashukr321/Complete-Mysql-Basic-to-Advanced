# MySQL में Aggregate Functions

Aggregate functions कई rows को एक summary value में बदल देते हैं। COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT और NULL का व्यवहार सीखें।

## Aggregation क्या है और क्यों ज़रूरी है?

मान लीजिए एक school register में 60 students हैं। Principal सारी 60 rows नहीं पढ़ना चाहतीं। वे पूछती हैं: "कितने students हैं? Class का average क्या है? सबसे ज़्यादा marks किसके हैं?" हर जवाब **कई rows से बना एक number** है। इसी को aggregation कहते हैं।

SQL में एक **aggregate function** rows का एक set लेता है (पूरी table, या rows का एक group) और एक single value लौटाता है।

| Function | क्या लौटाता है | किस पर काम करता है |
|---|---|---|
| `COUNT()` | rows / non-NULL values की गिनती | कोई भी type |
| `SUM()` | कुल योग (total) | numbers |
| `AVG()` | औसत (mean) | numbers |
| `MIN()` | सबसे छोटी value | numbers, text, dates |
| `MAX()` | सबसे बड़ी value | numbers, text, dates |
| `GROUP_CONCAT()` | values को जोड़कर एक string | कोई भी type |

`GROUP BY` के बिना पूरी table एक ही group होती है, इसलिए **एक row** मिलती है। `GROUP BY` के साथ हर group की एक row मिलती है — देखें [GROUP BY and HAVING](02-group-by-and-having.md)।

## Sample data

इन notes में हम एक ही `employees` table इस्तेमाल करेंगे।

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE
);

INSERT INTO employees VALUES
(1, 'Aarav',  20, 90000, NULL, '2019-04-10'),
(2, 'Priya',  20, 75000, 1,    '2020-06-15'),
(3, 'Rohan',  30, 50000, 1,    '2021-01-20'),
(4, 'Sneha',  10, 45000, 1,    '2022-03-01'),
(5, 'Vikram', 30, 55000, 3,    '2021-08-11'),
(6, 'Neha',   NULL, 40000, 1,  '2023-02-14');
```

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

ध्यान दें: Neha का कोई department नहीं है (`dept_id` NULL है) और Aarav का कोई manager नहीं है।

## COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)

Interviews में aggregate पर सबसे ज़्यादा पूछा जाने वाला सवाल यही है।

- `COUNT(*)` **rows** गिनता है, NULL वाली भी।
- `COUNT(col)` केवल वे rows गिनता है जहाँ `col` **NULL नहीं** है।
- `COUNT(DISTINCT col)` `col` की **unique non-NULL** values गिनता है।

```sql
SELECT COUNT(*)                AS total_rows,
       COUNT(dept_id)          AS with_dept,
       COUNT(DISTINCT dept_id) AS unique_depts,
       COUNT(manager_id)       AS with_manager,
       COUNT(DISTINCT manager_id) AS unique_managers
FROM employees;
```

| total_rows | with_dept | unique_depts | with_manager | unique_managers |
|---|---|---|---|---|
| 6 | 5 | 3 | 5 | 2 |

- `COUNT(dept_id)` 5 है क्योंकि Neha का NULL छोड़ दिया गया।
- `COUNT(DISTINCT dept_id)` 3 है: values 10, 20, 30।
- `COUNT(DISTINCT manager_id)` 2 है: values 1 और 3।

> **Tip:** MySQL में `COUNT(1)` और `COUNT(*)` एक ही चीज़ हैं। कोई भी तेज़ नहीं है। `COUNT(*)` इस्तेमाल करें क्योंकि वह ज़्यादा स्पष्ट है।

## SUM, AVG, MIN, MAX

```sql
SELECT SUM(salary)            AS total_salary,
       AVG(salary)            AS avg_salary,
       ROUND(AVG(salary), 2)  AS avg_rounded,
       MIN(salary)            AS lowest,
       MAX(salary)            AS highest
FROM employees;
```

| total_salary | avg_salary | avg_rounded | lowest | highest |
|---|---|---|---|---|
| 355000 | 59166.6667 | 59166.67 | 40000 | 90000 |

`MIN` और `MAX` text और dates पर भी काम करते हैं:

```sql
SELECT MIN(hire_date) AS first_hire,
       MAX(hire_date) AS latest_hire,
       MIN(name)      AS first_alphabetically
FROM employees;
```

| first_hire | latest_hire | first_alphabetically |
|---|---|---|
| 2019-04-10 | 2023-02-14 | Aarav |

Aggregate करने से पहले `WHERE` से filter भी कर सकते हैं:

```sql
-- Engineering department (dept 20) की कुल salary
SELECT SUM(salary) AS eng_total, COUNT(*) AS eng_people
FROM employees
WHERE dept_id = 20;
```

| eng_total | eng_people |
|---|---|
| 165000 | 2 |

## Aggregate functions NULL के साथ कैसा व्यवहार करते हैं

नियम: **`COUNT(*)` को छोड़कर हर aggregate NULL values को ignore करता है।** NULL का मतलब "अज्ञात (unknown)" है, इसलिए न वह जोड़ा जाता है, न average में आता है, न compare होता है।

एक छोटी `students` table से यह साफ़ हो जाता है:

| student_id | name | marks |
|---|---|---|
| 1 | Amit | 80 |
| 2 | Bhavna | NULL |
| 3 | Chirag | 60 |

```sql
SELECT COUNT(*)                 AS all_rows,
       COUNT(marks)             AS marked,
       SUM(marks)               AS total,
       AVG(marks)               AS avg_ignoring_null,
       AVG(COALESCE(marks, 0))  AS avg_null_as_zero
FROM students;
```

| all_rows | marked | total | avg_ignoring_null | avg_null_as_zero |
|---|---|---|---|---|
| 3 | 2 | 140 | 70.0000 | 46.6667 |

`AVG(marks)` = 140 / 2 = 70 है, 140 / 3 **नहीं**। अगर Bhavna अनुपस्थित थी और उसे 0 मानना है, तो पहले NULL को `COALESCE` या `IFNULL` से बदलें (देखें [NULL handling](../03_Querying_Data/05-null-handling.md))।

### शून्य rows पर aggregates

```sql
-- Marketing (dept 40) में कोई employee नहीं है
SELECT COUNT(*) AS cnt, SUM(salary) AS total, MAX(salary) AS top
FROM employees
WHERE dept_id = 40;
```

| cnt | total | top |
|---|---|---|
| 0 | NULL | NULL |

खाली set पर `COUNT` 0 देता है, लेकिन `SUM`, `AVG`, `MIN`, `MAX` **NULL** देते हैं। अगर app को 0 चाहिए तो `COALESCE(SUM(salary), 0)` इस्तेमाल करें।

> **Interview tip:** "कोई row match न हो तो SUM क्या लौटाता है?" जवाब: NULL, 0 नहीं। केवल COUNT 0 लौटाता है।

## GROUP_CONCAT: values को एक string में जोड़ें

`GROUP_CONCAT` MySQL का एक aggregate है जो एक group की values को comma से अलग की गई string में जोड़ देता है। "हर department के सारे employees एक cell में दिखाओ" जैसी reports के लिए बहुत उपयोगी है।

```sql
SELECT dept_id,
       GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS team
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | team |
|---|---|
| NULL | Neha |
| 10 | Sneha |
| 20 | Aarav, Priya |
| 30 | Rohan, Vikram |

उपयोगी options:

| Option | मतलब |
|---|---|
| `DISTINCT` | duplicate values हटाएँ: `GROUP_CONCAT(DISTINCT city)` |
| `ORDER BY` | string के अंदर क्रम |
| `SEPARATOR` | delimiter, default `,` है |

> **Note:** Result `group_concat_max_len` (default 1024 bytes) पर बिना error के कट जाता है, सिर्फ़ warning आती है। लंबी list के लिए `SET SESSION group_concat_max_len = 100000;` चलाएँ।

## दूसरे aggregates के अंदर DISTINCT

`SUM(DISTINCT col)` और `AVG(DISTINCT col)` पहले duplicates हटाते हैं, फिर aggregate करते हैं। उदाहरण: अगर salaries 50000, 50000, 60000 हों, तो `SUM(salary)` = 160000 लेकिन `SUM(DISTINCT salary)` = 110000। इसे कम और सोच-समझकर इस्तेमाल करें — अक्सर यह duplicate-row bug को छिपा देता है।

## Aggregates कहाँ इस्तेमाल हो सकते हैं?

| Clause | Aggregate allowed? |
|---|---|
| `SELECT` | हाँ |
| `HAVING` | हाँ |
| `ORDER BY` | हाँ |
| `WHERE` | **नहीं** — WHERE grouping से पहले चलता है |

```sql
SELECT name FROM employees WHERE salary > AVG(salary);
-- ERROR 1111 (HY000): Invalid use of group function
```

इसे subquery से ठीक करें (देखें [subqueries](../07_Subqueries_and_CTEs/01-subqueries.md)):

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

| name | salary |
|---|---|
| Aarav | 90000 |
| Priya | 75000 |

## Common mistakes

- Rows गिननी थीं लेकिन `COUNT(col)` इस्तेमाल कर लिया — NULLs चुपचाप गायब हो जाते हैं।
- यह मान लेना कि `AVG` NULL को 0 मानेगा। वह NULL छोड़ देता है; ज़रूरत हो तो `AVG(COALESCE(col, 0))` लिखें।
- यह मान लेना कि कुछ match न हो तो `SUM` 0 देगा — वह NULL देता है।
- `WHERE` में aggregate लिखना (error 1111)। `HAVING` या subquery इस्तेमाल करें।
- बिना `GROUP BY` के aggregate के साथ plain column लिखना, जैसे `SELECT name, MAX(salary)` — यह `ONLY_FULL_GROUP_BY` में fail होता है और top earner का नाम भी **नहीं** देता।
- `group_concat_max_len` की सीमा भूल जाना और कटी हुई list पाना।

## Interview questions

**Q1. COUNT(*), COUNT(col) और COUNT(DISTINCT col) में क्या अंतर है?**
COUNT(*) सारी rows गिनता है; COUNT(col) col की non-NULL values गिनता है; COUNT(DISTINCT col) unique non-NULL values गिनता है।

**Q2. क्या aggregate functions NULL को गिनते हैं?**
नहीं। COUNT(*) को छोड़कर सारे aggregates NULL ignore करते हैं; COUNT(*) rows गिनता है।

**Q3. क्या COUNT(1), COUNT(*) से तेज़ है?**
नहीं। MySQL दोनों को एक जैसा मानता है। COUNT(*) बेहतर है।

**Q4. खाली table पर SUM और COUNT क्या लौटाते हैं?**
COUNT 0 लौटाता है; SUM (और AVG, MIN, MAX) NULL लौटाते हैं।

**Q5. WHERE में aggregate क्यों नहीं लिख सकते?**
WHERE groups बनने से पहले single rows filter करता है, उस समय aggregate value मौजूद ही नहीं होती। HAVING या subquery इस्तेमाल करें।

**Q6. एक department के सारे नाम एक row में कैसे दिखाएँ?**
`GROUP BY dept_id` के साथ `GROUP_CONCAT(name ORDER BY name SEPARATOR ', ')` इस्तेमाल करें।

## Quick recap

- Aggregates कई rows को एक value में समेटते हैं: COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT।
- `COUNT(*)` rows गिनता है; `COUNT(col)` NULLs छोड़ता है; `COUNT(DISTINCT col)` unique values गिनता है।
- `COUNT(*)` के अलावा सारे aggregates NULL ignore करते हैं; `AVG` केवल non-NULL count से भाग देता है।
- शून्य rows पर COUNT 0 देता है, बाकी NULL देते हैं।
- `MIN`/`MAX` numbers, text और dates पर काम करते हैं।
- Aggregates SELECT, HAVING, ORDER BY में allowed हैं — WHERE में कभी नहीं।
- `GROUP_CONCAT` list वाली string बनाता है; `group_concat_max_len` का ध्यान रखें।
