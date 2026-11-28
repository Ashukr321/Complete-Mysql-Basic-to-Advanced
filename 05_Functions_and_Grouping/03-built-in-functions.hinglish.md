# MySQL ke Built-in Functions

MySQL mein text, numbers, dates, type conversion aur conditions ke liye ready-made functions milte hain. Common wale seekh lo, toh app-side code ki zaroorat kam padegi.

## Kya aur kyun

Built-in functions ko kitchen ke tools jaisa socho: har baar khana banate waqt naya chaaku nahi banate, bas utha lete ho. Waise hi MySQL ko pehle se pata hai ki string kaise kaatni hai, number kaise round karna hai, ya date mein 30 din kaise jodne hain. Aap function call karte ho, inputs (arguments) dete ho, aur har row ke liye ek value wapas milti hai.

Ye **scalar (single-row) functions** hain: ek input row se ek output value. Ye [aggregate functions](01-aggregate-functions.md) jaise `SUM()` se alag hain, jo bahut saari rows ko ek value mein badal dete hain.

| Family | Examples |
|---|---|
| String | `CONCAT`, `CONCAT_WS`, `LENGTH`, `CHAR_LENGTH`, `SUBSTRING`, `REPLACE`, `UPPER`, `LOWER`, `TRIM`, `LPAD`, `LOCATE` |
| Numeric | `ROUND`, `CEIL`, `FLOOR`, `ABS`, `MOD`, `POWER` |
| Date / time | `NOW`, `CURDATE`, `DATE_ADD`, `DATE_SUB`, `DATEDIFF`, `TIMESTAMPDIFF`, `DATE_FORMAT`, `EXTRACT`, `YEAR`, `MONTH` |
| Conversion | `CAST`, `CONVERT` |
| Conditional | `IF`, `IFNULL`, `COALESCE`, `NULLIF` |

Neeche ye sample table use hogi:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

> **Tip:** Kisi bhi function ko bina table ke test kar sakte ho: `SELECT UPPER('hello');`

## String functions

### Text jodna: CONCAT aur CONCAT_WS

```sql
SELECT CONCAT('Aarav', ' ', 'Kumar')            AS full_name,
       CONCAT('Aarav', NULL)                     AS with_null,
       CONCAT_WS('-', '2024', '01', NULL, '15')  AS with_separator;
```

| full_name | with_null | with_separator |
|---|---|---|
| Aarav Kumar | NULL | 2024-01-15 |

- `CONCAT()` `NULL` return karta hai agar **koi bhi** argument `NULL` ho.
- `CONCAT_WS(separator, ...)` ("with separator") values ke beech separator lagata hai aur `NULL` ko **skip** kar deta hai.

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

| Function | Kya ginta hai | Kab use karein |
|---|---|---|
| `LENGTH()` | bytes | storage size, binary data |
| `CHAR_LENGTH()` | characters | validation jaise "name kam se kam 3 letters ka ho" |

> **Interview tip:** `utf8mb4` mein ek character 1 se 4 bytes le sakta hai, isliye non-English text ke liye `LENGTH()` aur `CHAR_LENGTH()` alag result dete hain.

### Kaatna aur dhoondhna: SUBSTRING, LOCATE, REPLACE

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

- `SUBSTRING(str, start, len)` — position **1** se shuru hoti hai, 0 se nahi. Negative start end se ginta hai. `SUBSTR()` aur `MID()` iske synonyms hain.
- `LOCATE(sub, str)` position deta hai, nahi mila toh `0`.
- `REPLACE(str, from, to)` **saare** occurrences replace karta hai aur case-sensitive hai.

### Case, trimming aur padding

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

`LTRIM()` / `RTRIM()` sirf ek side se spaces hatate hain.

### Real table par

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
| `ROUND(x)` | 5 | -5 | nearest; .5 zero se door jaata hai |
| `TRUNCATE(x, 0)` | 4 | -4 | decimals bas kaat do |
| `CEIL(x)` | 5 | -4 | upar wala next integer |
| `FLOOR(x)` | 4 | -5 | neeche wala next integer |

`CEILING()` = `CEIL()`, `POW()` = `POWER()`, aur `17 % 5` = `MOD(17, 5)`.

Monthly salary, paise tak round karke:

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

`MOD` se even employee IDs:

```sql
SELECT emp_id, name FROM employees WHERE MOD(emp_id, 2) = 0;
```

| emp_id | name |
|---|---|
| 2 | Priya |
| 4 | Sneha |
| 6 | Neha |

## Date aur time functions

| Function | Kya return karta hai | Example output |
|---|---|---|
| `NOW()` | current date + time | 2026-11-28 10:30:00 |
| `CURDATE()` | current date | 2026-11-28 |
| `CURTIME()` | current time | 10:30:00 |

> **Note:** `NOW()` aur `CURDATE()` har run par badalte hain, isliye aapka output alag hoga.

### Jodna, ghatana aur difference

```sql
SELECT DATE_ADD('2024-01-31', INTERVAL 1 MONTH)          AS plus_month,
       DATE_SUB('2024-03-15', INTERVAL 10 DAY)           AS minus_days,
       DATEDIFF('2024-03-01', '2024-02-01')              AS days_between,
       TIMESTAMPDIFF(YEAR, '2019-04-10', '2024-04-09')   AS full_years;
```

| plus_month | minus_days | days_between | full_years |
|---|---|---|---|
| 2024-02-29 | 2024-03-05 | 29 | 4 |

- `DATE_ADD` month-end ko smartly handle karta hai: Jan 31 + 1 month = Feb 29 (2024 leap year hai).
- `DATEDIFF(later, earlier)` **sirf days** deta hai. Arguments ulte karoge toh negative number aayega.
- `TIMESTAMPDIFF(unit, start, end)` `SECOND`, `MINUTE`, `HOUR`, `DAY`, `MONTH`, `YEAR`... support karta hai aur sirf **complete** units ginta hai (upar 4 years, 5 nahi).

