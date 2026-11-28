# MySQL Data Types

Data type तय करता है कि column में किस तरह की value आ सकती है और वह कितनी जगह लेगी। सही type चुनने से data सही, छोटा और तेज़ रहता है।

## क्या और क्यों

स्कूल के form के बारे में सोचिए। "Roll No" box में सिर्फ अंक आते हैं, "Date of Birth" box में तारीख, और "Gender" box में तय विकल्प होते हैं। अगर कोई Roll No में "twelve" लिख दे तो form गलत है। Data type हर column के लिए वही नियम है।

क्यों ज़रूरी है:

- **सही data**: MySQL INT column में `'abc'` अस्वीकार कर देता है (strict mode में)।
- **Storage**: TINYINT 1 byte लेता है, BIGINT 8। 10 करोड़ rows पर 700 MB का अंतर।
- **Speed**: छोटे columns यानी छोटे indexes और तेज़ queries।

## पाँच समूह: "nb2cd"

समूह याद रखने की owner की trick: **nb2cd** = **N**umeric, **B**oolean, **B**inary, **C**haracter, **D**ate। JSON छठा, विशेष type है।

| समूह | Types |
|---|---|
| Numeric | TINYINT, SMALLINT, MEDIUMINT, INT, BIGINT, DECIMAL, FLOAT, DOUBLE, BIT |
| Boolean | BOOLEAN / BOOL (TINYINT(1) का alias) |
| Binary | BINARY, VARBINARY, TINYBLOB, BLOB, MEDIUMBLOB, LONGBLOB |
| Character (string) | CHAR, VARCHAR, TINYTEXT, TEXT, MEDIUMTEXT, LONGTEXT, ENUM, SET |
| Date and time | DATE, TIME, DATETIME, TIMESTAMP, YEAR |
| अन्य | JSON, spatial types |

## Numeric types

### Integers

| Type | Bytes | Signed range | Unsigned range | आम उपयोग |
|---|---|---|---|---|
| TINYINT | 1 | -128 से 127 | 0 से 255 | उम्र, flags, ratings |
| SMALLINT | 2 | -32,768 से 32,767 | 0 से 65,535 | छोटे counters |
| MEDIUMINT | 3 | लगभग ±83 लाख | 0 से 16,777,215 | शहर की आबादी |
| INT | 4 | लगभग ±2.1 billion | 0 से 4,294,967,295 | ids, मात्राएँ |
| BIGINT | 8 | लगभग ±9.2 x 10^18 | 0 से 1.8 x 10^19 | बहुत बड़े ids, bytes |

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

> **Note:** `INT(11)` का मतलब 11 अंक **नहीं** है। Bracket वाली संख्या सिर्फ display width थी और MySQL 8.0.17 से deprecated है। INT की range हमेशा एक जैसी रहती है।

### DECIMAL vs FLOAT/DOUBLE

| Type | Storage | सटीक? | किसके लिए |
|---|---|---|---|
| DECIMAL(M,D) | बदलता है (हर 9 अंकों पर लगभग 4 bytes) | हाँ, सटीक | पैसा, कीमत, तय दशमलव वाले marks |
| FLOAT | 4 bytes | नहीं, लगभग 7 अंक | sensor readings, अनुमानित माप |
| DOUBLE | 8 bytes | नहीं, लगभग 15 अंक | वैज्ञानिक मान, coordinates |

`DECIMAL(10,2)` यानी कुल 10 अंक, दशमलव के बाद 2: अधिकतम `99999999.99`।

```sql
SELECT 0.1E0 + 0.2E0 AS float_sum,
       0.1 + 0.2     AS decimal_sum;
```

| float_sum | decimal_sum |
|---|---|
| 0.30000000000000004 | 0.3 |

> **Interview tip:** "पैसा कभी FLOAT/DOUBLE में store न करें। DECIMAL इस्तेमाल करें, क्योंकि floating point 0.1 जैसी values को सटीक रूप से नहीं दर्शा सकता।"

## Boolean

MySQL में असली boolean type नहीं है। `BOOLEAN` बस `TINYINT(1)` है; `TRUE` = 1, `FALSE` = 0।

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

> **Note:** कोई भी TINYINT फिट होता है, इसलिए 5 स्वीकार हो गया। `WHERE is_active` (non-zero) लिखें या सख्त 0/1 चाहिए तो CHECK constraint लगाएँ।

## Character (string) types

### CHAR vs VARCHAR विस्तार से

