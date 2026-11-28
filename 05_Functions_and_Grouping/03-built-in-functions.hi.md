# MySQL के Built-in Functions

MySQL में text, numbers, dates, type conversion और conditions के लिए तैयार functions मिलते हैं। आम functions सीख लें तो app-side code की ज़रूरत कम पड़ती है।

## क्या और क्यों

Built-in functions को रसोई के औज़ारों की तरह समझें: हर बार खाना बनाते समय नया चाकू नहीं बनाते, बस उठा लेते हैं। इसी तरह MySQL पहले से जानता है कि string कैसे काटनी है, number कैसे round करना है, या date में 30 दिन कैसे जोड़ने हैं। आप function call करते हैं, inputs (arguments) देते हैं, और हर row के लिए एक value वापस मिलती है।

ये **scalar (single-row) functions** हैं: एक input row से एक output value। ये [aggregate functions](01-aggregate-functions.md) जैसे `SUM()` से अलग हैं, जो कई rows को एक value में बदल देते हैं।

| Family | उदाहरण |
|---|---|
| String | `CONCAT`, `CONCAT_WS`, `LENGTH`, `CHAR_LENGTH`, `SUBSTRING`, `REPLACE`, `UPPER`, `LOWER`, `TRIM`, `LPAD`, `LOCATE` |
| Numeric | `ROUND`, `CEIL`, `FLOOR`, `ABS`, `MOD`, `POWER` |
| Date / time | `NOW`, `CURDATE`, `DATE_ADD`, `DATE_SUB`, `DATEDIFF`, `TIMESTAMPDIFF`, `DATE_FORMAT`, `EXTRACT`, `YEAR`, `MONTH` |
| Conversion | `CAST`, `CONVERT` |
| Conditional | `IF`, `IFNULL`, `COALESCE`, `NULLIF` |

नीचे यह sample table इस्तेमाल होगी:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

> **Tip:** किसी भी function को बिना table के test कर सकते हैं: `SELECT UPPER('hello');`

## String functions

### Text जोड़ना: CONCAT और CONCAT_WS

```sql
SELECT CONCAT('Aarav', ' ', 'Kumar')            AS full_name,
       CONCAT('Aarav', NULL)                     AS with_null,
       CONCAT_WS('-', '2024', '01', NULL, '15')  AS with_separator;
```

| full_name | with_null | with_separator |
|---|---|---|
| Aarav Kumar | NULL | 2024-01-15 |

- अगर **कोई भी** argument `NULL` हो तो `CONCAT()` `NULL` लौटाता है।
- `CONCAT_WS(separator, ...)` ("with separator") values के बीच separator लगाता है और `NULL` को **छोड़** देता है।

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

| Function | क्या गिनता है | कब इस्तेमाल करें |
|---|---|---|
| `LENGTH()` | bytes | storage size, binary data |
| `CHAR_LENGTH()` | characters | validation, जैसे "name कम से कम 3 अक्षर का हो" |

> **Interview tip:** `utf8mb4` में एक character 1 से 4 bytes ले सकता है, इसलिए non-English text के लिए `LENGTH()` और `CHAR_LENGTH()` अलग result देते हैं।

### काटना और खोजना: SUBSTRING, LOCATE, REPLACE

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

- `SUBSTRING(str, start, len)` — position **1** से शुरू होती है, 0 से नहीं। Negative start अंत से गिनता है। `SUBSTR()` और `MID()` इसके synonyms हैं।
- `LOCATE(sub, str)` position देता है, न मिले तो `0`।
- `REPLACE(str, from, to)` **सभी** occurrences बदलता है और case-sensitive है।

### Case, trimming और padding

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

`LTRIM()` / `RTRIM()` सिर्फ़ एक तरफ़ से spaces हटाते हैं।

### असली table पर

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

| Function | 4.6 | -4.6 | नियम |
|---|---|---|---|
| `ROUND(x)` | 5 | -5 | सबसे पास वाला; .5 शून्य से दूर जाता है |
| `TRUNCATE(x, 0)` | 4 | -4 | decimals बस काट दो |
| `CEIL(x)` | 5 | -4 | ऊपर वाला अगला integer |
| `FLOOR(x)` | 4 | -5 | नीचे वाला अगला integer |

