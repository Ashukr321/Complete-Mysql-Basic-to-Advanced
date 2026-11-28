# MySQL Data Types

A data type decides what kind of value a column can hold and how much space it uses. Picking the right type keeps data correct, small and fast.

## What and why

Think of a school form. The "Roll No" box only takes digits, the "Date of Birth" box takes a date, and the "Gender" box gives you fixed choices. If someone writes "twelve" in the Roll No box, the form is wrong. A data type is that rule for each column.

Why it matters:

- **Correctness**: MySQL rejects `'abc'` in an INT column (in strict mode).
- **Storage**: a TINYINT uses 1 byte, a BIGINT uses 8. On 100 million rows that is 700 MB of difference.
- **Speed**: smaller columns mean smaller indexes and faster queries.

## The five groups: "nb2cd"

Owner's trick to remember the groups: **nb2cd** = **N**umeric, **B**oolean, **B**inary, **C**haracter, **D**ate. JSON is a sixth, special type.

| Group | Types |
|---|---|
| Numeric | TINYINT, SMALLINT, MEDIUMINT, INT, BIGINT, DECIMAL, FLOAT, DOUBLE, BIT |
| Boolean | BOOLEAN / BOOL (alias of TINYINT(1)) |
| Binary | BINARY, VARBINARY, TINYBLOB, BLOB, MEDIUMBLOB, LONGBLOB |
| Character (string) | CHAR, VARCHAR, TINYTEXT, TEXT, MEDIUMTEXT, LONGTEXT, ENUM, SET |
| Date and time | DATE, TIME, DATETIME, TIMESTAMP, YEAR |
| Other | JSON, spatial types |

## Numeric types

### Integers

| Type | Bytes | Signed range | Unsigned range | Typical use |
|---|---|---|---|---|
| TINYINT | 1 | -128 to 127 | 0 to 255 | age, flags, ratings |
| SMALLINT | 2 | -32,768 to 32,767 | 0 to 65,535 | year count, small counters |
| MEDIUMINT | 3 | about ±8.3 million | 0 to 16,777,215 | city population |
| INT | 4 | about ±2.1 billion | 0 to 4,294,967,295 | ids, quantities |
| BIGINT | 8 | about ±9.2 x 10^18 | 0 to 1.8 x 10^19 | huge ids, phone-like numbers, bytes |

```sql
CREATE TABLE demo_int (
  age      TINYINT UNSIGNED,
  emp_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  views    BIGINT UNSIGNED
);
INSERT INTO demo_int (age, views) VALUES (300, 10);
```

| Result |
|---|
| ERROR 1264 (22003): Out of range value for column 'age' at row 1 |

> **Note:** `INT(11)` does **not** mean 11 digits. The number in brackets was only a display width and is deprecated since MySQL 8.0.17. INT always holds the same range.

### DECIMAL vs FLOAT/DOUBLE

| Type | Storage | Exact? | Use for |
|---|---|---|---|
| DECIMAL(M,D) | varies (about 4 bytes per 9 digits) | Yes, exact | money, prices, marks with fixed decimals |
| FLOAT | 4 bytes | No, about 7 digits | sensor readings, rough measurements |
| DOUBLE | 8 bytes | No, about 15 digits | scientific values, coordinates |

`DECIMAL(10,2)` means 10 digits in total, 2 after the point: max `99999999.99`.

```sql
SELECT 0.1E0 + 0.2E0 AS float_sum,
       0.1 + 0.2     AS decimal_sum;
```

| float_sum | decimal_sum |
|---|---|
| 0.30000000000000004 | 0.3 |

> **Interview tip:** "Never store money in FLOAT/DOUBLE. Use DECIMAL, because floating point cannot represent values like 0.1 exactly."

## Boolean

MySQL has no true boolean type. `BOOLEAN` is just `TINYINT(1)`; `TRUE` = 1, `FALSE` = 0.

```sql
CREATE TABLE demo_bool (is_active BOOLEAN);
INSERT INTO demo_bool VALUES (TRUE), (FALSE), (5);
SELECT is_active, is_active = TRUE AS is_true FROM demo_bool;
```

| is_active | is_true |
|---|---|
| 1 | 1 |
| 0 | 0 |
| 5 | 0 |

> **Note:** Since any TINYINT fits, 5 is accepted. Write `WHERE is_active` (non-zero) or add a CHECK constraint if you need strict 0/1.

## Character (string) types

### CHAR vs VARCHAR in depth

