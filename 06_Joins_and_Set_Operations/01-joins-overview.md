# SQL Joins Overview

A JOIN combines rows from two or more tables using a related column. This page shows every join type at a glance, with MySQL queries for all 7 Venn diagrams.

![SQL joins cheat sheet](../sql%20join.jpg)

## Why joins exist

Imagine a school. The class register lists students with a class code, and a separate notice board lists which teacher runs each class code. To answer "who is Rohan's class teacher?" you look at both and match the class code. That matching is a JOIN.

Databases work the same way because data is **normalised**: instead of repeating "Engineering" in every employee row, we store departments once and keep only `dept_id` in `employees`. This saves space and avoids update anomalies (see [Normal forms](../09_Normalization/02-normal-forms.md)). The price: to see an employee with their department name, you must join the tables back together using the [foreign key](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md).

## Sample tables

```sql
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50)
);

CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

INSERT INTO departments VALUES
(10,'HR'),(20,'Engineering'),(30,'Sales'),(40,'Marketing');

INSERT INTO employees VALUES
(1,'Aarav',20,90000,NULL,'2019-04-10'),
(2,'Priya',20,75000,1,'2020-06-15'),
(3,'Rohan',30,50000,1,'2021-01-20'),
(4,'Sneha',10,45000,1,'2022-03-01'),
(5,'Vikram',30,55000,3,'2021-08-11'),
(6,'Neha',NULL,40000,1,'2023-02-14');
```

**employees** (table A, the left table)

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

**departments** (table B, the right table)

| dept_id | dept_name |
|---|---|
| 10 | HR |
| 20 | Engineering |
| 30 | Sales |
| 40 | Marketing |

Two "edge" rows make the joins interesting:

- **Neha** has no department (`dept_id` is NULL) — she exists only in A.
- **Marketing** has no employees — it exists only in B.

## Anatomy of a join

```sql
SELECT e.name, d.dept_name
FROM employees AS e
INNER JOIN departments AS d
  ON e.dept_id = d.dept_id;
```

- `FROM employees` is the **left** table (A), `JOIN departments` is the **right** table (B).
- `e` and `d` are table aliases, so you can write `e.name` instead of `employees.name`.
- `ON` holds the match condition. In the cheat sheet it is written `A.KEY = B.KEY`; here KEY is `dept_id`.

## The 7 Venn diagrams, one by one

In each picture the pink area is what the query returns.

### 1. Inner join (only the overlap)

Rows that have a match in **both** tables.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |

Neha (no dept) and Marketing (no employees) are both dropped. Details in [INNER JOIN](02-inner-join.md).

### 2. Left inclusive (all of A)

Every row of A, plus matching B data. Where B has no match, B columns are NULL.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

### 3. Right inclusive (all of B)

Every row of B, plus matching A data.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY d.dept_id, e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 4 | Sneha | HR |
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 5 | Vikram | Sales |
| NULL | NULL | Marketing |

> **Tip:** `A RIGHT JOIN B` gives the same rows as `B LEFT JOIN A`. Most teams write only LEFT JOINs for readability.

### 4. Left exclusive (A only, no match in B)

A LEFT JOIN, then keep only rows where the B side came back NULL. This is called an **anti-join**.

```sql
SELECT e.emp_id, e.name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;
```

| emp_id | name |
|---|---|
| 6 | Neha |

Real use: "employees not assigned to any department", "customers who never ordered".

### 5. Right exclusive (B only, no match in A)

```sql
SELECT d.dept_id, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL;
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

Real use: "departments with no employees", "products never sold".

> **Tip:** In the `IS NULL` check, test a column of the *other* table that can never be NULL in a real match: its primary key or the join column. Testing a nullable column such as `salary` gives wrong answers.

### 6. Full outer inclusive (everything from A and B)

The cheat sheet writes `A FULL OUTER JOIN B`. **MySQL does not support `FULL OUTER JOIN`** (you get a syntax error). Emulate it by combining a LEFT JOIN and a RIGHT JOIN with `UNION`:

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| NULL | NULL | Marketing |
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

`UNION` removes the 5 matched rows that both halves return twice. NULL sorts first in ascending order in MySQL, so Marketing appears on top.

> **Note:** `UNION` also removes rows that are genuinely identical in your data. If that matters, use `LEFT JOIN ... UNION ALL` + the right-exclusive query (step 5). More in [UNION, INTERSECT, EXCEPT](05-union-intersect-except.md).

### 7. Full outer exclusive (A only + B only, no overlap)

Everything that did **not** match: the two anti-joins stacked together. Because the halves cannot overlap, `UNION ALL` is safe and faster.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL
UNION ALL
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL;
```

