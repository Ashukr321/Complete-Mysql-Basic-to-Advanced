# WHERE and Operators

WHERE filters rows using conditions. Learn comparison, logical (AND, OR, NOT) and arithmetic operators, their precedence, and when to use backticks.

## What is WHERE and why it matters

Imagine a bank clerk with a ledger of every account. A customer asks, "Show me accounts with balance above 1 lakh". The clerk does not read out every account, only the ones that match. `WHERE` is that filter: it keeps only rows for which the condition is **TRUE**.

```sql
SELECT columns
FROM table
WHERE condition;
```

WHERE also works with `UPDATE` and `DELETE` (see [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md)). Forgetting it there changes every row.

We use the same `employees` table from [SELECT and DISTINCT](01-select-and-distinct.md):

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## Comparison operators

| Operator | Meaning | Example |
|---|---|---|
| `=` | equal | `dept_id = 10` |
| `<>` or `!=` | not equal | `dept_id <> 10` |
| `>` / `<` | greater / less than | `salary > 50000` |
| `>=` / `<=` | greater / less or equal | `salary <= 60000` |
| `<=>` | NULL-safe equal | `manager_id <=> NULL` |

```sql
SELECT name, salary
FROM employees
WHERE salary > 55000;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Priya | 75000.00 |
| Sneha | 90000.00 |

### Comparing text and dates

Strings and dates go inside single quotes. Dates use the `'YYYY-MM-DD'` format.

```sql
-- Employees who joined in 2021 or later
SELECT name, hire_date
FROM employees
WHERE hire_date >= '2021-01-01';
```

| name | hire_date |
|---|---|
| Rahul | 2021-01-10 |
| Vikram | 2022-03-05 |
| Neha | 2023-06-01 |

> **Note:** With the default collation (`utf8mb4_0900_ai_ci`) string comparison is case-insensitive: `WHERE name = 'amit'` matches `Amit`.

### The NULL surprise with `<>`

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id <> 10;
```

| name | dept_id |
|---|---|
| Priya | 20 |
| Sneha | 30 |
| Vikram | 20 |

Neha (dept_id NULL) is missing. `NULL <> 10` is not TRUE, it is UNKNOWN, and WHERE only keeps TRUE rows. Use `IS NULL` to include her. Details in [NULL handling](05-null-handling.md).

## Logical operators: AND, OR, NOT

| Operator | Row is kept when |
|---|---|
| `AND` (`&&`) | **both** conditions are TRUE |
| `OR` (`\|\|`) | **at least one** condition is TRUE |
| `NOT` (`!`) | the condition is FALSE |

```sql
-- AND: Sales department AND salary above 50000
SELECT name FROM employees
WHERE dept_id = 20 AND salary > 50000;
```

| name |
|---|
| Priya |

```sql
-- OR: Engineering OR very high salary
SELECT name FROM employees
WHERE dept_id = 10 OR salary > 80000;
```

| name |
|---|
| Amit |
| Rahul |
| Sneha |

```sql
-- NOT: everyone outside department 10 (NULL is again excluded)
SELECT name FROM employees
WHERE NOT dept_id = 10;
```

| name |
|---|
| Priya |
| Sneha |
| Vikram |

### Truth table with NULL (three-valued logic)

| A | B | A AND B | A OR B |
|---|---|---|---|
| TRUE | NULL | NULL | TRUE |
| FALSE | NULL | FALSE | NULL |
| NULL | NULL | NULL | NULL |

`NOT NULL` is still NULL.

## Operator precedence

MySQL evaluates operators in this order (highest first):

| Priority | Operators |
|---|---|
| 1 | `()` parentheses |
| 2 | unary `-`, `!` |
| 3 | `*`, `/`, `DIV`, `%`, `MOD` |
| 4 | `+`, `-` |
| 5 | comparisons `=`, `<>`, `<`, `>`, `IS`, `LIKE`, `IN`, `BETWEEN` |
| 6 | `NOT` |
| 7 | `AND` |
| 8 | `OR` |

**AND binds tighter than OR.** This is the most common WHERE bug:

```sql
-- Intended: (dept 10 or 20) earning more than 70000
SELECT name FROM employees
WHERE dept_id = 10 OR dept_id = 20 AND salary > 70000;
-- Actually read as: dept_id = 10 OR (dept_id = 20 AND salary > 70000)
```