| Point | CHAR(n) | VARCHAR(n) |
|---|---|---|
| Length | Fixed, always n characters | Variable, up to n characters |
| Max n | 255 | up to 65,535 bytes (row limit shared by all columns) |
| Storage | n x bytes-per-char, padded with spaces | actual length + 1 byte (if ≤ 255 bytes) or 2 bytes length prefix |
| Trailing spaces | Removed when you read | Kept |
| Speed | Slightly faster for truly fixed data | Saves space for varying data |
| Best for | country code 'IN', gender 'M', PIN hash of fixed length | names, emails, addresses |

Storage with a single-byte character set (latin1):

| Value | CHAR(4) stored | Bytes | VARCHAR(4) stored | Bytes |
|---|---|---|---|---|
| `''` | `'    '` | 4 | `''` | 1 |
| `'ab'` | `'ab  '` | 4 | `'ab'` | 3 |
| `'abcd'` | `'abcd'` | 4 | `'abcd'` | 5 |
| `'abcdefgh'` | error in strict mode | - | error in strict mode | - |

With `utf8mb4` (the MySQL 8 default) one character can take up to 4 bytes, so `VARCHAR(255)` can need up to 1,020 bytes plus a 2-byte prefix.

```sql
CREATE TABLE demo_str (c CHAR(5), v VARCHAR(5));
INSERT INTO demo_str VALUES ('hi  ', 'hi  ');
SELECT CONCAT('[', c, ']') AS c_val, CONCAT('[', v, ']') AS v_val,
       LENGTH(c) AS c_len, LENGTH(v) AS v_len
FROM demo_str;
```

| c_val | v_val | c_len | v_len |
|---|---|---|---|
| [hi] | [hi  ] | 2 | 4 |

### TEXT family

| Type | Max size |
|---|---|
| TINYTEXT | 255 bytes |
| TEXT | 64 KB |
| MEDIUMTEXT | 16 MB |
| LONGTEXT | 4 GB |

TEXT is stored off-page, cannot have a normal DEFAULT value (only an expression default in 8.0.13+), and needs a prefix length to be indexed. Use VARCHAR when the value is short and often searched; use TEXT for blog posts, reviews, descriptions.

### ENUM and SET

```sql
CREATE TABLE orders_demo (
  order_id INT PRIMARY KEY,
  status   ENUM('placed', 'shipped', 'delivered', 'cancelled'),
  tags     SET('gift', 'express', 'fragile')
);
INSERT INTO orders_demo VALUES (1, 'shipped', 'gift,express');
SELECT * FROM orders_demo;
```

| order_id | status | tags |
|---|---|---|
| 1 | shipped | gift,express |

| Point | ENUM | SET |
|---|---|---|
| Values per row | exactly one | zero or more |
| Max members | 65,535 | 64 |
| Storage | 1 or 2 bytes | 1 to 8 bytes |

> **Tip:** ENUM is handy, but adding a new value needs `ALTER TABLE`. For lists that change often, use a lookup table with a foreign key.

## Binary types

Binary types store raw bytes, compared byte by byte (case sensitive, no character set).

| Type | Like | Max size | Use |
|---|---|---|---|
| BINARY(n) | CHAR | 255 bytes, fixed, padded with 0x00 | fixed hashes (MD5 = 16 bytes), UUID as 16 bytes |
| VARBINARY(n) | VARCHAR | 65,535 bytes | variable tokens |
| TINYBLOB / BLOB / MEDIUMBLOB / LONGBLOB | TEXT | 255 B / 64 KB / 16 MB / 4 GB | images, files (usually better in object storage) |

```sql
SELECT UUID_TO_BIN(UUID()) IS NOT NULL AS ok,
       LENGTH(UUID_TO_BIN(UUID())) AS bytes;
```

| ok | bytes |
|---|---|
| 1 | 16 |

> **Tip:** Store images in S3 or disk and keep only the file path in a VARCHAR column. Large BLOBs make backups and replication slow.

## Date and time types

| Type | Format | Range | Bytes |
|---|---|---|---|
| DATE | YYYY-MM-DD | 1000-01-01 to 9999-12-31 | 3 |
| TIME | HH:MM:SS | -838:59:59 to 838:59:59 | 3 |
| DATETIME | YYYY-MM-DD HH:MM:SS | 1000-01-01 to 9999-12-31 | 5 |
| TIMESTAMP | YYYY-MM-DD HH:MM:SS | 1970-01-01 00:00:01 to 2038-01-19 03:14:07 UTC | 4 |
| YEAR | YYYY | 1901 to 2155 | 1 |

Add fractional seconds with `DATETIME(3)` or `TIMESTAMP(6)` (up to microseconds).

### DATETIME vs TIMESTAMP

| Point | DATETIME | TIMESTAMP |
|---|---|---|
| Range | year 1000 to 9999 | 1970 to 2038 |
| Storage | 5 bytes | 4 bytes |
| Time zone | Stored as written, no conversion | Converted to UTC on save, back to session time zone on read |
| Best for | birthdays, appointment times, events | created_at / updated_at audit columns |

