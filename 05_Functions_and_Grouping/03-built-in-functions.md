# MySQL Built-in Functions

MySQL ships with ready-made functions for text, numbers, dates, type conversion and conditions. Learn the common ones and you will rarely need app-side code.

## What and why

Think of built-in functions as the tools in a kitchen: you do not build a knife every time you cook, you just pick it up. In the same way, MySQL already knows how to cut a string, round a number or add 30 days to a date. You call the function, pass inputs (arguments), and get one value back for every row.

These are **scalar (single-row) functions**: one input row gives one output value. They are different from [aggregate functions](01-aggregate-functions.md) like `SUM()` that squash many rows into one.

| Family | Examples |
|---|---|
| String | `CONCAT`, `CONCAT_WS`, `LENGTH`, `CHAR_LENGTH`, `SUBSTRING`, `REPLACE`, `UPPER`, `LOWER`, `TRIM`, `LPAD`, `LOCATE` |
| Numeric | `ROUND`, `CEIL`, `FLOOR`, `ABS`, `MOD`, `POWER` |
| Date / time | `NOW`, `CURDATE`, `DATE_ADD`, `DATE_SUB`, `DATEDIFF`, `TIMESTAMPDIFF`, `DATE_FORMAT`, `EXTRACT`, `YEAR`, `MONTH` |
| Conversion | `CAST`, `CONVERT` |
| Conditional | `IF`, `IFNULL`, `COALESCE`, `NULLIF` |

Sample table used below:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

> **Tip:** You can test any function without a table: `SELECT UPPER('hello');`

## String functions

### Joining text: CONCAT and CONCAT_WS

```sql
SELECT CONCAT('Aarav', ' ', 'Kumar')            AS full_name,
       CONCAT('Aarav', NULL)                     AS with_null,
       CONCAT_WS('-', '2024', '01', NULL, '15')  AS with_separator;
```

| full_name | with_null | with_separator |
|---|---|---|
| Aarav Kumar | NULL | 2024-01-15 |

- `CONCAT()` returns `NULL` if **any** argument is `NULL`.
- `CONCAT_WS(separator, ...)` ("with separator") puts the separator between values and **skips** `NULL`s.

### LENGTH vs CHAR_LENGTH

```sql
SELECT LENGTH('café')       AS bytes_cafe,
       CHAR_LENGTH('café')  AS chars_cafe,
       LENGTH('नमस्ते')      AS bytes_hindi,
       CHAR_LENGTH('नमस्ते') AS chars_hindi;
```

| bytes_cafe | chars_cafe | bytes_hindi | chars_hindi |
|---|---|---|---|
| 5 | 4 | 18 | 6 |

| Function | Counts | Use when |
|---|---|---|
| `LENGTH()` | bytes | storage size, binary data |
| `CHAR_LENGTH()` | characters | validation like "name must be 3+ letters" |

> **Interview tip:** With `utf8mb4`, one character can take 1 to 4 bytes, so `LENGTH()` and `CHAR_LENGTH()` differ for non-English text.

### Cutting and searching: SUBSTRING, LOCATE, REPLACE

```sql
SELECT SUBSTRING('Flipkart', 1, 4)          AS first_four,
       SUBSTRING('Flipkart', -4)            AS last_four,
       LOCATE('kart', 'Flipkart')           AS pos,
       LOCATE('z', 'Flipkart')              AS not_found,
       REPLACE('2024/01/15', '/', '-')      AS fixed_date;
```

| first_four | last_four | pos | not_found | fixed_date |
|---|---|---|---|---|
| Flip | kart | 5 | 0 | 2024-01-15 |

- `SUBSTRING(str, start, len)` — positions start at **1**, not 0. A negative start counts from the end. `SUBSTR()` and `MID()` are synonyms.
- `LOCATE(sub, str)` returns the position, or `0` if not found.
- `REPLACE(str, from, to)` replaces **all** occurrences and is case-sensitive.

### Case, trimming and padding

```sql
SELECT UPPER('mysql')                     AS up,
       LOWER('MySQL')                     AS low,
       TRIM('   hello   ')                AS trimmed,
       TRIM(LEADING '0' FROM '00042')     AS no_zeros,
       LPAD('42', 5, '0')                 AS padded,
       RPAD('Hi', 5, '*')                 AS rpadded;
```

