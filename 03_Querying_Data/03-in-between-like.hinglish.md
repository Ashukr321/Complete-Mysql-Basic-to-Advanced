# IN, BETWEEN aur LIKE samjho

IN list se match karta hai, BETWEEN range se, aur LIKE aur REGEXP text patterns se. Har ek seekho, saath mein NOT IN ka NULL trap aur date range ke gotchas.

## Ye operators kyun hain

Flipkart ka filter panel socho: "Brand Samsung, Apple ya OnePlus" (list), "Price 10,000 se 20,000 ke beech" (range), "Name mein 'Pro' ho" (pattern). Ye sab `=`, `>=`, `OR` se bhi likh sakte ho, lekin `IN`, `BETWEEN` aur `LIKE` inhe chhota aur readable bana dete hain.

Hamara `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## IN: list ki kisi bhi value se match

`col IN (a, b, c)` matlab `col = a OR col = b OR col = c` ka short form.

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

IN strings ke saath bhi chalta hai (`name IN ('Amit', 'Neha')`) aur subquery ke saath bhi ([Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md) dekho).

## NOT IN aur NULL trap

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id NOT IN (10, 30);
```

| name | dept_id |
|---|---|
| Priya | 20 |
| Vikram | 20 |

Neha (NULL department) gayab hai, bilkul `<>` jaisa.

Bada trap: **agar NOT IN ki list mein ek bhi NULL hai, to query koi row return nahi karti.**

`x NOT IN (1, 2, NULL)` ka matlab hai `x <> 1 AND x <> 2 AND x <> NULL`. Aakhri part UNKNOWN hai, isliye poori condition kabhi TRUE nahi hoti.

```sql
-- Goal: wo employees jo kisi ke manager nahi hain
SELECT name
FROM employees
WHERE emp_id NOT IN (SELECT manager_id FROM employees);
-- Empty set! manager_id mein NULL hai (Amit ki row)
```

Fix 1: subquery se NULLs hata do.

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

Fix 2 (better): `NOT EXISTS` use karo, ye NULL-safe hai.

```sql
SELECT e.name
FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM employees m WHERE m.manager_id = e.emp_id);
```

Result upar jaisa hi.

> **Interview tip:** "NOT IN kuch return nahi kar raha, kyun?" classic question hai. Jawab: list/subquery mein NULL hai. NOT EXISTS use karo ya NULLs filter karo.

## BETWEEN: inclusive range

`col BETWEEN low AND high` matlab `col >= low AND col <= high`. **Dono ends include hote hain.**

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

> **Note:** Order matter karta hai. `BETWEEN 60000 AND 50000` kuch nahi deta, kyunki koi value ek saath >= 60000 aur <= 50000 nahi ho sakti.

### Dates ke saath BETWEEN

```sql
SELECT name, hire_date
FROM employees
WHERE hire_date BETWEEN '2020-01-01' AND '2021-12-31';
```

| name | hire_date |
|---|---|
| Priya | 2020-07-15 |
| Rahul | 2021-01-10 |

`DATE` column ke liye ye safe hai. `DATETIME` column ke saath ye trap hai:

```sql
-- orders.created_at DATETIME hai
-- '2024-01-31 18:45:00' miss ho jayega kyunki '2024-01-31' ka matlab '2024-01-31 00:00:00' hai
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31';

-- Sahi: half-open range
WHERE created_at >= '2024-01-01' AND created_at < '2024-02-01';
```

BETWEEN strings par bhi chalta hai (alphabetical): `name BETWEEN 'A' AND 'M'`, lekin dhyan do ki `'Mohan'`, `'M'` se bada hai aur exclude ho jayega.

## LIKE: pattern matching

| Wildcard | Kya match karta hai | Example | Matches |
|---|---|---|---|
| `%` | zero ya zyada characters | `'A%'` | Amit, Ankit, A |
| `_` | bilkul ek character | `'_a%'` | Rahul, Ravi |

```sql
-- A se start
SELECT name FROM employees WHERE name LIKE 'A%';
```

| name |
|---|
| Amit |

```sql
-- a par end
SELECT name FROM employees WHERE name LIKE '%a';
```

| name |
|---|
| Priya |
| Sneha |
| Neha |

```sql
-- Kahin bhi i ho
SELECT name FROM employees WHERE name LIKE '%i%';
```

| name |
|---|
| Amit |
| Priya |
| Vikram |

```sql
-- Doosra letter a / bilkul 4 letters
SELECT name FROM employees WHERE name LIKE '_a%';     -- Rahul
SELECT name FROM employees WHERE name LIKE '____';    -- Amit, Neha
```

| Pattern | Result |
|---|---|
| `'_a%'` | Rahul |
| `'____'` | Amit, Neha |

