# Indexes in MySQL

An index is a sorted data structure that helps MySQL find rows fast without scanning the whole table. Learn B-Trees, index types, clustered indexes and EXPLAIN.

## What is an index and why do we need it?

Imagine a 1000-page book on databases. To find "deadlock", you can read every page (slow), or open the **index at the back**, find "deadlock ... page 742" and jump straight there. A database index works the same way.

- Without an index, MySQL does a **full table scan**: it reads every row to find matches.
- With an index, MySQL looks up the value in a sorted structure and jumps to the matching rows.
- Indexes speed up `WHERE`, `JOIN ... ON`, `ORDER BY`, `GROUP BY`, `MIN()/MAX()`.
- The price: extra disk space and slower `INSERT`, `UPDATE`, `DELETE` (every index must be updated too).

## B-Tree basics

MySQL's InnoDB engine stores indexes as a **B+Tree** (usually just called B-Tree). It is a balanced tree, so every lookup takes the same small number of steps.

```
                   [ 50000 | 70000 ]                 <- root
                  /        |        \
     [40000 | 45000]  [60000 | 65000]  [75000 | 90000]   <- leaf pages (sorted)
         <-> linked list between leaves <->
```

- Values are kept **sorted**, so equality (`=`), ranges (`BETWEEN`, `>`), prefix `LIKE 'abc%'` and sorting are all fast.
- Only leaves hold the actual entries; leaves are linked, which makes range scans easy.
- Even with millions of rows the tree is only 3 to 4 levels deep, so a lookup reads just a few pages.

## CREATE INDEX, SHOW INDEX, DROP INDEX

```sql
-- three ways to create an index
CREATE INDEX idx_name ON employees (name);
ALTER TABLE employees ADD INDEX idx_hire_date (hire_date);
CREATE TABLE students (
    student_id INT PRIMARY KEY,
    email      VARCHAR(100),
    city       VARCHAR(50),
    INDEX idx_city (city)
);

-- composite index (more on this below)
CREATE INDEX idx_dept_salary ON employees (dept_id, salary);

SHOW INDEX FROM employees;
```

| Table     | Non_unique | Key_name        | Seq_in_index | Column_name |
|-----------|------------|-----------------|--------------|-------------|
| employees | 0          | PRIMARY         | 1            | emp_id      |
| employees | 1          | idx_name        | 1            | name        |
| employees | 1          | idx_hire_date   | 1            | hire_date   |
| employees | 1          | idx_dept_salary | 1            | dept_id     |
| employees | 1          | idx_dept_salary | 2            | salary      |

(Output trimmed to the most useful columns.)

```sql
DROP INDEX idx_hire_date ON employees;
-- or
ALTER TABLE employees DROP INDEX idx_hire_date;
```

> **Note:** MySQL automatically creates an index for every `PRIMARY KEY`, `UNIQUE` constraint and `FOREIGN KEY` column. See [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md).

## Unique index

A unique index speeds up lookups **and** blocks duplicate values (NULLs are allowed, and multiple NULLs are allowed).

```sql
CREATE UNIQUE INDEX uq_students_email ON students (email);

INSERT INTO students VALUES (1, 'a@x.com', 'Pune');
INSERT INTO students VALUES (2, 'a@x.com', 'Delhi');
```

```
ERROR 1062 (23000): Duplicate entry 'a@x.com' for key 'students.uq_students_email'
```

## Composite index and the leftmost-prefix rule

A composite (multi-column) index is sorted by the first column, then by the second inside it, like a phone directory sorted by surname, then first name.

For `INDEX idx_dept_salary (dept_id, salary)`:

| Query condition | Uses the index? | Why |
|---|---|---|
| `WHERE dept_id = 2` | yes | leftmost column |
| `WHERE dept_id = 2 AND salary > 60000` | yes, both columns | full prefix |
| `WHERE salary > 60000 AND dept_id = 2` | yes | order inside WHERE does not matter |
| `WHERE dept_id = 2 ORDER BY salary` | yes, also avoids sorting | data already ordered by salary inside dept |
| `WHERE salary > 60000` | usually no | skips the leftmost column |