| | DATEDIFF | TIMESTAMPDIFF |
|---|---|---|
| Unit | hamesha days | jo unit aap chuno |
| Argument order | (end, start) | (unit, start, end) |

### Format karna aur parts nikalna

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

Common format codes: `%d` day (01-31), `%m` month (01-12), `%b` Jan, `%M` January, `%Y` 2024, `%y` 24, `%H:%i:%s` time, `%W` weekday ka naam.

### Real table par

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

> **Tip:** `WHERE YEAR(hire_date) = 2021` chalta hai, lekin column ko function mein lapetne se MySQL us column ka index use nahi kar paata. Range likho: `WHERE hire_date >= '2021-01-01' AND hire_date < '2022-01-01'`. Dekho [Indexes](../08_Database_Objects/02-indexes.md).

## Conversion functions: CAST aur CONVERT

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
- MySQL mein `CAST(x AS INT)` **error** deta hai; `SIGNED` ya `UNSIGNED` use karo.
- `CONVERT(expr, type)` wahi kaam karta hai jo `CAST`; `CONVERT(expr USING utf8mb4)` character set badalta hai.
- MySQL chupchaap bhi convert karta hai (`'10' + 5 = 15`), aur `'12abc' + 0` warning ke saath `12` ban jaata hai. Is par bharosa mat karo.

| | CAST | CONVERT |
|---|---|---|
| Syntax | `CAST(x AS type)` | `CONVERT(x, type)` ya `CONVERT(x USING charset)` |
| Standard SQL | Haan | MySQL-specific form |
| Charset change | Nahi | Haan, `USING` ke saath |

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

Do se zyada branches ke liye [CASE expression](../03_Querying_Data/06-case-expression.md) use karo.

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

| Function | Arguments | Return |
|---|---|---|
| `IFNULL(a, b)` | exactly 2 | `a` agar NULL nahi, warna `b` (sirf MySQL) |
| `COALESCE(a, b, c, ...)` | 1 ya zyada | pehli non-NULL value (standard SQL) |
| `NULLIF(a, b)` | exactly 2 | `a = b` ho toh `NULL`, warna `a` |
| `IF(cond, x, y)` | exactly 3 | cond true ho toh `x`, warna `y` |

NULLs ke baare mein aur: [NULL handling](../03_Querying_Data/05-null-handling.md).

## Common mistakes

- Nullable column par `CONCAT()` lagana aur poora result `NULL` paana. `CONCAT_WS()` use karo ya `IFNULL(col, '')` se wrap karo.
- Hindi ya emoji text ki character validation ke liye `LENGTH()` use karna. `CHAR_LENGTH()` use karo.
- Ye sochna ki `SUBSTRING()` 0 se start hota hai. MySQL strings position 1 se shuru hoti hain.
- `DATEDIFF()` ke arguments ulte dena aur negative number paana.
- `CAST(x AS INT)` likhna; MySQL ko `SIGNED` / `UNSIGNED` chahiye.
- `WHERE` mein indexed column ko function mein lapetna (`YEAR(hire_date) = 2021`) aur index use khatam kar dena.
- Non `YYYY-MM-DD` format wali string dates compare karna; pehle `STR_TO_DATE()` se convert karo.

## Interview questions

**Q1. LENGTH() aur CHAR_LENGTH() mein kya fark hai?**
`LENGTH()` bytes return karta hai, `CHAR_LENGTH()` characters. Multi-byte text jaise `'नमस्ते'` (18 bytes, 6 characters) mein dono alag hote hain.

**Q2. IFNULL vs COALESCE?**
`IFNULL` exactly do arguments leta hai aur MySQL-specific hai. `COALESCE` kitne bhi arguments leta hai aur pehli non-NULL value deta hai; ye standard SQL hai.

**Q3. NULLIF kya karta hai aur kahan kaam aata hai?**
`NULLIF(a, b)` `a = b` hone par NULL deta hai, warna `a`. Classic use: divide-by-zero se bachne ke liye `x / NULLIF(y, 0)`.

**Q4. Do dates ke beech full years kaise nikaloge?**
`TIMESTAMPDIFF(YEAR, start_date, end_date)`. `DATEDIFF` sirf days deta hai.

**Q5. 4.6 ke liye ROUND vs TRUNCATE vs CEIL vs FLOOR?**
5, 4, 5, 4. -4.6 ke liye: -5, -4, -4, -5.

**Q6. Agar ek argument NULL ho toh CONCAT kya return karta hai?**
`NULL`. `CONCAT_WS` NULLs ko skip kar deta hai.

## Quick recap

- Built-in scalar functions har row ke liye ek value dete hain; aggregates har group ke liye ek value.
- String: `CONCAT_WS` NULLs skip karta hai, `CHAR_LENGTH` characters ginta hai, positions 1 se start hoti hain.
- Numeric: `ROUND` round karta hai, `TRUNCATE` kaatta hai, `CEIL` upar, `FLOOR` neeche.
- Dates: `INTERVAL` ke saath `DATE_ADD`/`DATE_SUB`, days ke liye `DATEDIFF`, kisi bhi unit ke liye `TIMESTAMPDIFF`, display ke liye `DATE_FORMAT`.
- Conversion: `CAST(x AS SIGNED/DECIMAL/DATE)`; `AS INT` nahi hota.
- Conditional: `IF`, `IFNULL`, `COALESCE` (pehli non-NULL), `NULLIF` (safe division).
- `WHERE` mein indexed columns par functions lagane se bacho.