| up | low | trimmed | no_zeros | padded | rpadded |
|---|---|---|---|---|---|
| MYSQL | mysql | hello | 42 | 00042 | Hi*** |

`LTRIM()` / `RTRIM()` remove spaces from only one side.

### On a real table

```sql
SELECT emp_id,
       CONCAT('EMP', LPAD(emp_id, 3, '0')) AS emp_code,
       UPPER(name)                          AS name_upper,
       LEFT(name, 3)                        AS short_name,
       CHAR_LENGTH(name)                    AS name_len
FROM employees
WHERE dept_id = 20;
```

| emp_id | emp_code | name_upper | short_name | name_len |
|---|---|---|---|---|
| 1 | EMP001 | AARAV | Aar | 5 |
| 2 | EMP002 | PRIYA | Pri | 5 |

## Numeric functions

```sql
SELECT ROUND(123.456, 2)   AS r2,
       ROUND(123.456)      AS r0,
       ROUND(123.456, -1)  AS r_tens,
       TRUNCATE(123.456, 1) AS t1,
       CEIL(4.1)           AS ceil_val,
       FLOOR(4.9)          AS floor_val,
       FLOOR(-4.1)         AS floor_neg,
       ABS(-15)            AS abs_val,
       MOD(17, 5)          AS mod_val,
       POWER(2, 10)        AS pow_val;
```

| r2 | r0 | r_tens | t1 | ceil_val | floor_val | floor_neg | abs_val | mod_val | pow_val |
|---|---|---|---|---|---|---|---|---|---|
| 123.46 | 123 | 120 | 123.4 | 5 | 4 | -5 | 15 | 2 | 1024 |

| Function | 4.6 | -4.6 | Rule |
|---|---|---|---|
| `ROUND(x)` | 5 | -5 | nearest; .5 goes away from zero |
| `TRUNCATE(x, 0)` | 4 | -4 | just chop decimals |
| `CEIL(x)` | 5 | -4 | next integer up |
| `FLOOR(x)` | 4 | -5 | next integer down |

`CEILING()` = `CEIL()`, `POW()` = `POWER()`, and `17 % 5` = `MOD(17, 5)`.

Monthly salary, rounded to paise:

```sql
SELECT name, salary, ROUND(salary / 12, 2) AS monthly
FROM employees;
```

| name | salary | monthly |
|---|---|---|
| Aarav | 90000 | 7500.00 |
| Priya | 75000 | 6250.00 |
| Rohan | 50000 | 4166.67 |
| Sneha | 45000 | 3750.00 |
| Vikram | 55000 | 4583.33 |
| Neha | 40000 | 3333.33 |

Even-numbered employee IDs with `MOD`:

```sql
SELECT emp_id, name FROM employees WHERE MOD(emp_id, 2) = 0;
```

| emp_id | name |
|---|---|
| 2 | Priya |
| 4 | Sneha |
| 6 | Neha |

## Date and time functions

| Function | Returns | Example output |
|---|---|---|
| `NOW()` | current date + time | 2026-11-28 10:30:00 |
| `CURDATE()` | current date | 2026-11-28 |
| `CURTIME()` | current time | 10:30:00 |

> **Note:** `NOW()` and `CURDATE()` change every time you run them, so your output will differ.

### Adding, subtracting and differences

```sql
SELECT DATE_ADD('2024-01-31', INTERVAL 1 MONTH)          AS plus_month,
       DATE_SUB('2024-03-15', INTERVAL 10 DAY)           AS minus_days,
       DATEDIFF('2024-03-01', '2024-02-01')              AS days_between,
       TIMESTAMPDIFF(YEAR, '2019-04-10', '2024-04-09')   AS full_years;
```

| plus_month | minus_days | days_between | full_years |
|---|---|---|---|
| 2024-02-29 | 2024-03-05 | 29 | 4 |

- `DATE_ADD` is smart about month ends: Jan 31 + 1 month = Feb 29 (2024 is a leap year).
- `DATEDIFF(later, earlier)` gives **days only**. Swap the arguments and you get a negative number.
- `TIMESTAMPDIFF(unit, start, end)` supports `SECOND`, `MINUTE`, `HOUR`, `DAY`, `MONTH`, `YEAR`... and counts only **complete** units (4 years, not 5, above).