> **Interview tip:** Leftmost-prefix rule: an index on (A, B, C) can serve A, (A, B) and (A, B, C), but normally not B, C or (B, C) alone. Put the most frequently filtered, equality-compared column first. (MySQL 8.0.13+ has a "skip scan" that can sometimes help, but do not rely on it.)

## Covering index

If an index contains **every column the query needs**, MySQL answers from the index alone and never touches the table rows. `EXPLAIN` shows `Using index` in the Extra column.

```sql
EXPLAIN SELECT dept_id, salary FROM employees WHERE dept_id = 2;
```

| type | key             | rows | Extra       |
|------|-----------------|------|-------------|
| ref  | idx_dept_salary | 2    | Using index |

`SELECT *` would need other columns, so MySQL would go back to the table for each row. That is one more reason to avoid `SELECT *`.

## Clustered vs non-clustered (secondary) index

In **InnoDB**, the table itself is stored as a B+Tree ordered by the primary key. This is the **clustered index**: its leaf pages hold the full rows.

- If no primary key exists, InnoDB uses the first `UNIQUE NOT NULL` index; if none, it creates a hidden 6-byte row id.
- Every other index is a **secondary (non-clustered) index**. Its leaves store the indexed value **plus the primary key**, not the row.
- A lookup through a secondary index therefore does two steps: find the PK in the secondary index, then find the row in the clustered index.

```
Secondary index idx_name            Clustered index (PRIMARY)
name    -> emp_id                   emp_id -> full row
Arjun   -> 6                        1 -> Asha, dept 1, 90000, ...
Asha    -> 1                        2 -> Ravi, dept 1, 60000, ...
Karan   -> 4                        3 -> Neha, dept 2, 75000, ...
Neha    -> 3   ---- lookup ---->    ...
```

| Point | Clustered index | Non-clustered (secondary) index |
|---|---|---|
| How many per table | only one | many |
| Leaf pages contain | the full row | index key + primary key |
| Physical order of rows | same as index order | separate structure |
| In InnoDB | the primary key | every other index |
| Lookup cost | one tree search | two tree searches (unless covering) |
| Best for | PK lookups, range scans on PK | searching on other columns |

> **Tip:** Keep the primary key short (`INT`/`BIGINT` auto-increment). Every secondary index stores a copy of it, so a long PK (like a UUID string) makes all indexes bigger.

## DBMS theory: dense vs sparse, primary vs secondary indexing

University exams often ask these textbook terms.

| | Dense index | Sparse index |
|---|---|---|
| Entries | one entry for **every** search-key value / record | entries for only **some** records (e.g. first record of each block) |
| Requires sorted data file | no | yes |
| Size | larger | smaller |
| Lookup | direct | find nearest entry, then scan the block |

| Indexing type | Built on | Usually |
|---|---|---|
| Primary index | ordering key field (file sorted on the primary key) | sparse, one entry per block |
| Clustering index | ordering **non-key** field (file sorted on it, values repeat) | one entry per distinct value |
| Secondary index | a non-ordering field (key or non-key) | dense |

When an index itself becomes large, an index is built on the index (multi-level indexing); the B+Tree is the practical form of this idea.

## When indexes hurt

| Situation | Why |
|---|---|
| Write-heavy tables | every INSERT/UPDATE/DELETE must update every index |
| Low-cardinality columns (gender, status yes/no) | the index barely narrows the search; a scan may be cheaper |
| Very small tables | a scan of a few pages is already fast |
| Too many or duplicate indexes | wasted space, slower writes, confused optimizer |
| Function on the column: `WHERE YEAR(hire_date) = 2021` | index on hire_date cannot be used |
| Leading wildcard: `LIKE '%sharma'` | sorted order does not help |
| Type mismatch: `WHERE phone = 98765` on a VARCHAR column | implicit conversion skips the index |

Rewrite the function example as a range so the index works:

```sql
SELECT name FROM employees
WHERE hire_date >= '2021-01-01' AND hire_date < '2022-01-01';
```

| name  |
|-------|
| Karan |
| Priya |

## Checking index usage with EXPLAIN

Put `EXPLAIN` before a query to see the plan without running it. Sample output on a table with about 100000 employees:

```sql
EXPLAIN SELECT * FROM employees WHERE name = 'Neha';
```

