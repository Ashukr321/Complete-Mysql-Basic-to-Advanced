# MySQL Data Types

Data type decide karta hai ki column mein kis tarah ki value aa sakti hai aur woh kitni jagah legi. Sahi type chunne se data sahi, chhota aur fast rehta hai.

## Kya aur kyun

School form ke baare mein socho. "Roll No" box mein sirf digits aate hain, "Date of Birth" box mein date, aur "Gender" box mein fixed options hote hain. Agar koi Roll No mein "twelve" likh de to form galat hai. Data type har column ke liye wahi rule hai.

Kyun zaroori hai:

- **Correctness**: MySQL INT column mein `'abc'` reject kar deta hai (strict mode mein).
- **Storage**: TINYINT 1 byte leta hai, BIGINT 8. 10 crore rows par 700 MB ka fark.
- **Speed**: chhote columns matlab chhote indexes aur fast queries.

## Paanch groups: "nb2cd"

Groups yaad rakhne ka owner ka trick: **nb2cd** = **N**umeric, **B**oolean, **B**inary, **C**haracter, **D**ate. JSON chhatha, special type hai.

| Group | Types |
|---|---|
| Numeric | TINYINT, SMALLINT, MEDIUMINT, INT, BIGINT, DECIMAL, FLOAT, DOUBLE, BIT |
| Boolean | BOOLEAN / BOOL (TINYINT(1) ka alias) |
| Binary | BINARY, VARBINARY, TINYBLOB, BLOB, MEDIUMBLOB, LONGBLOB |
| Character (string) | CHAR, VARCHAR, TINYTEXT, TEXT, MEDIUMTEXT, LONGTEXT, ENUM, SET |
| Date and time | DATE, TIME, DATETIME, TIMESTAMP, YEAR |
| Other | JSON, spatial types |

## Numeric types

### Integers

| Type | Bytes | Signed range | Unsigned range | Typical use |
|---|---|---|---|---|
| TINYINT | 1 | -128 se 127 | 0 se 255 | age, flags, ratings |
| SMALLINT | 2 | -32,768 se 32,767 | 0 se 65,535 | year count, chhote counters |
| MEDIUMINT | 3 | lagbhag ±83 lakh | 0 se 16,777,215 | city population |
| INT | 4 | lagbhag ±2.1 billion | 0 se 4,294,967,295 | ids, quantities |
| BIGINT | 8 | lagbhag ±9.2 x 10^18 | 0 se 1.8 x 10^19 | bahut bade ids, bytes |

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

> **Note:** `INT(11)` ka matlab 11 digits **nahi** hai. Bracket wala number sirf display width tha aur MySQL 8.0.17 se deprecated hai. INT ki range hamesha same rehti hai.

### DECIMAL vs FLOAT/DOUBLE

| Type | Storage | Exact? | Kis ke liye |
|---|---|---|---|
| DECIMAL(M,D) | badalta hai (har 9 digits par lagbhag 4 bytes) | Haan, exact | paisa, price, fixed decimals wale marks |
| FLOAT | 4 bytes | Nahi, lagbhag 7 digits | sensor readings, rough measurements |
| DOUBLE | 8 bytes | Nahi, lagbhag 15 digits | scientific values, coordinates |

`DECIMAL(10,2)` matlab total 10 digits, point ke baad 2: max `99999999.99`.

```sql
SELECT 0.1E0 + 0.2E0 AS float_sum,
       0.1 + 0.2     AS decimal_sum;
```

| float_sum | decimal_sum |
|---|---|
| 0.30000000000000004 | 0.3 |

> **Interview tip:** "Paisa kabhi FLOAT/DOUBLE mein store mat karo. DECIMAL use karo, kyunki floating point 0.1 jaisi values ko exactly represent nahi kar sakta."

## Boolean

MySQL mein asli boolean type nahi hai. `BOOLEAN` bas `TINYINT(1)` hai; `TRUE` = 1, `FALSE` = 0.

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

> **Note:** Koi bhi TINYINT fit hota hai, isliye 5 accept ho gaya. `WHERE is_active` (non-zero) likho ya strict 0/1 chahiye to CHECK constraint lagao.

## Character (string) types

### CHAR vs VARCHAR detail mein