| | DATEDIFF | TIMESTAMPDIFF |
|---|---|---|
| Unit | always days | any unit you choose |
| Argument order | (end, start) | (unit, start, end) |

### Formatting and extracting parts

```sql
SELECT DATE_FORMAT('2024-01-15', '%d-%m-%Y')       AS indian_style,
       DATE_FORMAT('2024-01-15', '%W, %M %e, %Y')  AS long_style,
       EXTRACT(YEAR FROM '2024-01-15')             AS yr,
       MONTH('2024-01-15')                         AS mon,
       DAYNAME('2024-01-15')                       AS day_name;
```

| indian_style | long_style | yr | mon | day_name |
|---|---|---|---|---|
| 15-01-2024 | Monday, January 15, 2024 | 2024 | 1 | Monday |

Common format codes: `%d` day (01-31), `%m` month (01-12), `%b` Jan, `%M` January, `%Y` 2024, `%y` 24, `%H:%i:%s` time, `%W` weekday name.

### On a real table

```sql
SELECT name,
       YEAR(hire_date)                                AS hire_year,
       DATE_FORMAT(hire_date, '%d %b %Y')             AS joined_on,
       TIMESTAMPDIFF(YEAR, hire_date, '2025-01-01')   AS years_on_1_jan_2025
FROM employees;
```

| name | hire_year | joined_on | years_on_1_jan_2025 |
|---|---|---|---|
| Aarav | 2019 | 10 Apr 2019 | 5 |
| Priya | 2020 | 15 Jun 2020 | 4 |
| Rohan | 2021 | 20 Jan 2021 | 3 |
| Sneha | 2022 | 01 Mar 2022 | 2 |
| Vikram | 2021 | 11 Aug 2021 | 3 |
| Neha | 2023 | 14 Feb 2023 | 1 |

> **Tip:** `WHERE YEAR(hire_date) = 2021` works, but wrapping a column in a function stops MySQL from using an index on it. Prefer a range: `WHERE hire_date >= '2021-01-01' AND hire_date < '2022-01-01'`. See [Indexes](../08_Database_Objects/02-indexes.md).

## Conversion functions: CAST and CONVERT

```sql
SELECT CAST('123' AS UNSIGNED)          AS to_number,
       CAST(10/3 AS DECIMAL(5,2))       AS to_decimal,
       CAST('2024-01-15' AS DATE)       AS to_date,
       CONVERT('456', SIGNED)           AS convert_number,
       '10' + 5                         AS implicit;
```

| to_number | to_decimal | to_date | convert_number | implicit |
|---|---|---|---|---|
| 123 | 3.33 | 2024-01-15 | 456 | 15 |

- Allowed target types: `CHAR`, `DATE`, `DATETIME`, `TIME`, `DECIMAL(p,s)`, `SIGNED`, `UNSIGNED`, `BINARY`, `JSON`, `DOUBLE`, `FLOAT`.
- `CAST(x AS INT)` is an **error** in MySQL; use `SIGNED` or `UNSIGNED`.
- `CONVERT(expr, type)` does the same as `CAST`; `CONVERT(expr USING utf8mb4)` changes the character set.
- MySQL also converts silently (`'10' + 5 = 15`), and `'12abc' + 0` becomes `12` with a warning. Do not rely on it.

| | CAST | CONVERT |
|---|---|---|
| Syntax | `CAST(x AS type)` | `CONVERT(x, type)` or `CONVERT(x USING charset)` |
| Standard SQL | Yes | MySQL-specific form |
| Charset change | No | Yes, with `USING` |

## Conditional functions

### IF(condition, value_if_true, value_if_false)

```sql
SELECT name, salary,
       IF(salary >= 60000, 'High', 'Normal') AS band
FROM employees;
```

| name | salary | band |
|---|---|---|
| Aarav | 90000 | High |
| Priya | 75000 | High |
| Rohan | 50000 | Normal |
| Sneha | 45000 | Normal |
| Vikram | 55000 | Normal |
| Neha | 40000 | Normal |

For more than two branches use a [CASE expression](../03_Querying_Data/06-case-expression.md).

