# NULL handling समझें

NULL का मतलब है value मौजूद नहीं या अज्ञात है। IS NULL, comparisons, गणित, aggregates और sorting में NULL का व्यवहार, और IFNULL, COALESCE, NULLIF व <=> सीखें।

## NULL का मतलब क्या है

School admission form में कुछ students का "Phone number" box खाली है। इसका मतलब यह नहीं कि phone number `0` है या empty string है। इसका मतलब है **हमें पता नहीं**। SQL इस "अज्ञात / लागू नहीं" स्थिति को `NULL` से दर्शाता है।

| Value | मतलब |
|---|---|
| `NULL` | अज्ञात या missing, कोई value ही नहीं |
| `0` | एक ज्ञात संख्या, शून्य |
| `''` (empty string) | एक ज्ञात string जिसमें शून्य characters हैं |

> **Note:** NULL एक value नहीं, "कोई value नहीं" का marker है। इसलिए NULL किसी के भी बराबर नहीं होता, दूसरे NULL के भी नहीं।

हम एक छोटा `students` table इस्तेमाल करेंगे:

```sql
CREATE TABLE students (
  student_id INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  phone      VARCHAR(15),
  marks      INT
);

INSERT INTO students VALUES
(1, 'Riya',  '9876500001', 85),
(2, 'Karan', NULL,         72),
(3, 'Pooja', '9876500003', NULL),
(4, 'Arjun', NULL,         NULL);
```

| student_id | name | phone | marks |
|---|---|---|---|
| 1 | Riya | 9876500001 | 85 |
| 2 | Karan | NULL | 72 |
| 3 | Pooja | 9876500003 | NULL |
| 4 | Arjun | NULL | NULL |

## IS NULL और IS NOT NULL

```sql
-- गलत: = NULL हर row के लिए UNKNOWN है
SELECT name FROM students WHERE phone = NULL;
-- Empty set

-- सही
SELECT name FROM students WHERE phone IS NULL;
```

| name |
|---|
| Karan |
| Arjun |

```sql
SELECT name FROM students WHERE marks IS NOT NULL;
```

| name |
|---|
| Riya |
| Karan |

## Comparisons में NULL: three-valued logic

SQL logic में तीन values हैं: TRUE, FALSE और **UNKNOWN** (NULL के रूप में दिखता है)। WHERE सिर्फ़ TRUE rows रखता है।

```sql
SELECT NULL = NULL   AS a,
       NULL <> 1     AS b,
       NULL > 0      AS c,
       NULL IS NULL  AS d;
```

| a | b | c | d |
|---|---|---|---|
| NULL | NULL | NULL | 1 |

इसी वजह से `WHERE marks <> 85` Pooja और Arjun को **नहीं** देता, और NULL वाला `NOT IN` कुछ नहीं लौटाता ([IN, BETWEEN and LIKE](03-in-between-like.md) देखें)।

## Arithmetic और strings में NULL

NULL के साथ कोई भी arithmetic NULL देता है। `CONCAT` में एक भी argument NULL हो तो result NULL।

```sql
SELECT name,
       marks + 5                 AS grace_marks,
       CONCAT(name, ' - ', phone) AS contact
FROM students;
```

| name | grace_marks | contact |
|---|---|---|
| Riya | 90 | Riya - 9876500001 |
| Karan | 77 | NULL |
| Pooja | NULL | Pooja - 9876500003 |
| Arjun | NULL | NULL |

> **Tip:** `CONCAT_WS(' - ', name, phone)` NULL arguments को छोड़ देता है, NULL नहीं लौटाता।

## IFNULL, COALESCE और NULLIF

| Function | क्या लौटाता है | Example | Result |
|---|---|---|---|
| `IFNULL(a, b)` | `a` अगर NULL नहीं, वरना `b` | `IFNULL(NULL, 0)` | 0 |
| `COALESCE(a, b, c, ...)` | पहला non-NULL argument | `COALESCE(NULL, NULL, 7)` | 7 |
| `NULLIF(a, b)` | `a = b` हो तो NULL, वरना `a` | `NULLIF(5, 5)` | NULL |
| `ISNULL(a)` | `a` NULL हो तो 1, वरना 0 | `ISNULL(NULL)` | 1 |

```sql
SELECT name,
       IFNULL(phone, 'Not given')        AS phone,
       COALESCE(marks, 0)                AS marks
FROM students;
```

| name | phone | marks |
|---|---|---|
| Riya | 9876500001 | 85 |
| Karan | Not given | 72 |
| Pooja | 9876500003 | 0 |
| Arjun | Not given | 0 |

`COALESCE` standard SQL है और कई arguments लेता है, जैसे `COALESCE(mobile, landline, email, 'No contact')`। `IFNULL` MySQL-specific है और ठीक दो arguments लेता है।

### Division by zero से बचने के लिए NULLIF

```sql
SELECT 100 / NULLIF(0, 0) AS safe_divide,   -- warning की जगह NULL
       NULLIF(5, 3)       AS not_equal;
```

| safe_divide | not_equal |
|---|---|
| NULL | 5 |

आम उपयोग: `revenue / NULLIF(order_count, 0)` orders न हों तो NULL देता है। `NULLIF(phone, '')` empty strings को NULL बना देता है।

## Aggregate functions में NULL

सभी aggregate functions **NULLs को ignore** करते हैं, सिर्फ़ `COUNT(*)` को छोड़कर।