| बिंदु | CHAR(n) | VARCHAR(n) |
|---|---|---|
| लंबाई | तय, हमेशा n characters | बदलती, n characters तक |
| अधिकतम n | 255 | 65,535 bytes तक (row limit सारे columns में साझा) |
| Storage | n x bytes-per-char, spaces से भरा | असली लंबाई + 1 byte (≤ 255 bytes हो तो) या 2 bytes length prefix |
| आखिरी spaces | पढ़ते समय हटा दिए जाते हैं | बने रहते हैं |
| Speed | सच में तय data के लिए थोड़ा तेज़ | बदलते data में जगह बचाता है |
| सबसे अच्छा | country code 'IN', gender 'M', तय लंबाई का hash | नाम, email, पते |

Single-byte character set (latin1) के साथ storage:

| Value | CHAR(4) stored | Bytes | VARCHAR(4) stored | Bytes |
|---|---|---|---|---|
| `''` | `'    '` | 4 | `''` | 1 |
| `'ab'` | `'ab  '` | 4 | `'ab'` | 3 |
| `'abcd'` | `'abcd'` | 4 | `'abcd'` | 5 |
| `'abcdefgh'` | strict mode में error | - | strict mode में error | - |

`utf8mb4` (MySQL 8 का default) में एक character 4 bytes तक ले सकता है, तो `VARCHAR(255)` को 1,020 bytes और 2-byte prefix तक चाहिए हो सकता है।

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

| Type | अधिकतम आकार |
|---|---|
| TINYTEXT | 255 bytes |
| TEXT | 64 KB |
| MEDIUMTEXT | 16 MB |
| LONGTEXT | 4 GB |

TEXT off-page store होता है, सामान्य DEFAULT value नहीं ले सकता (8.0.13+ में सिर्फ expression default), और index के लिए prefix length चाहिए। Value छोटी हो और अक्सर खोजी जाती हो तो VARCHAR; blog posts, reviews, descriptions के लिए TEXT।

### ENUM और SET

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

| बिंदु | ENUM | SET |
|---|---|---|
| हर row में values | ठीक एक | शून्य या ज़्यादा |
| अधिकतम members | 65,535 | 64 |
| Storage | 1 या 2 bytes | 1 से 8 bytes |

> **Tip:** ENUM सुविधाजनक है, पर नई value जोड़ने के लिए `ALTER TABLE` चाहिए। जो सूची अक्सर बदलती है उसके लिए foreign key वाली lookup table इस्तेमाल करें।

## Binary types

Binary types कच्चे bytes store करते हैं, byte-by-byte तुलना होती है (case sensitive, कोई character set नहीं)।

| Type | किसके जैसा | अधिकतम आकार | उपयोग |
|---|---|---|---|
| BINARY(n) | CHAR | 255 bytes, तय, 0x00 से भरा | तय hashes (MD5 = 16 bytes), UUID 16 bytes में |
| VARBINARY(n) | VARCHAR | 65,535 bytes | बदलते tokens |
| TINYBLOB / BLOB / MEDIUMBLOB / LONGBLOB | TEXT | 255 B / 64 KB / 16 MB / 4 GB | images, files (अक्सर object storage बेहतर) |

```sql
SELECT UUID_TO_BIN(UUID()) IS NOT NULL AS ok,
       LENGTH(UUID_TO_BIN(UUID())) AS bytes;
```

| ok | bytes |
|---|---|
| 1 | 16 |

> **Tip:** Images S3 या disk पर रखें और VARCHAR column में सिर्फ file path। बड़े BLOBs backups और replication को धीमा करते हैं।

## Date और time types

| Type | Format | Range | Bytes |
|---|---|---|---|
| DATE | YYYY-MM-DD | 1000-01-01 से 9999-12-31 | 3 |
| TIME | HH:MM:SS | -838:59:59 से 838:59:59 | 3 |
| DATETIME | YYYY-MM-DD HH:MM:SS | 1000-01-01 से 9999-12-31 | 5 |
| TIMESTAMP | YYYY-MM-DD HH:MM:SS | 1970-01-01 00:00:01 से 2038-01-19 03:14:07 UTC | 4 |
| YEAR | YYYY | 1901 से 2155 | 1 |

Fractional seconds के लिए `DATETIME(3)` या `TIMESTAMP(6)` (microseconds तक)।

### DATETIME vs TIMESTAMP

| बिंदु | DATETIME | TIMESTAMP |
|---|---|---|
| Range | वर्ष 1000 से 9999 | 1970 से 2038 |
| Storage | 5 bytes | 4 bytes |
| Time zone | जैसा लिखा वैसा store, कोई बदलाव नहीं | Save पर UTC में बदलता है, पढ़ते समय session time zone में वापस |
| सबसे अच्छा | जन्मदिन, appointment समय, events | created_at / updated_at audit columns |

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

अपने-आप भरने वाले audit columns:

```sql
CREATE TABLE posts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

> **Interview tip:** **Year 2038 problem** ज़रूर बताएँ: TIMESTAMP 1970 से seconds की 32-bit गिनती है और January 2038 में खत्म हो जाती है। दूर भविष्य की तारीखों के लिए DATETIME इस्तेमाल करें।

## JSON

MySQL 8 में native JSON type है: insert पर value की जाँच होती है और तेज़ binary format में store होती है।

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

`->` JSON लौटाता है (strings quotes के साथ), `->>` सादा text। `'{bad json'` insert करने पर "Invalid JSON text" error आता है।

> **Tip:** JSON लचीले attributes (product specs) के लिए अच्छा है। जिस data पर बार-बार join या filter करते हैं उसे JSON में न डालें; उसे असली columns दें।

## सही type कैसे चुनें

| Data | अच्छा विकल्प | बचें |
|---|---|---|
| Primary key id | INT UNSIGNED AUTO_INCREMENT (बहुत बड़ा हो तो BIGINT) | बिना कारण VARCHAR ids |
| कीमत, salary | DECIMAL(10,2) | FLOAT, DOUBLE |
| उम्र | TINYINT UNSIGNED | INT, VARCHAR |
| नाम, email | VARCHAR(100) / VARCHAR(255) | CHAR(255), TEXT |
| भारतीय mobile number | CHAR(10) या VARCHAR(15) | INT (overflow, शुरुआती zero/+91 गायब) |
| PIN code | CHAR(6) | INT |
| हाँ/ना flag | BOOLEAN | VARCHAR('yes') |
| Order status | ENUM या lookup table | खुला text |
| जन्म तिथि | DATE | VARCHAR |
| created_at | TIMESTAMP या DATETIME | VARCHAR |
| लंबा विवरण | TEXT | VARCHAR(10000) |
| Product specs | JSON | बहुत सारे nullable columns |

मूल नियम: **सबसे छोटा type जो आज और भविष्य की सारी valid values सुरक्षित रूप से फिट करे।**

## आम गलतियाँ

- पैसा FLOAT में store करना और 0.30000000000000004 मिलना।
- Phone numbers INT में: 9876543210 INT की सीमा से बड़ा है, और शुरुआती zero गायब।
- सोचना कि INT(11) अंकों को सीमित करता है।
- बदलते data के लिए CHAR इस्तेमाल करके जगह बर्बाद करना, या CHAR से आखिरी spaces रखने की उम्मीद।
- 1970 से पहले के जन्मदिन या 2038 के बाद की तारीखों के लिए TIMESTAMP।
- तारीखों के लिए VARCHAR, जिससे sorting और date functions टूट जाते हैं।

## Interview questions

**Q1. CHAR vs VARCHAR?**
CHAR तय लंबाई का है (padded, अधिकतम 255), VARCHAR बदलती लंबाई का है 1 या 2 byte length prefix के साथ। तय आकार के codes के लिए CHAR, बाकी सब के लिए VARCHAR।

**Q2. DATETIME vs TIMESTAMP?**
TIMESTAMP 4 bytes, UTC में बदलता है और 1970 से 2038 तक सीमित। DATETIME 5 bytes, कोई time zone बदलाव नहीं, range वर्ष 1000 से 9999।

**Q3. पैसे के लिए DECIMAL क्यों?**
DECIMAL सटीक है; FLOAT/DOUBLE binary अनुमान हैं और rounding errors देते हैं।

**Q4. क्या MySQL में BOOLEAN type है?**
सिर्फ TINYINT(1) के alias के रूप में। TRUE 1 है और FALSE 0।

**Q5. ENUM और SET में क्या अंतर है?**
ENUM सूची में से ठीक एक value की अनुमति देता है; SET 64 तक सूचीबद्ध values का कोई भी संयोजन।

**Q6. VARCHAR vs TEXT?**
VARCHAR inline store होता है, defaults और पूरे indexes ले सकता है, छोटी values के लिए सबसे अच्छा। TEXT लंबी सामग्री के लिए, off-page store, सिर्फ prefix से index।

## Quick recap

- समूह: nb2cd = Numeric, Boolean, Binary, Character, Date, और JSON।
- सबसे छोटा integer जो फिट हो; UNSIGNED positive range दोगुनी कर देता है।
- पैसे के लिए DECIMAL, FLOAT/DOUBLE सिर्फ अनुमानित values के लिए।
- CHAR तय और padded, VARCHAR बदलती लंबाई prefix के साथ।
- TIMESTAMP time zone बदलता है और 2038 में खत्म; DATETIME दोनों नहीं करता।
- BOOLEAN = TINYINT(1)।
- JSON की जाँच होती है और `->` व `->>` से query होता है।
