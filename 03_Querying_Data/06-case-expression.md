# CASE Expression

CASE adds if-then-else logic to SQL. Learn simple and searched CASE, using it in SELECT, ORDER BY, UPDATE and aggregates for pivots, and the IF() function.

## What is CASE and why it matters

A teacher converts marks into grades: 90+ is A, 75+ is B, otherwise C. That is if-then-else logic. SQL has no `if` statement inside a normal query, but it has the **CASE expression**, which returns a value based on conditions.

Because CASE is an **expression** (it returns a value), you can use it almost anywhere a column or value is allowed: SELECT, WHERE, ORDER BY, GROUP BY, UPDATE ... SET, and inside aggregate functions.

Our `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## Two forms of CASE

| Form | Syntax | Use when |
|---|---|---|
| Simple CASE | `CASE expr WHEN value THEN result ... END` | comparing one expression for equality with fixed values |
| Searched CASE | `CASE WHEN condition THEN result ... END` | any condition: ranges, AND/OR, IS NULL, LIKE |

### Simple CASE

```sql
SELECT name,
       CASE dept_id
         WHEN 10 THEN 'Engineering'
         WHEN 20 THEN 'Sales'
         WHEN 30 THEN 'HR'
         ELSE 'Unassigned'
       END AS department
FROM employees;
```

| name | department |
|---|---|
| Amit | Engineering |
| Priya | Sales |
| Rahul | Engineering |
| Sneha | HR |
| Vikram | Sales |
| Neha | Unassigned |

> **Note:** Simple CASE uses `=`, so `CASE dept_id WHEN NULL THEN ...` never matches (NULL = NULL is UNKNOWN). Neha falls into `ELSE`. To test NULL use a searched CASE with `WHEN dept_id IS NULL`.

### Searched CASE

```sql
SELECT name, salary,
       CASE
         WHEN salary >= 80000 THEN 'High'
         WHEN salary >= 55000 THEN 'Medium'
         ELSE 'Low'
       END AS salary_band
FROM employees;
```

| name | salary | salary_band |
|---|---|---|
| Amit | 60000.00 | Medium |
| Priya | 75000.00 | Medium |
| Rahul | 50000.00 | Low |
| Sneha | 90000.00 | High |
| Vikram | 45000.00 | Low |
| Neha | 55000.00 | Medium |

### Rules to remember

1. WHEN clauses are checked **top to bottom**; the **first** TRUE one wins. Put the most specific condition first (if `>= 55000` came first, Sneha would be "Medium").
2. Without `ELSE`, unmatched rows get **NULL**.
3. Every THEN/ELSE should return the same kind of data type.
4. Always close with `END` (and give the column an alias).

## CASE in ORDER BY (custom sorting)

```sql
-- HR first, then Engineering, then Sales, unassigned last
SELECT name, dept_id
FROM employees
ORDER BY CASE dept_id
           WHEN 30 THEN 1
           WHEN 10 THEN 2
           WHEN 20 THEN 3
           ELSE 4
         END,
         name;
```

| name | dept_id |
|---|---|
| Sneha | 30 |
| Amit | 10 |
| Rahul | 10 |
| Priya | 20 |
| Vikram | 20 |
| Neha | NULL |

## CASE in aggregates: conditional counting

Aggregates ignore NULL, so `CASE ... THEN 1 END` (no ELSE) counts only matching rows.

```sql
SELECT dept_id,
       COUNT(*)                                      AS total,
       COUNT(CASE WHEN salary >= 55000 THEN 1 END)   AS earning_55k_plus,
       SUM(CASE WHEN salary < 55000 THEN 1 ELSE 0 END) AS below_55k
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | total | earning_55k_plus | below_55k |
|---|---|---|---|
| NULL | 1 | 1 | 0 |
| 10 | 2 | 1 | 1 |
| 20 | 2 | 1 | 1 |
| 30 | 1 | 1 | 0 |

> **Tip:** In MySQL a condition is 1 or 0, so `SUM(salary >= 55000)` is a short form. CASE is portable to other databases.

## Pivot: turning rows into columns

A manager wants one row with departments as columns. CASE inside SUM does this "pivot":

```sql
SELECT
  SUM(CASE WHEN dept_id = 10 THEN salary END) AS engineering,
  SUM(CASE WHEN dept_id = 20 THEN salary END) AS sales,
  SUM(CASE WHEN dept_id = 30 THEN salary END) AS hr,
  COUNT(CASE WHEN dept_id IS NULL THEN 1 END) AS unassigned_people
FROM employees;
```

