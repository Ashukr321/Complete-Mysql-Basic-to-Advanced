# UNION, INTERSECT and EXCEPT

Set operations stack the results of two SELECT queries vertically: UNION combines them, INTERSECT keeps common rows and EXCEPT keeps rows only in the first.

## What are set operations

Joins put tables **side by side** (more columns). Set operations put query results **one below the other** (more rows).

Analogy: a college has a list of students and a list of employees. The principal asks:

| Question | Operation |
|---|---|
| "Give me everyone on either list" | UNION |
| "Who is on both lists?" (a student who also works here) | INTERSECT |
| "Who is a student but not an employee?" | EXCEPT |

```
   student        emp
  +-------+    +-------+
  | 1  2 [| 3 4 |] 5  6 |
  +-------+    +-------+
UNION     = 1 2 3 4 5 6
INTERSECT = 3 4
student EXCEPT emp = 1 2
```

## The owner's flow diagram

![Union and intersect notes](../union%20and%20intersect%20.png)

The diagram shows the whole practice flow:

1. **create database** and **use database**.
2. From there, two branches: **create student table** and **create emp table**.
3. From each table select the same shape of data: `student id, name` and `emp id, name`.
4. Both results go into **union** (or **intersect**).
5. The output is a **new result table**.

The notes on the left list the rules: the number of columns must be the same, data types must match, column order must be the same, column names come from the first SELECT, UNION removes duplicates, and the order of the result is not guaranteed.

> **Note:** The diagram says intersect returns rows "not present in table". That is actually the definition of **EXCEPT**. **INTERSECT** returns only the rows present in **both** results.

## Practice setup

```sql
CREATE DATABASE college;
USE college;

CREATE TABLE student (id INT, name VARCHAR(50));
CREATE TABLE emp     (id INT, name VARCHAR(50));

INSERT INTO student VALUES (1,'Aman'), (2,'Riya'), (3,'Karan'), (4,'Pooja');
INSERT INTO emp     VALUES (3,'Karan'), (4,'Pooja'), (5,'Suresh'), (6,'Meena');
```

Karan and Pooja are in both tables (they study and also work part-time).

## UNION

UNION combines both results and **removes duplicate rows** (`UNION` = `UNION DISTINCT`).

```sql
SELECT id, name FROM student
UNION
SELECT id, name FROM emp
ORDER BY id;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Karan |
| 4 | Pooja |
| 5 | Suresh |
| 6 | Meena |

## UNION ALL

UNION ALL keeps **every row, including duplicates**. It is faster because MySQL does not need to remove duplicates.

```sql
SELECT id, name FROM student
UNION ALL
SELECT id, name FROM emp
ORDER BY id;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Karan |
| 3 | Karan |
| 4 | Pooja |
| 4 | Pooja |
| 5 | Suresh |
| 6 | Meena |

| | UNION | UNION ALL |
|---|---|---|
| Duplicates | Removed | Kept |
| Speed | Slower (extra dedup step) | Faster |
| Row count here | 6 | 8 |
| Use when | You need unique rows | Data cannot overlap, or you need all rows (e.g. totals) |

> **Tip:** Add a label column to know where each row came from:

```sql
SELECT id, name, 'student' AS source FROM student
UNION ALL
SELECT id, name, 'emp' FROM emp
ORDER BY id, source;
```

| id | name | source |
|---|---|---|
| 1 | Aman | student |
| 2 | Riya | student |
| 3 | Karan | emp |
| 3 | Karan | student |
| 4 | Pooja | emp |
| 4 | Pooja | student |
| 5 | Suresh | emp |
| 6 | Meena | emp |

## Rules of UNION (and all set operations)

1. **Same number of columns** in every SELECT. Otherwise: `ERROR 1222: The used SELECT statements have a different number of columns`.
2. **Compatible data types** in matching positions. MySQL is lenient and converts (e.g. INT + VARCHAR becomes VARCHAR), so mismatches may not error but give odd data.
3. **Same column order**. Columns are matched by position, not by name.
4. **Column names come from the first SELECT**.
5. **Order is not guaranteed** unless you add one `ORDER BY` at the very end.

```sql
-- rule 4: result column is named student_id
SELECT id AS student_id, name FROM student
UNION
SELECT id, name FROM emp
ORDER BY student_id
LIMIT 2;
```

| student_id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

```sql
-- rule 3 broken: no error, but data is mixed up
SELECT id, name FROM student WHERE id = 1
UNION
SELECT name, id FROM emp WHERE id = 5;
```

| id | name |
|---|---|
| 1 | Aman |
| Suresh | 5 |

> **Note:** To sort or limit an individual SELECT, wrap it in parentheses: `(SELECT ... ORDER BY id LIMIT 2) UNION (SELECT ...)`. A final `ORDER BY` applies to the whole combined result.

