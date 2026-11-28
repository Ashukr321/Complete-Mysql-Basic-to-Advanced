# ORDER BY, LIMIT और OFFSET समझें

ORDER BY result को sort करता है और LIMIT/OFFSET सिर्फ़ एक हिस्सा लौटाते हैं। Multi-column sorting, top-N queries और keyset (seek) से तेज़ pagination सीखें।

## Sorting और limiting क्यों ज़रूरी है

Flipkart पर आप "Price: High to Low" click करते हैं और एक page पर 24 products दिखते हैं। दो चीज़ें होती हैं: list **sort** होती है (`ORDER BY`) और सिर्फ़ एक **page** दिखता है (`LIMIT` / `OFFSET`)।

> **Note:** `ORDER BY` के बिना SQL कोई भी क्रम **guarantee नहीं** करता। Rows अक्सर primary key के क्रम में आती हैं, लेकिन इस पर कभी भरोसा न करें।

हमारा `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## ORDER BY basics

`ASC` (बढ़ते क्रम में, default) या `DESC` (घटते क्रम में)।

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

## Multiple columns से sorting

MySQL पहले column से sort करता है; दूसरा column सिर्फ़ पहले column के ties तोड़ता है, और आगे भी ऐसे ही। हर column की अपनी direction होती है।

```sql
-- Department बढ़ते क्रम में, फिर हर department में सबसे ज़्यादा salary पहले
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

> **Note:** MySQL में NULL को सबसे छोटी value माना जाता है: ASC में **पहले** और DESC में **आख़िर** में आता है। इसे कैसे बदलें, [NULL handling](05-null-handling.md) में देखें।

> **Tip:** `ORDER BY dept_id, salary DESC` का मतलब dept_id ASC है। `DESC` सिर्फ़ अपने ठीक पहले वाले column पर लगता है।

## Expression, alias या function से ordering

```sql
-- Alias से (allowed है, ORDER BY SELECT के बाद चलता है)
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
-- Function से: छोटे नाम पहले, फिर वर्णक्रम में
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
-- Custom क्रम: HR (30) पहले, फिर Engineering (10), फिर Sales (20)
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

`ORDER BY 2` (column position) भी लिख सकते हैं, लेकिन इससे बचें: कोई SELECT list बदले तो यह चुपचाप गलत हो जाता है।

## LIMIT और OFFSET

| Syntax | मतलब |
|---|---|
| `LIMIT n` | पहली n rows |
| `LIMIT n OFFSET m` | m rows छोड़ें, फिर n लौटाएँ |
| `LIMIT m, n` | ऊपर जैसा ही (ध्यान दें: offset पहले आता है!) |

```sql
-- Top 3 कमाने वाले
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
-- 2 छोड़ें, 2 लें (LIMIT 2, 2 जैसा ही)
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 2 OFFSET 2;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Neha | 55000.00 |

## Top-N और Nth-highest queries

मशहूर interview सवाल: **दूसरी सबसे ज़्यादा salary निकालें।**

```sql
-- DISTINCT ties संभालता है (दो लोगों की top salary एक जैसी हो)
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
```

| salary |
|---|
| 75000.00 |

Nth highest के लिए `OFFSET N-1`। दूसरे तरीके: subquery (`WHERE salary < (SELECT MAX(salary) ...)`) या `DENSE_RANK()` ([Window functions](../07_Subqueries_and_CTEs/04-window-functions.md) देखें), जो **top-N per group** भी हल करता है, जैसे हर department के top 2 कमाने वाले।

> **Note:** MySQL `IN (subquery)` के अंदर `LIMIT` की अनुमति नहीं देता। उसे derived table में लपेटें या window function इस्तेमाल करें।

## Pagination: OFFSET vs keyset (seek)

### OFFSET pagination

Page `p`, हर page पर `size` rows: `LIMIT size OFFSET (p - 1) * size`।

```sql
-- Page 2, हर page पर 3 rows
SELECT emp_id, name FROM employees
ORDER BY emp_id
LIMIT 3 OFFSET 3;
```