`CEILING()` = `CEIL()`, `POW()` = `POWER()`, और `17 % 5` = `MOD(17, 5)`।

Monthly salary, पैसे तक round करके:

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

`MOD` से even employee IDs:

```sql
SELECT emp_id, name FROM employees WHERE MOD(emp_id, 2) = 0;
```

| emp_id | name |
|---|---|
| 2 | Priya |
| 4 | Sneha |
| 6 | Neha |

## Date और time functions

| Function | क्या लौटाता है | Example output |
|---|---|---|
| `NOW()` | current date + time | 2026-11-28 10:30:00 |
| `CURDATE()` | current date | 2026-11-28 |
| `CURTIME()` | current time | 10:30:00 |

> **Note:** `NOW()` और `CURDATE()` हर बार चलाने पर बदलते हैं, इसलिए आपका output अलग होगा।

### जोड़ना, घटाना और अंतर

```sql
SELECT DATE_ADD('2024-01-31', INTERVAL 1 MONTH)          AS plus_month,
       DATE_SUB('2024-03-15', INTERVAL 10 DAY)           AS minus_days,
       DATEDIFF('2024-03-01', '2024-02-01')              AS days_between,
       TIMESTAMPDIFF(YEAR, '2019-04-10', '2024-04-09')   AS full_years;
```

| plus_month | minus_days | days_between | full_years |
|---|---|---|---|
| 2024-02-29 | 2024-03-05 | 29 | 4 |

- `DATE_ADD` महीने के आख़िरी दिन को समझदारी से संभालता है: Jan 31 + 1 month = Feb 29 (2024 leap year है)।
- `DATEDIFF(later, earlier)` **सिर्फ़ days** देता है। Arguments उलटे देंगे तो negative number आएगा।
- `TIMESTAMPDIFF(unit, start, end)` `SECOND`, `MINUTE`, `HOUR`, `DAY`, `MONTH`, `YEAR`... support करता है और सिर्फ़ **पूरे** units गिनता है (ऊपर 4 years, 5 नहीं)।

| | DATEDIFF | TIMESTAMPDIFF |
|---|---|---|
| Unit | हमेशा days | जो unit आप चुनें |
| Argument order | (end, start) | (unit, start, end) |

### Format करना और हिस्से निकालना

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

आम format codes: `%d` day (01-31), `%m` month (01-12), `%b` Jan, `%M` January, `%Y` 2024, `%y` 24, `%H:%i:%s` time, `%W` हफ़्ते के दिन का नाम।

### असली table पर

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

> **Tip:** `WHERE YEAR(hire_date) = 2021` चलता है, लेकिन column को function में लपेटने से MySQL उस column का index इस्तेमाल नहीं कर पाता। Range लिखें: `WHERE hire_date >= '2021-01-01' AND hire_date < '2022-01-01'`। देखें [Indexes](../08_Database_Objects/02-indexes.md)।

## Conversion functions: CAST और CONVERT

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

- Allowed target types: `CHAR`, `DATE`, `DATETIME`, `TIME`, `DECIMAL(p,s)`, `SIGNED`, `UNSIGNED`, `BINARY`, `JSON`, `DOUBLE`, `FLOAT`।
- MySQL में `CAST(x AS INT)` **error** देता है; `SIGNED` या `UNSIGNED` इस्तेमाल करें।
- `CONVERT(expr, type)` वही काम करता है जो `CAST`; `CONVERT(expr USING utf8mb4)` character set बदलता है।
- MySQL चुपचाप भी convert करता है (`'10' + 5 = 15`), और `'12abc' + 0` warning के साथ `12` बन जाता है। इस पर भरोसा न करें।

| | CAST | CONVERT |
|---|---|---|
| Syntax | `CAST(x AS type)` | `CONVERT(x, type)` या `CONVERT(x USING charset)` |
| Standard SQL | हाँ | MySQL-specific रूप |
| Charset बदलना | नहीं | हाँ, `USING` के साथ |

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