Without `idx_name`:

| type | possible_keys | key  | rows   | Extra       |
|------|---------------|------|--------|-------------|
| ALL  | NULL          | NULL | 100000 | Using where |

With `idx_name`:

| type | possible_keys | key      | rows | Extra |
|------|---------------|----------|------|-------|
| ref  | idx_name      | idx_name | 1    | NULL  |

| `type` value | Meaning (best to worst) |
|---|---|
| `const` / `eq_ref` | at most one matching row via PK or unique index |
| `ref` | non-unique index lookup |
| `range` | index range scan (`BETWEEN`, `>`, `IN`) |
| `index` | full scan of the index |
| `ALL` | full table scan, often a sign of a missing index |

`EXPLAIN ANALYZE` (MySQL 8.0.18+) actually runs the query and shows real timings. More in [Query optimization](../11_Performance_and_Security/01-query-optimization.md).

## FULLTEXT index basics

`LIKE '%word%'` cannot use a normal index. For searching words inside text (blogs, product descriptions) use a FULLTEXT index with `MATCH ... AGAINST`.

`articles`

| id | title                 | body                                  |
|----|-----------------------|---------------------------------------|
| 1  | MySQL index basics    | An index makes lookups fast           |
| 2  | Learning joins        | INNER and OUTER joins explained       |
| 3  | Covering index tricks | Avoid table lookups with a good index |

```sql
CREATE FULLTEXT INDEX ft_articles ON articles (title, body);

SELECT id, title
FROM articles
WHERE MATCH(title, body) AGAINST ('index' IN NATURAL LANGUAGE MODE)
ORDER BY id;
```

| id | title                 |
|----|-----------------------|
| 1  | MySQL index basics    |
| 3  | Covering index tricks |

- `IN BOOLEAN MODE` supports operators: `AGAINST('+index -joins' IN BOOLEAN MODE)`.
- InnoDB ignores words shorter than 3 characters (`innodb_ft_min_token_size`) and common stopwords.

> **Tip:** MySQL 8 also offers descending indexes, invisible indexes (`ALTER TABLE t ALTER INDEX idx INVISIBLE;` to test dropping safely) and functional indexes like `INDEX ((YEAR(hire_date)))`.

## Common mistakes

- Indexing every column "just in case", slowing down all writes.
- Creating (B, A) when queries filter on A, breaking the leftmost-prefix rule.
- Wrapping indexed columns in functions or comparing with the wrong data type.
- Indexing low-cardinality columns alone.
- Using a long random UUID string as the InnoDB primary key, bloating every secondary index.
- Never checking `EXPLAIN` and assuming the index is used.

## Interview questions

**Q1. What is an index and how does it improve performance?**
A sorted structure (B+Tree in InnoDB) mapping column values to rows, so MySQL can find rows without a full table scan.

**Q2. Clustered vs non-clustered index?**
A clustered index stores the table rows in index order (InnoDB primary key, one per table). A non-clustered index is separate and stores key + PK pointer; a table can have many.

**Q3. Explain the leftmost-prefix rule.**
A composite index on (A, B, C) is usable for conditions on A, A+B or A+B+C, but not normally for B or C alone.

**Q4. What is a covering index?**
An index containing all columns a query needs, so the query is answered from the index alone (`Using index`).

**Q5. Dense vs sparse index?**
Dense has an entry for every record; sparse has entries for only some records (per block) and needs a sorted file.

**Q6. When should you not create an index?**
On small tables, low-cardinality columns, write-heavy tables, or columns rarely used in WHERE/JOIN/ORDER BY.

## Quick recap

- Indexes are like a book's index: fast lookups instead of full scans.
- InnoDB uses B+Trees; values are sorted, so equality, ranges and sorting are fast.
- `CREATE INDEX`, `CREATE UNIQUE INDEX`, `SHOW INDEX`, `DROP INDEX`.
- Composite indexes follow the leftmost-prefix rule; covering indexes avoid table lookups.
- InnoDB PK = clustered index; secondary indexes store the PK.
- Indexes cost space and slow writes; avoid on low-cardinality or tiny tables.
- Verify with `EXPLAIN`; use FULLTEXT for word search in text.