| Point | CHAR(n) | VARCHAR(n) |
|---|---|---|
| Length | Fixed, hamesha n characters | Variable, n characters tak |
| Max n | 255 | 65,535 bytes tak (row limit saare columns mein shared) |
| Storage | n x bytes-per-char, spaces se padded | actual length + 1 byte (≤ 255 bytes ho to) ya 2 bytes length prefix |
| Trailing spaces | Padhte waqt hata diye jaate hain | Rehte hain |
| Speed | Sach mein fixed data ke liye thoda fast | Varying data mein jagah bachata hai |
| Best for | country code 'IN', gender 'M', fixed length hash | names, emails, addresses |

Single-byte character set (latin1) ke saath storage:

| Value | CHAR(4) stored | Bytes | VARCHAR(4) stored | Bytes |
|---|---|---|---|---|
| `''` | `'    '` | 4 | `''` | 1 |
| `'ab'` | `'ab  '` | 4 | `'ab'` | 3 |
| `'abcd'` | `'abcd'` | 4 | `'abcd'` | 5 |
| `'abcdefgh'` | strict mode mein error | - | strict mode mein error | - |

`utf8mb4` (MySQL 8 ka default) mein ek character 4 bytes tak le sakta hai, to `VARCHAR(255)` ko 1,020 bytes plus 2-byte prefix tak chahiye ho sakta hai.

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

TEXT off-page store hota hai, normal DEFAULT value nahi le sakta (8.0.13+ mein sirf expression default), aur index ke liye prefix length chahiye. Value chhoti ho aur aksar search ho to VARCHAR; blog posts, reviews, descriptions ke liye TEXT.

### ENUM aur SET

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
| Har row mein values | bilkul ek | zero ya zyada |
| Max members | 65,535 | 64 |
| Storage | 1 ya 2 bytes | 1 se 8 bytes |

> **Tip:** ENUM handy hai, par nayi value add karne ke liye `ALTER TABLE` chahiye. Jo list aksar badalti hai uske liye foreign key wali lookup table use karo.

## Binary types

Binary types raw bytes store karte hain, byte by byte compare hote hain (case sensitive, koi character set nahi).

| Type | Kiske jaisa | Max size | Use |
|---|---|---|---|
| BINARY(n) | CHAR | 255 bytes, fixed, 0x00 se padded | fixed hashes (MD5 = 16 bytes), UUID 16 bytes mein |
| VARBINARY(n) | VARCHAR | 65,535 bytes | variable tokens |
| TINYBLOB / BLOB / MEDIUMBLOB / LONGBLOB | TEXT | 255 B / 64 KB / 16 MB / 4 GB | images, files (aksar object storage behtar) |

```sql
SELECT UUID_TO_BIN(UUID()) IS NOT NULL AS ok,
       LENGTH(UUID_TO_BIN(UUID())) AS bytes;
```

| ok | bytes |
|---|---|
| 1 | 16 |

> **Tip:** Images S3 ya disk par rakho aur VARCHAR column mein sirf file path. Bade BLOBs backups aur replication ko slow karte hain.

## Date aur time types

| Type | Format | Range | Bytes |
|---|---|---|---|
| DATE | YYYY-MM-DD | 1000-01-01 se 9999-12-31 | 3 |
| TIME | HH:MM:SS | -838:59:59 se 838:59:59 | 3 |
| DATETIME | YYYY-MM-DD HH:MM:SS | 1000-01-01 se 9999-12-31 | 5 |
| TIMESTAMP | YYYY-MM-DD HH:MM:SS | 1970-01-01 00:00:01 se 2038-01-19 03:14:07 UTC | 4 |
| YEAR | YYYY | 1901 se 2155 | 1 |

Fractional seconds ke liye `DATETIME(3)` ya `TIMESTAMP(6)` (microseconds tak).

### DATETIME vs TIMESTAMP

| Point | DATETIME | TIMESTAMP |
|---|---|---|
| Range | year 1000 se 9999 | 1970 se 2038 |
| Storage | 5 bytes | 4 bytes |
| Time zone | Jaisa likha waisa store, koi conversion nahi | Save par UTC mein convert, padhte waqt session time zone mein wapas |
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