```sql
CREATE TABLE tz_demo (dt DATETIME, ts TIMESTAMP);
SET time_zone = '+00:00';
INSERT INTO tz_demo VALUES ('2025-01-01 10:00:00', '2025-01-01 10:00:00');
SET time_zone = '+05:30';
SELECT * FROM tz_demo;
```

| dt | ts |
|---|---|
| 2025-01-01 10:00:00 | 2025-01-01 15:30:00 |

Auto-filled audit columns:

```sql
CREATE TABLE posts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

> **Interview tip:** Mention the **Year 2038 problem**: TIMESTAMP is a 32-bit count of seconds since 1970 and ends in January 2038. For far-future dates use DATETIME.

## JSON

MySQL 8 has a native JSON type: the value is validated on insert and stored in a fast binary format.

```sql
CREATE TABLE products (
  id    INT PRIMARY KEY,
  name  VARCHAR(50),
  specs JSON
);
INSERT INTO products VALUES
  (1, 'Phone', '{"ram": 8, "color": "black", "5g": true}');

SELECT name,
       specs->'$.ram'    AS ram,
       specs->>'$.color' AS color
FROM products;
```

| name | ram | color |
|---|---|---|
| Phone | 8 | black |

`->` returns JSON (strings keep quotes), `->>` returns plain text. Inserting `'{bad json'` fails with "Invalid JSON text".

> **Tip:** JSON is good for flexible attributes (product specs). Do not put data you join or filter on all the time inside JSON; give it real columns.

## Choosing the right type

| Data | Good choice | Avoid |
|---|---|---|
| Primary key id | INT UNSIGNED AUTO_INCREMENT (BIGINT if huge) | VARCHAR ids for no reason |
| Price, salary | DECIMAL(10,2) | FLOAT, DOUBLE |
| Age | TINYINT UNSIGNED | INT, VARCHAR |
| Name, email | VARCHAR(100) / VARCHAR(255) | CHAR(255), TEXT |
| Indian mobile number | CHAR(10) or VARCHAR(15) | INT (overflows, drops leading zeros/+91) |
| PIN code | CHAR(6) | INT |
| Yes/No flag | BOOLEAN | VARCHAR('yes') |
| Order status | ENUM or lookup table | free text |
| Date of birth | DATE | VARCHAR |
| created_at | TIMESTAMP or DATETIME | VARCHAR |
| Long description | TEXT | VARCHAR(10000) |
| Product specs | JSON | many nullable columns |

Rule of thumb: **the smallest type that safely fits all valid values, now and in the future.**

## Common mistakes

- Storing money in FLOAT and getting 0.30000000000000004.
- Storing phone numbers in INT: 9876543210 is larger than INT max, and leading zeros vanish.
- Thinking INT(11) limits digits.
- Using CHAR for variable data and wasting space, or expecting CHAR to keep trailing spaces.
- Using TIMESTAMP for birthdays before 1970 or dates after 2038.
- Using VARCHAR for dates, which breaks sorting and date functions.

## Interview questions

**Q1. CHAR vs VARCHAR?**
CHAR is fixed length (padded, max 255), VARCHAR is variable length with a 1 or 2 byte length prefix. Use CHAR for fixed-size codes, VARCHAR for everything else.

**Q2. DATETIME vs TIMESTAMP?**
TIMESTAMP is 4 bytes, converts to UTC and is limited to 1970 to 2038. DATETIME is 5 bytes, no time zone conversion, range year 1000 to 9999.

**Q3. Why DECIMAL for money?**
DECIMAL is exact; FLOAT/DOUBLE are binary approximations and cause rounding errors.

**Q4. Does MySQL have a BOOLEAN type?**
Only as an alias for TINYINT(1). TRUE is 1 and FALSE is 0.

**Q5. What is the difference between ENUM and SET?**
ENUM allows exactly one value from a list; SET allows any combination of up to 64 listed values.

**Q6. VARCHAR vs TEXT?**
VARCHAR is stored inline, can have defaults and full indexes, best for short values. TEXT is for long content, stored off-page, indexed only with a prefix.

## Quick recap

- Groups: nb2cd = Numeric, Boolean, Binary, Character, Date, plus JSON.
- Use the smallest integer that fits; UNSIGNED doubles the positive range.
- DECIMAL for money, FLOAT/DOUBLE only for approximate values.
- CHAR fixed and padded, VARCHAR variable with a length prefix.
- TIMESTAMP converts time zones and ends in 2038; DATETIME does neither.
- BOOLEAN is TINYINT(1).
- JSON is validated and queried with `->` and `->>`.