> **Note:** Default `_ci` collation mein LIKE case-insensitive hai (`'a%'` bhi `Amit` match karega). Case-sensitive matching ke liye `name LIKE BINARY 'a%'` ya `COLLATE utf8mb4_bin` use karo.

### % aur _ ko escape karna

Agar data mein hi `%` ya `_` ho to? Ek `promo_codes` table lo:

| code |
|---|
| SAVE10 |
| FLAT_50 |
| 50%OFF |
| NEWUSER |

```sql
-- Galat: '_' wildcard hai, isliye ye 1+ character wale har code ko match karega
SELECT code FROM promo_codes WHERE code LIKE '%_%';

-- Sahi: backslash se escape karo (default escape character)
SELECT code FROM promo_codes WHERE code LIKE '%\_%';
```

| code |
|---|
| FLAT_50 |

```sql
-- Custom escape character se literal %
SELECT code FROM promo_codes WHERE code LIKE '%!%%' ESCAPE '!';
```

| code |
|---|
| 50%OFF |

### LIKE aur indexes

| Pattern | `name` par index use ho sakta hai? |
|---|---|
| `'Am%'` (prefix) | Haan, range scan ban jata hai |
| `'%it'` ya `'%mi%'` | Nahi, full scan (FULLTEXT search consider karo) |

[Indexes](../08_Database_Objects/02-indexes.md) dekho.

## REGEXP basics

`REGEXP` (`RLIKE` aur `REGEXP_LIKE()` jaisa hi) regular expressions match karta hai. LIKE ke ulat, ye string mein **kahin bhi** match karta hai jab tak anchor na karo.

| Symbol | Matlab |
|---|---|
| `^` / `$` | string ka start / end |
| `.` | koi bhi ek character |
| `[abc]` / `[a-z]` | set / range se ek character |
| `a\|b` | a ya b |
| `*`, `+`, `?`, `{n}` | 0+, 1+, 0 ya 1, bilkul n baar |

```sql
-- Naam vowel se start hota hai
SELECT name FROM employees WHERE name REGEXP '^[AEIOU]';
```

| name |
|---|
| Amit |

```sql
-- Naam bilkul Amit ya Neha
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

| Operator | Kiske liye | Lamba equivalent | NULL behaviour |
|---|---|---|---|
| `IN (a,b)` | values ki list | `= a OR = b` | NULL col kabhi match nahi |
| `NOT IN (a,b)` | list exclude | `<> a AND <> b` | list mein NULL = koi row nahi |
| `BETWEEN a AND b` | inclusive range | `>= a AND <= b` | NULL kabhi match nahi |
| `LIKE` | simple pattern | koi nahi | NULL kabhi match nahi |
| `REGEXP` | complex pattern | koi nahi | NULL kabhi match nahi |

## Common mistakes

- Aisi subquery ke saath `NOT IN` jo NULL de sakti hai.
- Sochna ki BETWEEN end values exclude karta hai.
- DATETIME column par end date ke saath BETWEEN use karna.
- Data mein `_` ya `%` ho to escape karna bhool jana.
- `LIKE 'abc'` (bina wildcard) se contains search expect karna; ye sirf equality hai.
- Bade tables par `%` se start hone wale LIKE patterns lagana aur sochna ki slow kyun hai.

## Interview questions

**Q1. BETWEEN inclusive hai ya exclusive?**
Dono ends par inclusive: `BETWEEN 10 AND 20` mein 10 aur 20 dono shamil hain.

**Q2. `NOT IN` empty result kyun de sakta hai?**
Agar list ya subquery mein NULL hai, to har comparison UNKNOWN ho jata hai. `NOT EXISTS` use karo ya NULLs filter karo.

**Q3. LIKE mein `%` aur `_` ka fark?**
`%` zero ya zyada characters match karta hai, `_` bilkul ek.

**Q4. Column mein literal `%` kaise search karein?**
Escape karo: `LIKE '%\%%'` ya `LIKE '%!%%' ESCAPE '!'`.

**Q5. LIKE vs REGEXP?**
LIKE sirf `%` aur `_` support karta hai aur poori string match karta hai. REGEXP full regular expressions support karta hai aur kahin bhi match karta hai jab tak `^`/`$` se anchor na karo.

## Quick recap

- `IN` kai ORs ka short form hai.
- `NOT IN` mein ek bhi NULL ho to kuch nahi milta: `NOT EXISTS` prefer karo.
- `BETWEEN` inclusive hai; DATETIME ranges ke liye `>=` aur `<` use karo.
- LIKE: `%` = kitne bhi characters, `_` = ek character.
- Wildcards ko `\` ya custom `ESCAPE` character se escape karo.
- Prefix patterns (`'abc%'`) index use kar sakte hain; `'%abc'` nahi.
- Complex patterns ke liye `REGEXP` / `REGEXP_LIKE()`.