```sql
SELECT COUNT(*)                 AS total_students,
       COUNT(marks)             AS with_marks,
       SUM(marks)               AS total,
       AVG(marks)               AS avg_marks,
       AVG(COALESCE(marks, 0))  AS avg_as_zero
FROM students;
```

| total_students | with_marks | total | avg_marks | avg_as_zero |
|---|---|---|---|---|
| 4 | 2 | 157 | 78.5000 | 39.2500 |

`AVG(marks)` = 157 / 2, न कि 157 / 4। तय करें कि आपके business सवाल को कौन सा चाहिए।

> **Note:** अगर हर value NULL हो (या rows ही न हों), तो `SUM`, `AVG`, `MIN`, `MAX` NULL देते हैं जबकि `COUNT` 0 देता है। Reports के लिए `COALESCE(SUM(x), 0)` इस्तेमाल करें।

`GROUP BY` और `DISTINCT` सभी NULLs को **एक** group में रखते हैं ([GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) देखें)।

## Sorting में NULL

MySQL NULL को हर value से छोटा मानता है: **ASC में पहले, DESC में आख़िर में।**

```sql
SELECT name, marks FROM students ORDER BY marks, name;
```

| name | marks |
|---|---|
| Arjun | NULL |
| Pooja | NULL |
| Karan | 72 |
| Riya | 85 |

MySQL में `NULLS LAST` keyword नहीं है। पहले `marks IS NULL` पर sort करें (values के लिए 0, NULL के लिए 1):

```sql
-- बढ़ता क्रम रखते हुए NULLs आख़िर में
SELECT name, marks FROM students ORDER BY marks IS NULL, marks, name;
```

| name | marks |
|---|---|
| Karan | 72 |
| Riya | 85 |
| Arjun | NULL |
| Pooja | NULL |

## Null-safe equal operator `<=>`

`<=>` `=` की तरह ही काम करता है लेकिन NULL को तुलना योग्य value मानता है: हमेशा 1 या 0 देता है, कभी NULL नहीं।

| Expression | `=` result | `<=>` result |
|---|---|---|
| `1 = 1` / `1 <=> 1` | 1 | 1 |
| `1 = NULL` / `1 <=> NULL` | NULL | 0 |
| `NULL = NULL` / `NULL <=> NULL` | NULL | 1 |

```sql
-- IS NULL जैसा ही
SELECT name FROM students WHERE phone <=> NULL;
-- Karan, Arjun
```

दो nullable columns compare करते समय यह बहुत काम आता है, जैसे वे rows खोजना जहाँ old और new value अलग है, NULL बदलाव समेत: `WHERE NOT (old_phone <=> new_phone)`।

## NULL और constraints (झलक)

- `NOT NULL` column में NULL की अनुमति नहीं देता।
- `UNIQUE` column में **कई** NULLs हो सकते हैं, क्योंकि NULLs एक-दूसरे के बराबर नहीं होते।
- `PRIMARY KEY` column कभी NULL नहीं हो सकता।

[Constraints](../04_Constraints_and_Keys/01-constraints.md) देखें।

## Common mistakes

- `IS NULL` / `IS NOT NULL` की जगह `= NULL` या `<> NULL` लिखना।
- NULL, 0 और `''` को एक ही चीज़ समझना।
- भूल जाना कि `AVG` NULLs ignore करता है, जिससे average बढ़ा हुआ दिख सकता है।
- NULL column के साथ concatenate करके पूरी string NULL पाना।
- NULLs वाले column के विरुद्ध `NOT IN` इस्तेमाल करना।
- Reports में `COALESCE(SUM(x), 0)` की जगह NULL totals दिखाना।

## Interview questions

**Q1. NULL क्या है? क्या यह 0 या empty string जैसा है?**
NULL का मतलब missing/अज्ञात। 0 और `''` ज्ञात values हैं, इसलिए NULL से अलग हैं।

**Q2. `WHERE col = NULL` कोई row क्यों नहीं देता?**
NULL के साथ हर comparison UNKNOWN देता है, और WHERE सिर्फ़ TRUE रखता है। `IS NULL` इस्तेमाल करें।

**Q3. IFNULL और COALESCE में फ़र्क?**
IFNULL 2 arguments लेता है और MySQL-specific है; COALESCE standard SQL है और कितने भी arguments में से पहला non-NULL देता है।

**Q4. Aggregate functions NULL को कैसे treat करते हैं?**
NULLs ignore करते हैं। `COUNT(*)` सभी rows गिनता है; `COUNT(col)` सिर्फ़ non-NULL values।

**Q5. `<=>` क्या करता है?**
NULL-safe equality: `NULL <=> NULL` 1 है और `1 <=> NULL` 0 है, कभी NULL नहीं।

**Q6. MySQL में NULLs को आख़िर में कैसे sort करें?**
`ORDER BY col IS NULL, col`।

## Quick recap

- NULL = अज्ञात; यह 0 नहीं और `''` भी नहीं।
- `IS NULL` / `IS NOT NULL` से जाँचें, कभी `= NULL` नहीं।
- NULL के साथ comparisons UNKNOWN देते हैं; arithmetic और CONCAT NULL देते हैं।
- `IFNULL`, `COALESCE` NULLs बदलते हैं; `NULLIF` NULL बनाता है (divide-by-zero के लिए बढ़िया)।
- Aggregates NULLs ignore करते हैं, सिर्फ़ `COUNT(*)` नहीं।
- ASC में NULLs पहले आते हैं; NULLs आख़िर के लिए `ORDER BY col IS NULL, col`।
- `<=>` NULL-safe equal operator है।
