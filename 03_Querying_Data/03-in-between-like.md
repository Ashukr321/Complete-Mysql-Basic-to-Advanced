# IN, BETWEEN and LIKE

IN matches a list, BETWEEN matches a range, and LIKE and REGEXP match text patterns. Learn each, plus the NOT IN NULL trap and date range gotchas.

## Why these operators exist

Think of a Flipkart filter panel: "Brand is Samsung, Apple or OnePlus" (a list), "Price between 10,000 and 20,000" (a range), "Name contains 'Pro'" (a pattern). You could write all of these with `=`, `>=`, `OR`, but `IN`, `BETWEEN` and `LIKE` make them short and readable.

Our `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## IN: match any value in a list

`col IN (a, b, c)` is shorthand for `col = a OR col = b OR col = c`.

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id IN (10, 30);
```

| name | dept_id |
|---|---|
| Amit | 10 |
| Rahul | 10 |
| Sneha | 30 |

IN also works with strings (`name IN ('Amit', 'Neha')`) and with a subquery (see [Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md)).

## NOT IN and the NULL trap

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id NOT IN (10, 30);
```

| name | dept_id |
|---|---|
| Priya | 20 |
| Vikram | 20 |

Neha (NULL department) is missing, as with `<>`.

The bigger trap: **if the NOT IN list contains a NULL, the query returns no rows at all.**

`x NOT IN (1, 2, NULL)` means `x <> 1 AND x <> 2 AND x <> NULL`. The last part is UNKNOWN, so the whole condition is never TRUE.

```sql
-- Goal: employees who are not anyone's manager
SELECT name
FROM employees
WHERE emp_id NOT IN (SELECT manager_id FROM employees);
-- Empty set! manager_id contains a NULL (Amit's row)
```

Fix 1: remove NULLs from the subquery.

```sql
SELECT name
FROM employees
WHERE emp_id NOT IN (SELECT manager_id FROM employees
                     WHERE manager_id IS NOT NULL);
```

| name |
|---|
| Rahul |
| Sneha |
| Vikram |
| Neha |

Fix 2 (preferred): use `NOT EXISTS`, which is NULL-safe.

```sql
SELECT e.name
FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM employees m WHERE m.manager_id = e.emp_id);
```

Same result as above.

> **Interview tip:** "NOT IN returns nothing, why?" is a classic. Answer: the list/subquery has a NULL. Use NOT EXISTS or filter NULLs.

## BETWEEN: inclusive range

`col BETWEEN low AND high` means `col >= low AND col <= high`. **Both ends are included.**

```sql
SELECT name, salary
FROM employees
WHERE salary BETWEEN 50000 AND 60000;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Rahul | 50000.00 |
| Neha | 55000.00 |

```sql
SELECT name, salary
FROM employees
WHERE salary NOT BETWEEN 50000 AND 60000;
```

| name | salary |
|---|---|
| Priya | 75000.00 |
| Sneha | 90000.00 |
| Vikram | 45000.00 |

> **Note:** Order matters. `BETWEEN 60000 AND 50000` returns nothing because no value is >= 60000 and <= 50000 at the same time.

### BETWEEN with dates

```sql
SELECT name, hire_date
FROM employees
WHERE hire_date BETWEEN '2020-01-01' AND '2021-12-31';
```

| name | hire_date |
|---|---|
| Priya | 2020-07-15 |
| Rahul | 2021-01-10 |

This is safe for a `DATE` column. With a `DATETIME` column it is a trap:

```sql
-- orders.created_at is DATETIME
-- Misses '2024-01-31 18:45:00' because '2024-01-31' means '2024-01-31 00:00:00'
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31';

-- Correct: half-open range
WHERE created_at >= '2024-01-01' AND created_at < '2024-02-01';
```

BETWEEN also works on strings (alphabetical): `name BETWEEN 'A' AND 'M'`, but note that `'Mohan'` is greater than `'M'` and is excluded.

## LIKE: pattern matching

| Wildcard | Matches | Example | Matches |
|---|---|---|---|
| `%` | zero or more characters | `'A%'` | Amit, Ankit, A |
| `_` | exactly one character | `'_a%'` | Rahul, Ravi |

```sql
-- Starts with A
SELECT name FROM employees WHERE name LIKE 'A%';
```

| name |
|---|
| Amit |

```sql
-- Ends with a
SELECT name FROM employees WHERE name LIKE '%a';
```

| name |
|---|
| Priya |
| Sneha |
| Neha |

```sql
-- Contains i anywhere
SELECT name FROM employees WHERE name LIKE '%i%';
```

| name |
|---|
| Amit |
| Priya |
| Vikram |

```sql
-- Second letter is a / exactly 4 letters
SELECT name FROM employees WHERE name LIKE '_a%';     -- Rahul
SELECT name FROM employees WHERE name LIKE '____';    -- Amit, Neha
```