## INTERSECT (MySQL 8.0.31+)

INTERSECT returns rows that appear in **both** results (duplicates removed).

```sql
SELECT id, name FROM student
INTERSECT
SELECT id, name FROM emp;
```

| id | name |
|---|---|
| 3 | Karan |
| 4 | Pooja |

## EXCEPT (MySQL 8.0.31+)

EXCEPT returns rows from the first result that are **not** in the second. Order of the queries matters.

```sql
SELECT id, name FROM student
EXCEPT
SELECT id, name FROM emp;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

```sql
SELECT id, name FROM emp
EXCEPT
SELECT id, name FROM student;
```

| id | name |
|---|---|
| 5 | Suresh |
| 6 | Meena |

> **Note:** Oracle calls EXCEPT `MINUS`. MySQL does not support `MINUS`. In MySQL 8.0.31+, `INTERSECT` has higher precedence than `UNION` and `EXCEPT`; use parentheses when mixing them. `INTERSECT ALL` and `EXCEPT ALL` keep duplicates.

## Emulating INTERSECT and EXCEPT on older MySQL

Before 8.0.31 (and in many interviews) you must write these with IN, EXISTS or JOIN.

### INTERSECT emulation

```sql
-- 1) IN with a row constructor
SELECT DISTINCT id, name FROM student
WHERE (id, name) IN (SELECT id, name FROM emp);

-- 2) EXISTS
SELECT DISTINCT s.id, s.name FROM student s
WHERE EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id AND e.name = s.name);

-- 3) INNER JOIN on all columns
SELECT DISTINCT s.id, s.name
FROM student s
JOIN emp e ON e.id = s.id AND e.name = s.name;
```

All three return:

| id | name |
|---|---|
| 3 | Karan |
| 4 | Pooja |

### EXCEPT emulation

```sql
-- 1) NOT EXISTS (safest)
SELECT DISTINCT s.id, s.name FROM student s
WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id AND e.name = s.name);

-- 2) LEFT JOIN ... IS NULL (anti-join)
SELECT DISTINCT s.id, s.name
FROM student s
LEFT JOIN emp e ON e.id = s.id AND e.name = s.name
WHERE e.id IS NULL;

-- 3) NOT IN
SELECT DISTINCT id, name FROM student
WHERE (id, name) NOT IN (SELECT id, name FROM emp);
```

All three return:

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

> **Interview tip:** `NOT IN` returns **no rows at all** if the subquery contains a NULL, because `x NOT IN (..., NULL)` is never TRUE. Prefer `NOT EXISTS`. See [outer joins](03-outer-joins.md) for the anti-join pattern.

> **Note:** Set operations treat two NULLs as equal (duplicates), but `=` in a JOIN or EXISTS does not. If columns can be NULL, use the null-safe operator `<=>` in emulations.

## Set operations vs joins

| | JOIN | UNION / INTERSECT / EXCEPT |
|---|---|---|
| Direction | Horizontal (adds columns) | Vertical (adds/filters rows) |
| Needs | A join condition | Same column count and compatible types |
| Typical use | Combine related tables | Combine similar results from different tables |

## Common mistakes

- Different number of columns in the SELECTs (error 1222).
- Swapping column order, which silently mixes data.
- Using UNION when UNION ALL is enough, paying for an unnecessary dedup.
- Putting `ORDER BY` in the first SELECT without parentheses and expecting it to sort only that part.
- Using `MINUS`, or INTERSECT/EXCEPT on MySQL older than 8.0.31.
- Using `NOT IN` with a subquery that can return NULL.

## Interview questions

**Q1. Difference between UNION and UNION ALL?**
UNION removes duplicates; UNION ALL keeps them and is faster.

**Q2. What are the rules for UNION?**
Same number of columns, compatible data types, same column order. Column names come from the first SELECT, and only a final ORDER BY guarantees order.

**Q3. Does MySQL support INTERSECT and EXCEPT?**
Yes, from MySQL 8.0.31. Earlier versions need IN/EXISTS/JOIN emulations.

**Q4. How do you find students who are not employees without EXCEPT?**
`SELECT s.* FROM student s WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id);` or a LEFT JOIN with `WHERE e.id IS NULL`.

**Q5. Difference between JOIN and UNION?**
JOIN combines columns from related tables side by side; UNION stacks rows of similar queries one below the other.

## Quick recap

- UNION = all rows from both, duplicates removed; UNION ALL keeps duplicates and is faster.
- INTERSECT = rows in both; EXCEPT = rows in the first but not the second.
- Rules: same column count, compatible types, same order; names from the first SELECT.
- Use a final ORDER BY; otherwise result order is not guaranteed.
- INTERSECT/EXCEPT are native from MySQL 8.0.31; no MINUS in MySQL.
- On older versions, emulate with IN/EXISTS/JOIN; prefer NOT EXISTS over NOT IN.
