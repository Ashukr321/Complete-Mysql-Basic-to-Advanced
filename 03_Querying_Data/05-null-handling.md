# NULL Handling

NULL means a value is missing or unknown. Learn IS NULL, how NULL behaves in comparisons, maths, aggregates and sorting, and IFNULL, COALESCE, NULLIF and the <=> operator.

## What NULL means

In a school admission form, the "Phone number" box is empty for some students. That does not mean the phone number is `0` or an empty string. It means **we do not know it**. SQL represents this "unknown / not applicable" state with `NULL`.

| Value | Meaning |
|---|---|
| `NULL` | unknown or missing, no value at all |
| `0` | a known number, zero |
| `''` (empty string) | a known string with zero characters |

> **Note:** NULL is not a value, it is a marker for "no value". So NULL is never equal to anything, not even to another NULL.

We use a small `students` table:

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

## IS NULL and IS NOT NULL

```sql
-- Wrong: = NULL is UNKNOWN for every row
SELECT name FROM students WHERE phone = NULL;
-- Empty set

-- Right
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

## NULL in comparisons: three-valued logic

SQL logic has three values: TRUE, FALSE and **UNKNOWN** (shown as NULL). WHERE keeps only TRUE rows.

```sql
SELECT NULL = NULL   AS a,
       NULL <> 1     AS b,
       NULL > 0      AS c,
       NULL IS NULL  AS d;
```

| a | b | c | d |
|---|---|---|---|
| NULL | NULL | NULL | 1 |

This is why `WHERE marks <> 85` does **not** return Pooja and Arjun, and why `NOT IN` with a NULL returns nothing (see [IN, BETWEEN and LIKE](03-in-between-like.md)).

## NULL in arithmetic and strings

Any arithmetic with NULL gives NULL. `CONCAT` with any NULL argument also gives NULL.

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

> **Tip:** `CONCAT_WS(' - ', name, phone)` skips NULL arguments instead of returning NULL.

## IFNULL, COALESCE and NULLIF

| Function | Returns | Example | Result |
|---|---|---|---|
| `IFNULL(a, b)` | `a` if not NULL, else `b` | `IFNULL(NULL, 0)` | 0 |
| `COALESCE(a, b, c, ...)` | first non-NULL argument | `COALESCE(NULL, NULL, 7)` | 7 |
| `NULLIF(a, b)` | NULL if `a = b`, else `a` | `NULLIF(5, 5)` | NULL |
| `ISNULL(a)` | 1 if `a` is NULL, else 0 | `ISNULL(NULL)` | 1 |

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

`COALESCE` is standard SQL and takes many arguments, e.g. `COALESCE(mobile, landline, email, 'No contact')`. `IFNULL` is MySQL-specific and takes exactly two.

### NULLIF to avoid division by zero

```sql
SELECT 100 / NULLIF(0, 0) AS safe_divide,   -- NULL instead of a warning
       NULLIF(5, 3)       AS not_equal;
```

| safe_divide | not_equal |
|---|---|
| NULL | 5 |

A common use: `revenue / NULLIF(order_count, 0)` returns NULL when there are no orders. `NULLIF(phone, '')` turns empty strings into NULL.

## NULL in aggregate functions

All aggregate functions **ignore NULLs**, except `COUNT(*)`.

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

`AVG(marks)` = 157 / 2, not 157 / 4. Decide which one your business question needs.

> **Note:** If every value is NULL (or there are no rows), `SUM`, `AVG`, `MIN`, `MAX` return NULL while `COUNT` returns 0. Use `COALESCE(SUM(x), 0)` for reports.

`GROUP BY` and `DISTINCT` put all NULLs into **one** group (see [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md)).

## NULL in sorting

MySQL treats NULL as smaller than any value: **first in ASC, last in DESC.**

```sql
SELECT name, marks FROM students ORDER BY marks, name;
```

| name | marks |
|---|---|
| Arjun | NULL |
| Pooja | NULL |
| Karan | 72 |
| Riya | 85 |

MySQL has no `NULLS LAST` keyword. Sort on `marks IS NULL` first (0 for values, 1 for NULL):

```sql
-- NULLs last while keeping ascending order
SELECT name, marks FROM students ORDER BY marks IS NULL, marks, name;
```

| name | marks |
|---|---|
| Karan | 72 |
| Riya | 85 |
| Arjun | NULL |
| Pooja | NULL |

## The null-safe equal operator `<=>`

`<=>` works like `=` but treats NULL as a comparable value: it always returns 1 or 0, never NULL.

| Expression | `=` result | `<=>` result |
|---|---|---|
| `1 = 1` / `1 <=> 1` | 1 | 1 |
| `1 = NULL` / `1 <=> NULL` | NULL | 0 |
| `NULL = NULL` / `NULL <=> NULL` | NULL | 1 |

```sql
-- Same as IS NULL
SELECT name FROM students WHERE phone <=> NULL;
-- Karan, Arjun
```

It is very useful when comparing two nullable columns, e.g. finding rows where an old and new value differ, including NULL changes: `WHERE NOT (old_phone <=> new_phone)`.

## NULL and constraints (preview)

- `NOT NULL` forbids NULL in a column.
- A `UNIQUE` column can hold **many** NULLs, since NULLs are not equal to each other.
- A `PRIMARY KEY` column can never be NULL.

See [Constraints](../04_Constraints_and_Keys/01-constraints.md).

## Common mistakes

- Writing `= NULL` or `<> NULL` instead of `IS NULL` / `IS NOT NULL`.
- Treating NULL, 0 and `''` as the same thing.
- Forgetting that `AVG` ignores NULLs, which can inflate averages.
- Concatenating with a NULL column and getting a NULL full string.
- Using `NOT IN` against a column that has NULLs.
- Showing NULL totals in reports instead of `COALESCE(SUM(x), 0)`.

## Interview questions

**Q1. What is NULL? Is it the same as 0 or an empty string?**
NULL means missing/unknown. 0 and `''` are known values, so they are different from NULL.

**Q2. Why does `WHERE col = NULL` return no rows?**
Any comparison with NULL gives UNKNOWN, and WHERE keeps only TRUE. Use `IS NULL`.

**Q3. Difference between IFNULL and COALESCE?**
IFNULL takes 2 arguments and is MySQL-specific; COALESCE is standard SQL and returns the first non-NULL of any number of arguments.

**Q4. How do aggregate functions treat NULL?**
They ignore NULLs. `COUNT(*)` counts all rows; `COUNT(col)` counts only non-NULL values.

**Q5. What does `<=>` do?**
NULL-safe equality: `NULL <=> NULL` is 1 and `1 <=> NULL` is 0, never NULL.

**Q6. How do you sort NULLs last in MySQL?**
`ORDER BY col IS NULL, col`.

## Quick recap

- NULL = unknown; it is not 0 and not `''`.
- Test with `IS NULL` / `IS NOT NULL`, never `= NULL`.
- Comparisons with NULL give UNKNOWN; arithmetic and CONCAT with NULL give NULL.
- `IFNULL`, `COALESCE` replace NULLs; `NULLIF` creates them (great for divide-by-zero).
- Aggregates ignore NULLs, except `COUNT(*)`.
- NULLs sort first in ASC; use `ORDER BY col IS NULL, col` for NULLs last.
- `<=>` is the NULL-safe equal operator.
