# NULL handling samjho

NULL ka matlab hai value missing ya unknown hai. IS NULL, comparisons, maths, aggregates aur sorting mein NULL ka behaviour, aur IFNULL, COALESCE, NULLIF aur <=> seekho.

## NULL ka matlab kya hai

School admission form mein kuch students ka "Phone number" box khaali hai. Iska matlab ye nahi ki phone number `0` hai ya empty string hai. Iska matlab hai **hume pata nahi**. SQL is "unknown / not applicable" state ko `NULL` se dikhata hai.

| Value | Matlab |
|---|---|
| `NULL` | unknown ya missing, koi value hi nahi |
| `0` | ek known number, zero |
| `''` (empty string) | ek known string jisme zero characters hain |

> **Note:** NULL ek value nahi, "no value" ka marker hai. Isliye NULL kisi ke bhi barabar nahi hota, doosre NULL ke bhi nahi.

Hum ek chhota `students` table use karenge:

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

## IS NULL aur IS NOT NULL

```sql
-- Galat: = NULL har row ke liye UNKNOWN hai
SELECT name FROM students WHERE phone = NULL;
-- Empty set

-- Sahi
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

## Comparisons mein NULL: three-valued logic

SQL logic mein teen values hain: TRUE, FALSE aur **UNKNOWN** (NULL dikhta hai). WHERE sirf TRUE rows rakhta hai.

```sql
SELECT NULL = NULL   AS a,
       NULL <> 1     AS b,
       NULL > 0      AS c,
       NULL IS NULL  AS d;
```

| a | b | c | d |
|---|---|---|---|
| NULL | NULL | NULL | 1 |

Isi wajah se `WHERE marks <> 85` Pooja aur Arjun ko **nahi** deta, aur NULL wala `NOT IN` kuch return nahi karta ([IN, BETWEEN and LIKE](03-in-between-like.md) dekho).

## Arithmetic aur strings mein NULL

NULL ke saath koi bhi arithmetic NULL deta hai. `CONCAT` mein ek bhi argument NULL ho to result NULL.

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

> **Tip:** `CONCAT_WS(' - ', name, phone)` NULL arguments ko skip karta hai, NULL return nahi karta.

## IFNULL, COALESCE aur NULLIF

| Function | Kya return karta hai | Example | Result |
|---|---|---|---|
| `IFNULL(a, b)` | `a` agar NULL nahi, warna `b` | `IFNULL(NULL, 0)` | 0 |
| `COALESCE(a, b, c, ...)` | pehla non-NULL argument | `COALESCE(NULL, NULL, 7)` | 7 |
| `NULLIF(a, b)` | `a = b` ho to NULL, warna `a` | `NULLIF(5, 5)` | NULL |
| `ISNULL(a)` | `a` NULL ho to 1, warna 0 | `ISNULL(NULL)` | 1 |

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

`COALESCE` standard SQL hai aur kai arguments leta hai, jaise `COALESCE(mobile, landline, email, 'No contact')`. `IFNULL` MySQL-specific hai aur bilkul do arguments leta hai.

### Division by zero se bachne ke liye NULLIF

```sql
SELECT 100 / NULLIF(0, 0) AS safe_divide,   -- warning ki jagah NULL
       NULLIF(5, 3)       AS not_equal;