| emp_id | name | dept_name |
|---|---|---|
| 6 | Neha | NULL |
| NULL | NULL | Marketing |

Real use: data reconciliation, e.g. "which records exist in only one of the two systems?"

### Summary of the cheat sheet

| Diagram | MySQL query | Rows here |
|---|---|---|
| Inner join | `A INNER JOIN B ON ...` | 5 |
| Left inclusive | `A LEFT JOIN B ON ...` | 6 |
| Right inclusive | `A RIGHT JOIN B ON ...` | 6 |
| Left exclusive | `A LEFT JOIN B ON ... WHERE B.key IS NULL` | 1 |
| Right exclusive | `A RIGHT JOIN B ON ... WHERE A.key IS NULL` | 1 |
| Full outer inclusive | `LEFT JOIN ... UNION ... RIGHT JOIN` | 7 |
| Full outer exclusive | left exclusive `UNION ALL` right exclusive | 2 |

## All join types at a glance

| Join | Returns | MySQL support | Notes |
|---|---|---|---|
| `INNER JOIN` (or `JOIN`) | matching rows only | Yes | default join, see [INNER JOIN](02-inner-join.md) |
| `LEFT [OUTER] JOIN` | all left + matching right | Yes | see [Outer joins](03-outer-joins.md) |
| `RIGHT [OUTER] JOIN` | all right + matching left | Yes | rewrite as LEFT JOIN for clarity |
| `FULL OUTER JOIN` | all rows of both | **No** | emulate with `UNION` |
| `CROSS JOIN` | every row × every row | Yes | 6 × 4 = 24 rows here |
| Self join | table joined to itself | Yes | employee → manager |
| `NATURAL JOIN` | auto-joins on same-named columns | Yes | risky, avoid |

Self, cross and natural joins are covered in [Self, cross and natural join](04-self-cross-natural-join.md).

> **Interview tip:** In MySQL, `JOIN`, `INNER JOIN` and `CROSS JOIN` are syntactic equivalents; `CROSS JOIN` with an `ON` clause behaves like an inner join. In standard SQL they are different, so always write what you mean.

## Common mistakes

- Writing `FULL OUTER JOIN` in MySQL and getting error 1064. Use the `UNION` emulation.
- Forgetting the `ON` condition, which silently produces a cartesian product (24 rows instead of 5).
- Putting a filter on the right table in `WHERE` after a LEFT JOIN, which turns it back into an inner join. See [Outer joins](03-outer-joins.md).
- Using `UNION ALL` for the full outer inclusive emulation and getting matched rows twice.
- Checking `IS NULL` on a nullable non-key column in an anti-join.
- Selecting `*` from joined tables and getting two `dept_id` columns; list the columns you need.

## Interview questions

**Q1. Why do we need joins?**
Normalised databases split data into separate tables to avoid redundancy. Joins recombine them at query time using keys.

**Q2. Difference between INNER JOIN and LEFT JOIN?**
INNER returns only rows matched in both tables. LEFT returns all rows of the left table, with NULLs where the right table has no match.

**Q3. Does MySQL support FULL OUTER JOIN? How do you get one?**
No. Combine `LEFT JOIN` and `RIGHT JOIN` with `UNION` (or `LEFT JOIN UNION ALL` right-exclusive rows).

**Q4. How do you find rows in A that have no match in B?**
`A LEFT JOIN B ON ... WHERE B.key IS NULL` (an anti-join). `NOT EXISTS` also works.

**Q5. A has 6 rows and B has 4. How many rows does a CROSS JOIN return?**
6 × 4 = 24.

**Q6. Are RIGHT JOIN and LEFT JOIN interchangeable?**
Yes, `A RIGHT JOIN B` equals `B LEFT JOIN A`; only column order in `SELECT *` differs.

## Quick recap

- Joins rebuild normalised data by matching a key column, usually PK = FK.
- INNER = overlap; LEFT/RIGHT = one full side plus matches; NULLs fill the gaps.
- Exclusive variants = outer join + `WHERE other_side.key IS NULL` (anti-join).
- MySQL has no `FULL OUTER JOIN`: use `LEFT JOIN UNION RIGHT JOIN`.
- Full outer exclusive = left anti-join `UNION ALL` right anti-join.
- Missing `ON` = cartesian product; always check row counts.