| emp_id | name |
|---|---|
| 4 | Sneha |
| 5 | Vikram |
| 6 | Neha |

सरल है, लेकिन दो समस्याएँ हैं:

1. **गहरे pages पर धीमा:** `LIMIT 20 OFFSET 1000000` में MySQL दस लाख rows पढ़ता है और फेंक देता है।
2. **अस्थिर:** user paging कर रहा हो और बीच में row insert/delete हो जाए, तो rows खिसक जाती हैं और user को duplicates दिखते हैं या rows छूट जाती हैं।

### Keyset (seek) pagination

User ने जो आख़िरी value देखी उसे याद रखें और उसके **बाद** से जारी रखें। Index हो तो MySQL सीधे वहाँ पहुँच जाता है।

```sql
-- Page 1
SELECT emp_id, name FROM employees
ORDER BY emp_id
LIMIT 3;
-- आख़िरी emp_id देखा = 3

-- अगला page: last key के आगे seek करें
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

Non-unique column से sort कर रहे हों तो एक unique tie-breaker जोड़ें और दोनों compare करें:

```sql
-- salary DESC, emp_id DESC से sorted; आख़िरी row: salary 60000, emp_id 1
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
| गहरे pages पर speed | धीमी होती जाती है (छोड़ी गई rows scan) | स्थिर (index seek) |
| Page 57 पर jump | आसान | सीधे संभव नहीं |
| Inserts के दौरान स्थिर | नहीं | हाँ |
| किसके लिए best | Admin tables, छोटा data | Infinite scroll, feeds, APIs |

## Common mistakes

- `ORDER BY` के बिना तय क्रम की उम्मीद करना।
- "Top N" के लिए बिना ORDER BY के LIMIT लगाना (कोई भी N rows मिलती हैं)।
- सिर्फ़ non-unique column से sort करना, जिससे pages overlap करते हैं या rows pages के बीच कूदती हैं; primary key जैसा unique tie-breaker जोड़ें।
- `LIMIT 5, 10` (offset 5, count 10) को `LIMIT 5 OFFSET 10` समझ लेना।
- Salaries दोहराई जाएँ तो Nth-highest query में DISTINCT भूल जाना।
- बड़े tables पर बहुत बड़े OFFSET इस्तेमाल करना।

## Interview questions

**Q1. Default sort order क्या है?**
ASC। MySQL में NULLs ASC में पहले और DESC में आख़िर में आते हैं।

**Q2. 3rd highest salary कैसे निकालेंगे?**
`SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 2;` या `DENSE_RANK()` इस्तेमाल करें।

**Q3. `LIMIT 10, 5` का मतलब?**
10 rows छोड़ें, अगली 5 लौटाएँ। यह `LIMIT 5 OFFSET 10` के बराबर है।

**Q4. बड़े offsets पर OFFSET pagination धीमा क्यों है?**
MySQL को page लौटाने से पहले सारी छोड़ी गई rows पढ़नी पड़ती हैं। Keyset pagination index से सीधे seek करता है।

**Q5. क्या ORDER BY ऐसा column इस्तेमाल कर सकता है जो SELECT list में नहीं है?**
हाँ (जब तक query DISTINCT या GROUP BY इस तरह इस्तेमाल न करे कि अस्पष्टता हो)।

## Quick recap

- `ORDER BY` नहीं तो क्रम की कोई guarantee नहीं।
- ORDER BY के हर column की अपनी ASC/DESC होती है; default ASC।
- Aliases, expressions और `FIELD()` जैसे functions से sort कर सकते हैं।
- `LIMIT n OFFSET m` = `LIMIT m, n`।
- Nth highest: `DISTINCT` + `ORDER BY ... DESC` + `LIMIT 1 OFFSET N-1`।
- OFFSET pagination सरल है लेकिन गहरे pages पर धीमा और अस्थिर।
- Keyset pagination (`WHERE id > last_id`) तेज़ और स्थिर है।
