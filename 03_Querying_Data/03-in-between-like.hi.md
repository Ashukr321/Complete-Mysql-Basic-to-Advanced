# IN, BETWEEN और LIKE समझें

IN list से match करता है, BETWEEN range से, और LIKE व REGEXP text patterns से। हर एक सीखें, साथ में NOT IN का NULL trap और date range की गलतियाँ।

## ये operators क्यों हैं

Flipkart का filter panel सोचिए: "Brand Samsung, Apple या OnePlus" (list), "Price 10,000 से 20,000 के बीच" (range), "नाम में 'Pro' हो" (pattern)। ये सब `=`, `>=`, `OR` से भी लिख सकते हैं, लेकिन `IN`, `BETWEEN` और `LIKE` इन्हें छोटा और पढ़ने में आसान बना देते हैं।

हमारा `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## IN: list की किसी भी value से match

`col IN (a, b, c)` यानी `col = a OR col = b OR col = c` का छोटा रूप।

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id IN (10, 30);
```

| name | dept_id |
|---|---|
| Amit | 10 |
| Rahul | 10 |
| Sneha | 30 |

IN strings के साथ भी चलता है (`name IN ('Amit', 'Neha')`) और subquery के साथ भी ([Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md) देखें)।

## NOT IN और NULL trap

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id NOT IN (10, 30);
```

| name | dept_id |
|---|---|
| Priya | 20 |
| Vikram | 20 |

Neha (NULL department) गायब है, बिल्कुल `<>` की तरह।

बड़ा trap: **अगर NOT IN की list में एक भी NULL है, तो query कोई row नहीं लौटाती।**

`x NOT IN (1, 2, NULL)` का मतलब है `x <> 1 AND x <> 2 AND x <> NULL`। आख़िरी हिस्सा UNKNOWN है, इसलिए पूरी condition कभी TRUE नहीं होती।

```sql
-- लक्ष्य: वे employees जो किसी के manager नहीं हैं
SELECT name
FROM employees
WHERE emp_id NOT IN (SELECT manager_id FROM employees);
-- Empty set! manager_id में NULL है (Amit की row)
```

Fix 1: subquery से NULLs हटा दें।

```sql
SELECT name
FROM employees
WHERE emp_id NOT IN (SELECT manager_id FROM employees
                     WHERE manager_id IS NOT NULL);
```

| name |
|---|
| Rahul |
| Sneha |
| Vikram |
| Neha |

Fix 2 (बेहतर): `NOT EXISTS` इस्तेमाल करें, यह NULL-safe है।

```sql
SELECT e.name
FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM employees m WHERE m.manager_id = e.emp_id);
```

Result ऊपर जैसा ही।

> **Interview tip:** "NOT IN कुछ नहीं लौटा रहा, क्यों?" classic सवाल है। जवाब: list/subquery में NULL है। NOT EXISTS इस्तेमाल करें या NULLs filter करें।

## BETWEEN: inclusive range

`col BETWEEN low AND high` यानी `col >= low AND col <= high`। **दोनों सिरे शामिल होते हैं।**

```sql
SELECT name, salary
FROM employees
WHERE salary BETWEEN 50000 AND 60000;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Rahul | 50000.00 |
| Neha | 55000.00 |

```sql
SELECT name, salary
FROM employees
WHERE salary NOT BETWEEN 50000 AND 60000;
```

| name | salary |
|---|---|
| Priya | 75000.00 |
| Sneha | 90000.00 |
| Vikram | 45000.00 |

> **Note:** क्रम मायने रखता है। `BETWEEN 60000 AND 50000` कुछ नहीं देता, क्योंकि कोई value एक साथ >= 60000 और <= 50000 नहीं हो सकती।

### Dates के साथ BETWEEN

```sql
SELECT name, hire_date
FROM employees
WHERE hire_date BETWEEN '2020-01-01' AND '2021-12-31';
```

| name | hire_date |
|---|---|
| Priya | 2020-07-15 |
| Rahul | 2021-01-10 |

`DATE` column के लिए यह safe है। `DATETIME` column के साथ यह trap है:

```sql
-- orders.created_at DATETIME है
-- '2024-01-31 18:45:00' छूट जाएगा क्योंकि '2024-01-31' का मतलब '2024-01-31 00:00:00' है
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31';

-- सही: half-open range
WHERE created_at >= '2024-01-01' AND created_at < '2024-02-01';
```

BETWEEN strings पर भी चलता है (वर्णक्रम): `name BETWEEN 'A' AND 'M'`, लेकिन ध्यान दें कि `'Mohan'`, `'M'` से बड़ा है और बाहर हो जाएगा।

## LIKE: pattern matching

| Wildcard | क्या match करता है | Example | Matches |
|---|---|---|---|
| `%` | शून्य या ज़्यादा characters | `'A%'` | Amit, Ankit, A |
| `_` | ठीक एक character | `'_a%'` | Rahul, Ravi |

```sql
-- A से शुरू
SELECT name FROM employees WHERE name LIKE 'A%';
```

| name |
|---|
| Amit |

```sql
-- a पर ख़त्म
SELECT name FROM employees WHERE name LIKE '%a';
```

| name |
|---|
| Priya |
| Sneha |
| Neha |

```sql
-- कहीं भी i हो
SELECT name FROM employees WHERE name LIKE '%i%';
```

| name |
|---|
| Amit |
| Priya |
| Vikram |

```sql
-- दूसरा अक्षर a / ठीक 4 अक्षर
SELECT name FROM employees WHERE name LIKE '_a%';     -- Rahul
SELECT name FROM employees WHERE name LIKE '____';    -- Amit, Neha
```