```

| safe_divide | not_equal |
|---|---|
| NULL | 5 |

Common use: `revenue / NULLIF(order_count, 0)` orders na hon to NULL deta hai. `NULLIF(phone, '')` empty strings ko NULL bana deta hai.

## Aggregate functions mein NULL

Saare aggregate functions **NULLs ko ignore** karte hain, sirf `COUNT(*)` ko chhodkar.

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

`AVG(marks)` = 157 / 2, na ki 157 / 4. Decide karo ki aapke business question ko kaunsa chahiye.

> **Note:** Agar har value NULL ho (ya rows hi na hon), to `SUM`, `AVG`, `MIN`, `MAX` NULL dete hain jabki `COUNT` 0 deta hai. Reports ke liye `COALESCE(SUM(x), 0)` use karo.

`GROUP BY` aur `DISTINCT` saare NULLs ko **ek** group mein daalte hain ([GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) dekho).

## Sorting mein NULL

MySQL NULL ko har value se chhota maanta hai: **ASC mein pehle, DESC mein aakhir mein.**

```sql
SELECT name, marks FROM students ORDER BY marks, name;
```

| name | marks |
|---|---|
| Arjun | NULL |
| Pooja | NULL |
| Karan | 72 |
| Riya | 85 |

MySQL mein `NULLS LAST` keyword nahi hai. Pehle `marks IS NULL` par sort karo (values ke liye 0, NULL ke liye 1):

```sql
-- Ascending order rakhte hue NULLs aakhir mein
SELECT name, marks FROM students ORDER BY marks IS NULL, marks, name;
```

| name | marks |
|---|---|
| Karan | 72 |
| Riya | 85 |
| Arjun | NULL |
| Pooja | NULL |

## Null-safe equal operator `<=>`

`<=>` `=` jaisa hi kaam karta hai lekin NULL ko comparable value maanta hai: hamesha 1 ya 0 deta hai, kabhi NULL nahi.

| Expression | `=` result | `<=>` result |
|---|---|---|
| `1 = 1` / `1 <=> 1` | 1 | 1 |
| `1 = NULL` / `1 <=> NULL` | NULL | 0 |
| `NULL = NULL` / `NULL <=> NULL` | NULL | 1 |

```sql
-- IS NULL jaisa hi
SELECT name FROM students WHERE phone <=> NULL;
-- Karan, Arjun
```

Do nullable columns compare karte waqt ye bahut kaam aata hai, jaise wo rows dhundhna jahan old aur new value alag hai, NULL changes samet: `WHERE NOT (old_phone <=> new_phone)`.

## NULL aur constraints (preview)

- `NOT NULL` column mein NULL allow nahi karta.
- `UNIQUE` column mein **kai** NULLs ho sakte hain, kyunki NULLs ek doosre ke barabar nahi hote.
- `PRIMARY KEY` column kabhi NULL nahi ho sakta.

[Constraints](../04_Constraints_and_Keys/01-constraints.md) dekho.

## Common mistakes

- `IS NULL` / `IS NOT NULL` ki jagah `= NULL` ya `<> NULL` likhna.
- NULL, 0 aur `''` ko ek hi cheez samajhna.
- Bhool jana ki `AVG` NULLs ignore karta hai, jisse average badha hua dikh sakta hai.
- NULL column ke saath concatenate karke poori string NULL pana.
- NULLs wale column ke against `NOT IN` use karna.
- Reports mein `COALESCE(SUM(x), 0)` ki jagah NULL totals dikhana.

## Interview questions

**Q1. NULL kya hai? Kya ye 0 ya empty string jaisa hai?**
NULL ka matlab missing/unknown. 0 aur `''` known values hain, isliye NULL se alag hain.

**Q2. `WHERE col = NULL` koi row kyun nahi deta?**
NULL ke saath har comparison UNKNOWN deta hai, aur WHERE sirf TRUE rakhta hai. `IS NULL` use karo.

**Q3. IFNULL aur COALESCE mein fark?**
IFNULL 2 arguments leta hai aur MySQL-specific hai; COALESCE standard SQL hai aur kitne bhi arguments mein se pehla non-NULL deta hai.

**Q4. Aggregate functions NULL ko kaise treat karte hain?**
NULLs ignore karte hain. `COUNT(*)` saari rows count karta hai; `COUNT(col)` sirf non-NULL values.

**Q5. `<=>` kya karta hai?**
NULL-safe equality: `NULL <=> NULL` 1 hai aur `1 <=> NULL` 0 hai, kabhi NULL nahi.

**Q6. MySQL mein NULLs ko aakhir mein kaise sort karein?**
`ORDER BY col IS NULL, col`.

## Quick recap

- NULL = unknown; ye 0 nahi aur `''` bhi nahi.
- `IS NULL` / `IS NOT NULL` se test karo, kabhi `= NULL` nahi.
- NULL ke saath comparisons UNKNOWN dete hain; arithmetic aur CONCAT NULL dete hain.
- `IFNULL`, `COALESCE` NULLs replace karte hain; `NULLIF` NULL banata hai (divide-by-zero ke liye badhiya).
- Aggregates NULLs ignore karte hain, sirf `COUNT(*)` nahi.
- ASC mein NULLs pehle aate hain; NULLs aakhir ke liye `ORDER BY col IS NULL, col`.
- `<=>` NULL-safe equal operator hai.
