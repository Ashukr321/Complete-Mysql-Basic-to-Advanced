# WHERE और Operators समझें

WHERE conditions के आधार पर rows filter करता है। Comparison, logical (AND, OR, NOT) और arithmetic operators, उनकी precedence और backticks का इस्तेमाल सीखें।

## WHERE क्या है और क्यों ज़रूरी है

मान लीजिए एक bank clerk के पास हर account का ledger है। Customer कहता है, "1 लाख से ज़्यादा balance वाले accounts दिखाइए"। Clerk हर account नहीं पढ़ता, सिर्फ़ मिलते-जुलते वाले। `WHERE` वही filter है: सिर्फ़ वे rows रखता है जिनके लिए condition **TRUE** हो।

```sql
SELECT columns
FROM table
WHERE condition;
```

WHERE `UPDATE` और `DELETE` के साथ भी काम करता है ([INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) देखें)। वहाँ भूल गए तो हर row बदल जाएगी।

हम [SELECT and DISTINCT](01-select-and-distinct.md) वाला ही `employees` table इस्तेमाल करेंगे:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## Comparison operators

| Operator | मतलब | Example |
|---|---|---|
| `=` | बराबर | `dept_id = 10` |
| `<>` या `!=` | बराबर नहीं | `dept_id <> 10` |
| `>` / `<` | बड़ा / छोटा | `salary > 50000` |
| `>=` / `<=` | बड़ा या बराबर / छोटा या बराबर | `salary <= 60000` |
| `<=>` | NULL-safe equal | `manager_id <=> NULL` |

```sql
SELECT name, salary
FROM employees
WHERE salary > 55000;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Priya | 75000.00 |
| Sneha | 90000.00 |

### Text और dates compare करना

Strings और dates single quotes में लिखे जाते हैं। Dates `'YYYY-MM-DD'` format में।

```sql
-- 2021 या उसके बाद join करने वाले employees
SELECT name, hire_date
FROM employees
WHERE hire_date >= '2021-01-01';
```

| name | hire_date |
|---|---|
| Rahul | 2021-01-10 |
| Vikram | 2022-03-05 |
| Neha | 2023-06-01 |

> **Note:** Default collation (`utf8mb4_0900_ai_ci`) में string comparison case-insensitive होता है: `WHERE name = 'amit'` भी `Amit` से match करेगा।

### `<>` के साथ NULL का surprise

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id <> 10;
```

| name | dept_id |
|---|---|
| Priya | 20 |
| Sneha | 30 |
| Vikram | 20 |

Neha (dept_id NULL) गायब है। `NULL <> 10` TRUE नहीं, UNKNOWN होता है, और WHERE सिर्फ़ TRUE rows रखता है। उसे शामिल करने के लिए `IS NULL` लगाएँ। विस्तार [NULL handling](05-null-handling.md) में।

## Logical operators: AND, OR, NOT

| Operator | Row कब रखी जाती है |
|---|---|
| `AND` (`&&`) | **दोनों** conditions TRUE हों |
| `OR` (`\|\|`) | **कम से कम एक** condition TRUE हो |
| `NOT` (`!`) | condition FALSE हो |

```sql
-- AND: Sales department AND salary 50000 से ज़्यादा
SELECT name FROM employees
WHERE dept_id = 20 AND salary > 50000;
```

| name |
|---|
| Priya |

```sql
-- OR: Engineering या बहुत ज़्यादा salary
SELECT name FROM employees
WHERE dept_id = 10 OR salary > 80000;
```

| name |
|---|
| Amit |
| Rahul |
| Sneha |

```sql
-- NOT: department 10 के बाहर सब (NULL फिर से बाहर)
SELECT name FROM employees
WHERE NOT dept_id = 10;
```

| name |
|---|
| Priya |
| Sneha |
| Vikram |

### NULL के साथ truth table (three-valued logic)

| A | B | A AND B | A OR B |
|---|---|---|---|
| TRUE | NULL | NULL | TRUE |
| FALSE | NULL | FALSE | NULL |
| NULL | NULL | NULL | NULL |

`NOT NULL` भी NULL ही रहता है।

## Operator precedence

MySQL operators को इस क्रम में evaluate करता है (सबसे ऊपर पहले):

| Priority | Operators |
|---|---|
| 1 | `()` parentheses |
| 2 | unary `-`, `!` |
| 3 | `*`, `/`, `DIV`, `%`, `MOD` |
| 4 | `+`, `-` |
| 5 | comparisons `=`, `<>`, `<`, `>`, `IS`, `LIKE`, `IN`, `BETWEEN` |
| 6 | `NOT` |
| 7 | `AND` |
| 8 | `OR` |

**AND, OR से पहले evaluate होता है।** यह WHERE का सबसे आम bug है:

```sql
-- चाहते थे: (dept 10 या 20) जिनकी salary 70000 से ज़्यादा
SELECT name FROM employees
WHERE dept_id = 10 OR dept_id = 20 AND salary > 70000;
-- असल में ऐसे पढ़ा गया: dept_id = 10 OR (dept_id = 20 AND salary > 70000)
```