| Pattern | Result |
|---|---|
| `'_a%'` | Rahul |
| `'____'` | Amit, Neha |

> **Note:** Default `_ci` collation में LIKE case-insensitive है (`'a%'` भी `Amit` से match करेगा)। Case-sensitive matching के लिए `name LIKE BINARY 'a%'` या `COLLATE utf8mb4_bin` इस्तेमाल करें।

### % और _ को escape करना

अगर data में ही `%` या `_` हो तो? एक `promo_codes` table लें:

| code |
|---|
| SAVE10 |
| FLAT_50 |
| 50%OFF |
| NEWUSER |

```sql
-- गलत: '_' wildcard है, इसलिए यह 1+ character वाले हर code से match करेगा
SELECT code FROM promo_codes WHERE code LIKE '%_%';

-- सही: backslash से escape करें (default escape character)
SELECT code FROM promo_codes WHERE code LIKE '%\_%';
```

| code |
|---|
| FLAT_50 |

```sql
-- Custom escape character से literal %
SELECT code FROM promo_codes WHERE code LIKE '%!%%' ESCAPE '!';
```

| code |
|---|
| 50%OFF |

### LIKE और indexes

| Pattern | `name` पर index इस्तेमाल हो सकता है? |
|---|---|
| `'Am%'` (prefix) | हाँ, range scan बन जाता है |
| `'%it'` या `'%mi%'` | नहीं, full scan (FULLTEXT search पर विचार करें) |

[Indexes](../08_Database_Objects/02-indexes.md) देखें।

## REGEXP basics

`REGEXP` (`RLIKE` और `REGEXP_LIKE()` जैसा ही) regular expressions match करता है। LIKE के उलट, यह string में **कहीं भी** match करता है जब तक anchor न करें।

| Symbol | मतलब |
|---|---|
| `^` / `$` | string की शुरुआत / अंत |
| `.` | कोई भी एक character |
| `[abc]` / `[a-z]` | set / range से एक character |
| `a\|b` | a या b |
| `*`, `+`, `?`, `{n}` | 0+, 1+, 0 या 1, ठीक n बार |

```sql
-- नाम vowel से शुरू होता है
SELECT name FROM employees WHERE name REGEXP '^[AEIOU]';
```

| name |
|---|
| Amit |

```sql
-- नाम ठीक Amit या Neha
SELECT name FROM employees WHERE name REGEXP '^(Amit|Neha)$';
```

| name |
|---|
| Amit |
| Neha |

```sql
-- MySQL 8 functions
SELECT REGEXP_LIKE('Rahul', 'ul$')         AS ends_ul,
       REGEXP_REPLACE('98-76-54', '-', '') AS digits;
```

| ends_ul | digits |
|---|---|
| 1 | 987654 |

## Comparison table

| Operator | किसके लिए | लंबा रूप | NULL व्यवहार |
|---|---|---|---|
| `IN (a,b)` | values की list | `= a OR = b` | NULL col कभी match नहीं |
| `NOT IN (a,b)` | list को बाहर करना | `<> a AND <> b` | list में NULL = कोई row नहीं |
| `BETWEEN a AND b` | inclusive range | `>= a AND <= b` | NULL कभी match नहीं |
| `LIKE` | सरल pattern | कोई नहीं | NULL कभी match नहीं |
| `REGEXP` | जटिल pattern | कोई नहीं | NULL कभी match नहीं |

## Common mistakes

- ऐसी subquery के साथ `NOT IN` जो NULL दे सकती है।
- यह सोचना कि BETWEEN सिरों की values को बाहर रखता है।
- DATETIME column पर end date के साथ BETWEEN इस्तेमाल करना।
- Data में `_` या `%` हो तो escape करना भूल जाना।
- `LIKE 'abc'` (बिना wildcard) से contains search की उम्मीद करना; यह सिर्फ़ equality है।
- बड़े tables पर `%` से शुरू होने वाले LIKE patterns लगाना और सोचना कि धीमा क्यों है।

## Interview questions

**Q1. BETWEEN inclusive है या exclusive?**
दोनों सिरों पर inclusive: `BETWEEN 10 AND 20` में 10 और 20 दोनों शामिल हैं।

**Q2. `NOT IN` खाली result क्यों दे सकता है?**
अगर list या subquery में NULL है, तो हर comparison UNKNOWN हो जाता है। `NOT EXISTS` इस्तेमाल करें या NULLs filter करें।

**Q3. LIKE में `%` और `_` का फ़र्क?**
`%` शून्य या ज़्यादा characters से match करता है, `_` ठीक एक से।

**Q4. Column में literal `%` कैसे खोजें?**
Escape करें: `LIKE '%\%%'` या `LIKE '%!%%' ESCAPE '!'`।

**Q5. LIKE vs REGEXP?**
LIKE सिर्फ़ `%` और `_` support करता है और पूरी string match करता है। REGEXP पूरे regular expressions support करता है और कहीं भी match करता है जब तक `^`/`$` से anchor न करें।

## Quick recap

- `IN` कई ORs का छोटा रूप है।
- `NOT IN` में एक भी NULL हो तो कुछ नहीं मिलता: `NOT EXISTS` बेहतर है।
- `BETWEEN` inclusive है; DATETIME ranges के लिए `>=` और `<` इस्तेमाल करें।
- LIKE: `%` = कितने भी characters, `_` = एक character।
- Wildcards को `\` या custom `ESCAPE` character से escape करें।
- Prefix patterns (`'abc%'`) index इस्तेमाल कर सकते हैं; `'%abc'` नहीं।
- जटिल patterns के लिए `REGEXP` / `REGEXP_LIKE()`।