| name |
|---|
| Amit |
| Priya |
| Rahul |

```sql
-- Fixed with parentheses
SELECT name FROM employees
WHERE (dept_id = 10 OR dept_id = 20) AND salary > 70000;
```

| name |
|---|
| Priya |

> **Tip:** Whenever you mix AND and OR, always add parentheses. They cost nothing and remove all doubt.

## Arithmetic operators

| Operator | Meaning | `SELECT` | Result |
|---|---|---|---|
| `+` | add | `7 + 2` | 9 |
| `-` | subtract | `7 - 2` | 5 |
| `*` | multiply | `7 * 2` | 14 |
| `/` | divide (decimal) | `7 / 2` | 3.5000 |
| `DIV` | integer divide | `7 DIV 2` | 3 |
| `%` / `MOD` | remainder | `7 % 2` | 1 |

```sql
-- Arithmetic inside WHERE: monthly salary after 20% tax above 50000
SELECT name, salary * 0.8 AS after_tax
FROM employees
WHERE salary * 0.8 > 50000;
```

| name | after_tax |
|---|---|
| Priya | 60000.000 |
| Sneha | 72000.000 |

```sql
-- Even emp_id using MOD
SELECT emp_id, name FROM employees WHERE emp_id % 2 = 0;
```

| emp_id | name |
|---|---|
| 2 | Priya |
| 4 | Sneha |
| 6 | Neha |

> **Note:** Division by zero returns NULL in MySQL (with a warning), not an error, e.g. `SELECT 10 / 0;` gives NULL. Any arithmetic with NULL also gives NULL.

## Backticks for identifiers

Backticks `` ` `` quote **identifiers** (table and column names). Single quotes `'...'` are for **string values**.

You need backticks when a name is a reserved word or has spaces/special characters:

```sql
CREATE TABLE `order` (
  `order id` INT,
  `select`   VARCHAR(20)
);

SELECT `order id`, `select`
FROM `order`
WHERE `select` = 'express';
```

| Quote | Used for | Example |
|---|---|---|
| `` `name` `` | identifiers | `` `order` `` |
| `'text'` | string literals | `'Amit'` |
| `"text"` | strings by default (identifiers only in `ANSI_QUOTES` mode) | `"Amit"` |

> **Tip:** Best practice is to avoid reserved words and spaces in names (`orders`, `order_id`) so you never need backticks.

## Common mistakes

- Mixing AND/OR without parentheses.
- Writing `WHERE dept_id = NULL` (always UNKNOWN); use `IS NULL`.
- Expecting `<>` or `NOT` to return NULL rows.
- Using single quotes for column names: `WHERE 'name' = 'Amit'` compares two strings, not a column.
- Applying functions on indexed columns in WHERE (e.g. `YEAR(hire_date) = 2021`) which can stop index use; prefer a range.

## Interview questions

**Q1. Which has higher precedence, AND or OR?**
AND. `a OR b AND c` is read as `a OR (b AND c)`. Use parentheses to be explicit.

**Q2. Why does `WHERE col <> 5` not return rows where col is NULL?**
Comparing with NULL gives UNKNOWN, and WHERE keeps only TRUE rows.

**Q3. What is the difference between `/` and `DIV`?**
`/` gives a decimal result (7/2 = 3.5000), `DIV` gives the integer part (7 DIV 2 = 3).

**Q4. When do you need backticks?**
For identifiers that are reserved words or contain spaces/special characters, like `` `order` `` or `` `order id` ``.

**Q5. What happens on division by zero in MySQL?**
It returns NULL with a warning (in strict mode inside INSERT/UPDATE it can raise an error).

## Quick recap

- WHERE keeps rows whose condition is TRUE.
- Comparison: `=`, `<>`/`!=`, `<`, `>`, `<=`, `>=`, `<=>`.
- AND needs both, OR needs one, NOT flips the condition.
- AND is evaluated before OR: use parentheses.
- NULL comparisons give UNKNOWN, so those rows are filtered out.
- Arithmetic: `+ - * /`, `DIV` for integer division, `%`/`MOD` for remainder.
- Backticks quote identifiers; single quotes quote strings.