> **Interview tip:** **Year 2038 problem** zaroor bolo: TIMESTAMP 1970 se seconds ka 32-bit count hai aur January 2038 mein khatam ho jaata hai. Door future ki dates ke liye DATETIME use karo.

## JSON

MySQL 8 mein native JSON type hai: insert par value validate hoti hai aur fast binary format mein store hoti hai.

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

`->` JSON return karta hai (strings quotes ke saath), `->>` plain text. `'{bad json'` insert karne par "Invalid JSON text" error aata hai.

> **Tip:** JSON flexible attributes (product specs) ke liye accha hai. Jis data par baar baar join ya filter karte ho use JSON mein mat daalo; usse asli columns do.

## Sahi type kaise chunein

| Data | Achhi choice | Avoid |
|---|---|---|
| Primary key id | INT UNSIGNED AUTO_INCREMENT (bahut bada ho to BIGINT) | bina wajah VARCHAR ids |
| Price, salary | DECIMAL(10,2) | FLOAT, DOUBLE |
| Age | TINYINT UNSIGNED | INT, VARCHAR |
| Name, email | VARCHAR(100) / VARCHAR(255) | CHAR(255), TEXT |
| Indian mobile number | CHAR(10) ya VARCHAR(15) | INT (overflow, leading zeros/+91 gayab) |
| PIN code | CHAR(6) | INT |
| Yes/No flag | BOOLEAN | VARCHAR('yes') |
| Order status | ENUM ya lookup table | free text |
| Date of birth | DATE | VARCHAR |
| created_at | TIMESTAMP ya DATETIME | VARCHAR |
| Lamba description | TEXT | VARCHAR(10000) |
| Product specs | JSON | bahut saare nullable columns |

Rule of thumb: **sabse chhota type jo aaj aur future ki saari valid values safely fit kare.**

## Common mistakes

- Paisa FLOAT mein store karna aur 0.30000000000000004 milna.
- Phone numbers INT mein: 9876543210 INT max se bada hai, aur leading zeros gayab.
- Sochna ki INT(11) digits limit karta hai.
- Variable data ke liye CHAR use karke jagah waste karna, ya CHAR se trailing spaces rakhne ki umeed.
- 1970 se pehle ke birthdays ya 2038 ke baad ki dates ke liye TIMESTAMP.
- Dates ke liye VARCHAR, jisse sorting aur date functions toot jaate hain.

## Interview questions

**Q1. CHAR vs VARCHAR?**
CHAR fixed length hai (padded, max 255), VARCHAR variable length hai 1 ya 2 byte length prefix ke saath. Fixed-size codes ke liye CHAR, baaki sab ke liye VARCHAR.

**Q2. DATETIME vs TIMESTAMP?**
TIMESTAMP 4 bytes, UTC mein convert hota hai aur 1970 se 2038 tak limited. DATETIME 5 bytes, koi time zone conversion nahi, range year 1000 se 9999.

**Q3. Paise ke liye DECIMAL kyun?**
DECIMAL exact hai; FLOAT/DOUBLE binary approximations hain aur rounding errors dete hain.

**Q4. Kya MySQL mein BOOLEAN type hai?**
Sirf TINYINT(1) ke alias ke roop mein. TRUE 1 hai aur FALSE 0.

**Q5. ENUM aur SET mein kya fark hai?**
ENUM list mein se bilkul ek value allow karta hai; SET 64 tak listed values ka koi bhi combination.

**Q6. VARCHAR vs TEXT?**
VARCHAR inline store hota hai, defaults aur full indexes le sakta hai, chhoti values ke liye best. TEXT lambe content ke liye, off-page store, sirf prefix se index.

## Quick recap

- Groups: nb2cd = Numeric, Boolean, Binary, Character, Date, plus JSON.
- Sabse chhota integer jo fit ho; UNSIGNED positive range double kar deta hai.
- Paise ke liye DECIMAL, FLOAT/DOUBLE sirf approximate values ke liye.
- CHAR fixed aur padded, VARCHAR variable length prefix ke saath.
- TIMESTAMP time zone convert karta hai aur 2038 mein khatam; DATETIME dono nahi karta.
- BOOLEAN = TINYINT(1).
- JSON validate hota hai aur `->` aur `->>` se query hota hai.