| engineering | sales | hr | unassigned_people |
|---|---|---|---|
| 110000.00 | 120000.00 | 90000.00 | 1 |

The same trick builds reports like "orders per month as columns" or "present/absent count per student". More grouping in [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md).

## CASE in WHERE

Possible, but usually a plain AND/OR is clearer:

```sql
-- Engineering needs 55k+, everyone else 70k+
SELECT name FROM employees
WHERE salary >= CASE WHEN dept_id = 10 THEN 55000 ELSE 70000 END;
```

| name |
|---|
| Amit |
| Priya |
| Sneha |

## The IF() function

`IF(condition, value_if_true, value_if_false)` is MySQL's short form for a two-way CASE.

```sql
SELECT name, salary,
       IF(salary >= 60000, 'Yes', 'No') AS senior_pay
FROM employees;
```

| name | salary | senior_pay |
|---|---|---|
| Amit | 60000.00 | Yes |
| Priya | 75000.00 | Yes |
| Rahul | 50000.00 | No |
| Sneha | 90000.00 | Yes |
| Vikram | 45000.00 | No |
| Neha | 55000.00 | No |

| Tool | Branches | Standard SQL? | Best for |
|---|---|---|---|
| `CASE` | any number | Yes | multi-way logic, portable code |
| `IF()` | exactly 2 | No (MySQL only) | quick yes/no |
| `IFNULL()` / `COALESCE()` | NULL replacement | COALESCE yes | default values |

> **Note:** The `CASE ... END CASE` **statement** inside stored procedures is different from the CASE **expression** here. See [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md).

## CASE in UPDATE

Give different raises in one statement: Engineering +10%, Sales +5%, others unchanged.

```sql
UPDATE employees
SET salary = CASE dept_id
               WHEN 10 THEN salary * 1.10
               WHEN 20 THEN salary * 1.05
               ELSE salary            -- important: keep others unchanged
             END;

SELECT name, dept_id, salary FROM employees;
```

| name | dept_id | salary |
|---|---|---|
| Amit | 10 | 66000.00 |
| Priya | 20 | 78750.00 |
| Rahul | 10 | 55000.00 |
| Sneha | 30 | 90000.00 |
| Vikram | 20 | 47250.00 |
| Neha | NULL | 55000.00 |

> **Note:** Without `ELSE salary`, Sneha and Neha would get `salary = NULL`. Always add ELSE in an UPDATE CASE, or limit rows with `WHERE dept_id IN (10, 20)`.

## Common mistakes

- Forgetting `END`, or writing `END CASE` in a normal query.
- Wrong WHEN order, so a broad condition catches rows first.
- Missing ELSE in UPDATE, which sets values to NULL.
- Using `CASE col WHEN NULL` to test for NULL.
- Mixing data types in THEN branches (`THEN 1 ... THEN 'one'`), causing surprising conversions.
- Using `COUNT(CASE WHEN ... THEN 0 END)`: 0 is not NULL, so it is still counted. Use `THEN 1 END` with COUNT or `ELSE 0` with SUM.

## Interview questions

**Q1. Difference between simple and searched CASE?**
Simple CASE compares one expression with values using `=`. Searched CASE evaluates independent boolean conditions, so it supports ranges, IS NULL, LIKE, etc.

**Q2. What does CASE return when no WHEN matches and there is no ELSE?**
NULL.

**Q3. How do you count rows matching a condition per group?**
`SUM(CASE WHEN cond THEN 1 ELSE 0 END)` or `COUNT(CASE WHEN cond THEN 1 END)` with GROUP BY.

**Q4. How do you pivot rows into columns in MySQL?**
MySQL has no PIVOT keyword; use aggregate functions with CASE, one CASE per output column.

**Q5. CASE vs IF()?**
CASE is standard and supports many branches; IF() is MySQL-only with exactly two outcomes.

## Quick recap

- CASE is an expression that returns a value based on conditions.
- Simple CASE checks equality; searched CASE checks any condition.
- First matching WHEN wins; no match and no ELSE gives NULL.
- Use CASE in ORDER BY for custom sort orders.
- CASE inside SUM/COUNT gives conditional counts and pivots.
- In UPDATE, always add `ELSE column` to keep other rows unchanged.
- `IF(cond, a, b)` is MySQL's two-way shortcut.