| name |
|---|
| Amit |
| Priya |
| Rahul |

```sql
-- Parentheses से ठीक किया
SELECT name FROM employees
WHERE (dept_id = 10 OR dept_id = 20) AND salary > 70000;
```

| name |
|---|
| Priya |

> **Tip:** जब भी AND और OR मिलाएँ, parentheses ज़रूर लगाएँ। इनकी कोई कीमत नहीं और सारा भ्रम ख़त्म।

## Arithmetic operators

| Operator | मतलब | `SELECT` | Result |
|---|---|---|---|
| `+` | जोड़ | `7 + 2` | 9 |
| `-` | घटाव | `7 - 2` | 5 |
| `*` | गुणा | `7 * 2` | 14 |
| `/` | भाग (decimal) | `7 / 2` | 3.5000 |
| `DIV` | integer भाग | `7 DIV 2` | 3 |
| `%` / `MOD` | शेषफल | `7 % 2` | 1 |

```sql
-- WHERE में arithmetic: 20% tax के बाद salary 50000 से ज़्यादा
SELECT name, salary * 0.8 AS after_tax
FROM employees
WHERE salary * 0.8 > 50000;
```

| name | after_tax |
|---|---|
| Priya | 60000.000 |
| Sneha | 72000.000 |

```sql
-- MOD से even emp_id
SELECT emp_id, name FROM employees WHERE emp_id % 2 = 0;
```

| emp_id | name |
|---|---|
| 2 | Priya |
| 4 | Sneha |
| 6 | Neha |

> **Note:** MySQL में zero से भाग देने पर error नहीं, NULL मिलता है (warning के साथ), जैसे `SELECT 10 / 0;` NULL देता है। NULL के साथ कोई भी arithmetic भी NULL देता है।

## Identifiers के लिए backticks

Backticks `` ` `` **identifiers** (table और column के नाम) को quote करते हैं। Single quotes `'...'` **string values** के लिए हैं।

Backticks तब चाहिए जब नाम reserved word हो या उसमें spaces/special characters हों:

```sql
CREATE TABLE `order` (
  `order id` INT,
  `select`   VARCHAR(20)
);

SELECT `order id`, `select`
FROM `order`
WHERE `select` = 'express';
```

| Quote | किसके लिए | Example |
|---|---|---|
| `` `name` `` | identifiers | `` `order` `` |
| `'text'` | string literals | `'Amit'` |
| `"text"` | default में strings (identifiers सिर्फ़ `ANSI_QUOTES` mode में) | `"Amit"` |

> **Tip:** Best practice: नामों में reserved words और spaces से बचें (`orders`, `order_id`), ताकि backticks की ज़रूरत ही न पड़े।

## Common mistakes

- AND/OR को बिना parentheses मिलाना।
- `WHERE dept_id = NULL` लिखना (हमेशा UNKNOWN); `IS NULL` इस्तेमाल करें।
- उम्मीद करना कि `<>` या `NOT` NULL rows लौटाएगा।
- Column के नाम के लिए single quotes: `WHERE 'name' = 'Amit'` दो strings compare करता है, column नहीं।
- WHERE में indexed column पर function लगाना (जैसे `YEAR(hire_date) = 2021`), इससे index इस्तेमाल नहीं होता; range इस्तेमाल करें।

## Interview questions

**Q1. AND और OR में किसकी precedence ज़्यादा है?**
AND की। `a OR b AND c` को `a OR (b AND c)` पढ़ा जाता है। स्पष्ट रहने के लिए parentheses लगाएँ।

**Q2. `WHERE col <> 5` NULL वाली rows क्यों नहीं देता?**
NULL से comparison UNKNOWN देता है, और WHERE सिर्फ़ TRUE rows रखता है।

**Q3. `/` और `DIV` में क्या फ़र्क है?**
`/` decimal result देता है (7/2 = 3.5000), `DIV` integer हिस्सा देता है (7 DIV 2 = 3)।

**Q4. Backticks कब चाहिए?**
जब identifier reserved word हो या उसमें spaces/special characters हों, जैसे `` `order` `` या `` `order id` ``।

**Q5. MySQL में zero से भाग देने पर क्या होता है?**
Warning के साथ NULL लौटता है (strict mode में INSERT/UPDATE के अंदर error आ सकता है)।

## Quick recap

- WHERE वही rows रखता है जिनकी condition TRUE हो।
- Comparison: `=`, `<>`/`!=`, `<`, `>`, `<=`, `>=`, `<=>`।
- AND को दोनों चाहिए, OR को एक, NOT condition उलट देता है।
- AND, OR से पहले evaluate होता है: parentheses लगाएँ।
- NULL comparison UNKNOWN देता है, इसलिए वे rows filter हो जाती हैं।
- Arithmetic: `+ - * /`, integer division के लिए `DIV`, शेषफल के लिए `%`/`MOD`।
- Backticks identifiers को quote करते हैं; single quotes strings को।