| Pattern | Result |
|---|---|
| `'_a%'` | Rahul |
| `'____'` | Amit, Neha |

> **Note:** With the default `_ci` collation, LIKE is case-insensitive (`'a%'` also matches `Amit`). For case-sensitive matching use `name LIKE BINARY 'a%'` or `COLLATE utf8mb4_bin`.

### Escaping % and _

What if the data itself contains `%` or `_`? Take a `promo_codes` table:

| code |
|---|
| SAVE10 |
| FLAT_50 |
| 50%OFF |
| NEWUSER |

```sql
-- Wrong: '_' is a wildcard, so this matches every code with 1+ characters
SELECT code FROM promo_codes WHERE code LIKE '%_%';

-- Right: escape it with backslash (the default escape character)
SELECT code FROM promo_codes WHERE code LIKE '%\_%';
```

| code |
|---|
| FLAT_50 |

```sql
-- Literal % using a custom escape character
SELECT code FROM promo_codes WHERE code LIKE '%!%%' ESCAPE '!';
```

| code |
|---|
| 50%OFF |

### LIKE and indexes

| Pattern | Can use an index on `name`? |
|---|---|
| `'Am%'` (prefix) | Yes, it becomes a range scan |
| `'%it'` or `'%mi%'` | No, full scan (consider FULLTEXT search) |

See [Indexes](../08_Database_Objects/02-indexes.md).

## REGEXP basics

`REGEXP` (same as `RLIKE` and `REGEXP_LIKE()`) matches regular expressions. Unlike LIKE, it matches **anywhere** in the string unless you anchor it.

| Symbol | Meaning |
|---|---|
| `^` / `$` | start / end of string |
| `.` | any one character |
| `[abc]` / `[a-z]` | one character from a set / range |
| `a\|b` | a or b |
| `*`, `+`, `?`, `{n}` | 0+, 1+, 0 or 1, exactly n times |

```sql
-- Name starts with a vowel
SELECT name FROM employees WHERE name REGEXP '^[AEIOU]';
```

| name |
|---|
| Amit |

```sql
-- Name is exactly Amit or Neha
SELECT name FROM employees WHERE name REGEXP '^(Amit|Neha)$';
```

| name |
|---|
| Amit |
| Neha |

```sql
-- MySQL 8 functions
SELECT REGEXP_LIKE('Rahul', 'ul$')         AS ends_ul,
       REGEXP_REPLACE('98-76-54', '-', '') AS digits;
```

| ends_ul | digits |
|---|---|
| 1 | 987654 |

## Comparison table

| Operator | Use for | Equivalent long form | NULL behaviour |
|---|---|---|---|
| `IN (a,b)` | list of values | `= a OR = b` | NULL col never matches |
| `NOT IN (a,b)` | exclude list | `<> a AND <> b` | NULL in list kills all rows |
| `BETWEEN a AND b` | inclusive range | `>= a AND <= b` | NULL never matches |
| `LIKE` | simple pattern | none | NULL never matches |
| `REGEXP` | complex pattern | none | NULL never matches |

## Common mistakes

- Using `NOT IN` with a subquery that can return NULL.
- Thinking BETWEEN excludes the end values.
- Using BETWEEN with an end date on a DATETIME column.
- Forgetting to escape `_` or `%` when they are part of the data.
- Expecting `LIKE 'abc'` (no wildcard) to do a contains search; it is just equality.
- Starting LIKE patterns with `%` on big tables and wondering why it is slow.

## Interview questions

**Q1. Is BETWEEN inclusive or exclusive?**
Inclusive on both ends: `BETWEEN 10 AND 20` includes 10 and 20.

**Q2. Why can `NOT IN` return an empty result?**
If the list or subquery contains NULL, every comparison becomes UNKNOWN. Use `NOT EXISTS` or filter NULLs.

**Q3. Difference between `%` and `_` in LIKE?**
`%` matches zero or more characters, `_` matches exactly one.

**Q4. How do you search for a literal `%` in a column?**
Escape it: `LIKE '%\%%'` or `LIKE '%!%%' ESCAPE '!'`.

**Q5. LIKE vs REGEXP?**
LIKE supports only `%` and `_` and matches the whole string. REGEXP supports full regular expressions and matches anywhere unless anchored with `^`/`$`.

## Quick recap

- `IN` is a short form for many ORs.
- `NOT IN` with any NULL returns nothing: prefer `NOT EXISTS`.
- `BETWEEN` is inclusive; use `>=` and `<` for DATETIME ranges.
- LIKE: `%` = any number of characters, `_` = one character.
- Escape wildcards with `\` or a custom `ESCAPE` character.
- Prefix patterns (`'abc%'`) can use indexes; `'%abc'` cannot.
- `REGEXP` / `REGEXP_LIKE()` handle complex patterns.