दो से ज़्यादा branches के लिए [CASE expression](../03_Querying_Data/06-case-expression.md) इस्तेमाल करें।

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

| Function | Arguments | क्या लौटाता है |
|---|---|---|
| `IFNULL(a, b)` | ठीक 2 | `a` अगर NULL नहीं, वरना `b` (सिर्फ़ MySQL) |
| `COALESCE(a, b, c, ...)` | 1 या ज़्यादा | पहली non-NULL value (standard SQL) |
| `NULLIF(a, b)` | ठीक 2 | `a = b` हो तो `NULL`, वरना `a` |
| `IF(cond, x, y)` | ठीक 3 | cond true हो तो `x`, वरना `y` |

NULLs के बारे में और: [NULL handling](../03_Querying_Data/05-null-handling.md)।

## Common mistakes

- Nullable column पर `CONCAT()` लगाना और पूरा result `NULL` पाना। `CONCAT_WS()` इस्तेमाल करें या `IFNULL(col, '')` से wrap करें।
- Hindi या emoji text की character validation के लिए `LENGTH()` इस्तेमाल करना। `CHAR_LENGTH()` इस्तेमाल करें।
- यह मानना कि `SUBSTRING()` 0 से शुरू होता है। MySQL strings position 1 से शुरू होती हैं।
- `DATEDIFF()` के arguments उलटे देना और negative number पाना।
- `CAST(x AS INT)` लिखना; MySQL को `SIGNED` / `UNSIGNED` चाहिए।
- `WHERE` में indexed column को function में लपेटना (`YEAR(hire_date) = 2021`) और index का इस्तेमाल ख़त्म कर देना।
- `YYYY-MM-DD` के अलावा किसी और format वाली string dates की तुलना करना; पहले `STR_TO_DATE()` से convert करें।

## Interview questions

**Q1. LENGTH() और CHAR_LENGTH() में क्या अंतर है?**
`LENGTH()` bytes लौटाता है, `CHAR_LENGTH()` characters। Multi-byte text जैसे `'नमस्ते'` (18 bytes, 6 characters) में दोनों अलग होते हैं।

**Q2. IFNULL vs COALESCE?**
`IFNULL` ठीक दो arguments लेता है और MySQL-specific है। `COALESCE` कितने भी arguments लेता है और पहली non-NULL value देता है; यह standard SQL है।

**Q3. NULLIF क्या करता है और कहाँ काम आता है?**
`NULLIF(a, b)` `a = b` होने पर NULL देता है, वरना `a`। Classic इस्तेमाल: divide-by-zero से बचने के लिए `x / NULLIF(y, 0)`।

**Q4. दो dates के बीच पूरे साल कैसे निकालेंगे?**
`TIMESTAMPDIFF(YEAR, start_date, end_date)`। `DATEDIFF` सिर्फ़ days देता है।

**Q5. 4.6 के लिए ROUND vs TRUNCATE vs CEIL vs FLOOR?**
5, 4, 5, 4। -4.6 के लिए: -5, -4, -4, -5।

**Q6. अगर एक argument NULL हो तो CONCAT क्या लौटाता है?**
`NULL`। `CONCAT_WS` NULLs को छोड़ देता है।

## Quick recap

- Built-in scalar functions हर row के लिए एक value देते हैं; aggregates हर group के लिए एक value।
- String: `CONCAT_WS` NULLs छोड़ता है, `CHAR_LENGTH` characters गिनता है, positions 1 से शुरू होती हैं।
- Numeric: `ROUND` round करता है, `TRUNCATE` काटता है, `CEIL` ऊपर, `FLOOR` नीचे।
- Dates: `INTERVAL` के साथ `DATE_ADD`/`DATE_SUB`, days के लिए `DATEDIFF`, किसी भी unit के लिए `TIMESTAMPDIFF`, display के लिए `DATE_FORMAT`।
- Conversion: `CAST(x AS SIGNED/DECIMAL/DATE)`; `AS INT` नहीं होता।
- Conditional: `IF`, `IFNULL`, `COALESCE` (पहली non-NULL), `NULLIF` (safe division)।
- `WHERE` में indexed columns पर functions लगाने से बचें।