### IFNULL, COALESCE, NULLIF

```sql
SELECT name,
       IFNULL(dept_id, 'Not assigned')     AS dept,
       COALESCE(manager_id, 'Top boss')    AS manager
FROM employees;
```

| name | dept | manager |
|---|---|---|
| Aarav | 20 | Top boss |
| Priya | 20 | 1 |
| Rohan | 30 | 1 |
| Sneha | 10 | 1 |
| Vikram | 30 | 3 |
| Neha | Not assigned | 1 |

```sql
SELECT COALESCE(NULL, NULL, 'first', 'second') AS coalesce_val,
       NULLIF(10, 10)                          AS same_values,
       NULLIF(10, 5)                           AS different_values,
       100 / NULLIF(0, 0)                      AS safe_divide;
```

| coalesce_val | same_values | different_values | safe_divide |
|---|---|---|---|
| first | NULL | 10 | NULL |

| Function | Arguments | Returns |
|---|---|---|
| `IFNULL(a, b)` | exactly 2 | `a` if not NULL, else `b` (MySQL only) |
| `COALESCE(a, b, c, ...)` | 1 or more | first non-NULL value (standard SQL) |
| `NULLIF(a, b)` | exactly 2 | `NULL` if `a = b`, else `a` |
| `IF(cond, x, y)` | exactly 3 | `x` if cond is true, else `y` |

More on NULLs in [NULL handling](../03_Querying_Data/05-null-handling.md).

## Common mistakes

- Using `CONCAT()` on a nullable column and getting a whole `NULL` result. Use `CONCAT_WS()` or wrap with `IFNULL(col, '')`.
- Using `LENGTH()` for character validation on Hindi or emoji text. Use `CHAR_LENGTH()`.
- Expecting `SUBSTRING()` to start at 0. MySQL strings start at position 1.
- Swapping the arguments of `DATEDIFF()` and getting negative numbers.
- Writing `CAST(x AS INT)`; MySQL wants `SIGNED` / `UNSIGNED`.
- Wrapping indexed columns in functions inside `WHERE` (`YEAR(hire_date) = 2021`) and killing index use.
- Comparing dates stored as strings in a non `YYYY-MM-DD` format; convert with `STR_TO_DATE()` first.

## Interview questions

**Q1. What is the difference between LENGTH() and CHAR_LENGTH()?**
`LENGTH()` returns bytes, `CHAR_LENGTH()` returns characters. They differ for multi-byte text such as `'नमस्ते'` (18 bytes, 6 characters).

**Q2. IFNULL vs COALESCE?**
`IFNULL` takes exactly two arguments and is MySQL-specific. `COALESCE` takes any number and returns the first non-NULL; it is standard SQL.

**Q3. What does NULLIF do and where is it useful?**
`NULLIF(a, b)` returns NULL when `a = b`, else `a`. Classic use: `x / NULLIF(y, 0)` to avoid divide-by-zero.

**Q4. How do you get the number of full years between two dates?**
`TIMESTAMPDIFF(YEAR, start_date, end_date)`. `DATEDIFF` only returns days.

**Q5. ROUND vs TRUNCATE vs CEIL vs FLOOR for 4.6?**
5, 4, 5, 4. For -4.6: -5, -4, -4, -5.

**Q6. What does CONCAT return if one argument is NULL?**
`NULL`. `CONCAT_WS` skips NULLs instead.

## Quick recap

- Built-in scalar functions return one value per row; aggregates return one value per group.
- String: `CONCAT_WS` skips NULLs, `CHAR_LENGTH` counts characters, positions start at 1.
- Numeric: `ROUND` rounds, `TRUNCATE` chops, `CEIL` goes up, `FLOOR` goes down.
- Dates: `DATE_ADD`/`DATE_SUB` with `INTERVAL`, `DATEDIFF` for days, `TIMESTAMPDIFF` for any unit, `DATE_FORMAT` for display.
- Conversion: `CAST(x AS SIGNED/DECIMAL/DATE)`; there is no `AS INT`.
- Conditional: `IF`, `IFNULL`, `COALESCE` (first non-NULL), `NULLIF` (safe division).
- Avoid functions on indexed columns in `WHERE`.
