# SQL Memory Tricks and Mnemonics

Short mnemonics to remember SQL command groups, data types, query order, ACID and normal forms, plus a walk through the SQL mind map.

## Why mnemonics work

Before an exam, a student remembers the rainbow colours with "VIBGYOR" instead of seven separate words. Interviews work the same way: under pressure you forget lists, but a funny word like "TCCARD" brings the whole list back in one go.

This page collects the owner's own tricks, a few classic ones, and a guided tour of the SQL mind map so that every command has a "home" in your memory.

## The SQL mind map

![SQL mind map](../sql%20mind%20map.png)

Read the map from the centre (SQL) outwards. Each branch is one family of commands.

| Branch on the map | What it holds | Notes |
|---|---|---|
| DQL (left side) | ORDER BY, SELECT, GROUP BY, WHERE, ALIAS, JOIN, FUNCTIONS, WINDOW FUNCTIONS | Everything you use to *read* data |
| DML (top) | UPDATE, SELECT, DELETE, INSERT | Commands that change rows (SELECT is often put here too) |
| Second "DML" box | GRANT, REVOKE | This label is a typo on the map: GRANT and REVOKE are **DCL** |
| DDL (bottom) | CREATE TABLE, plus add / remove / modify columns | add / remove / modify is really `ALTER TABLE` |

### DQL branch, one leaf at a time

| Leaf | Remember it as | Tiny example |
|---|---|---|
| SELECT | which columns (`*` = all) | `SELECT name, salary FROM employees;` |
| WHERE | filter rows: `<, >, <>, <=, >=, =`, `AND/OR/NOT`, `BETWEEN`, `LIKE`, `IN`, `ANY`, `ALL`, `EXISTS` | `WHERE salary BETWEEN 40000 AND 60000` |
| GROUP BY | make buckets, filter buckets with HAVING | `GROUP BY dept_id HAVING COUNT(*) > 2` |
| ORDER BY | sort, ASC (default) or DESC | `ORDER BY salary DESC` |
| ALIAS | rename with AS | `SELECT salary * 12 AS yearly` |
| JOIN | combine tables (INNER, LEFT, RIGHT...) | `JOIN departments d ON e.dept_id = d.dept_id` |
| FUNCTIONS | AVG, MIN, SUM, MAX, COUNT | `SELECT AVG(salary) FROM employees;` |
| WINDOW FUNCTIONS | OVER, ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD, NTILE | `RANK() OVER (ORDER BY salary DESC)` |

> **Note:** The JOIN leaf on the image shows "LEFT JOIN" three times; read it as INNER, LEFT, RIGHT (and FULL, which MySQL emulates with UNION). See [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md).

### DDL branch

The map shows CREATE TABLE, then "add / remove / modify". In real SQL these are:

```sql
CREATE TABLE students (id INT PRIMARY KEY, name VARCHAR(50));
ALTER TABLE students ADD COLUMN city VARCHAR(30);      -- add
ALTER TABLE students MODIFY COLUMN name VARCHAR(100);  -- modify
ALTER TABLE students DROP COLUMN city;                 -- remove
```

## D3T: the four SQL command families

**D3T = D + D + D + T = DDL, DML, DCL, TCL.** Three D's and one T.

| Letter | Family | Purpose | Commands |
|---|---|---|---|
| D | DDL | define structure | CREATE, ALTER, DROP, TRUNCATE, RENAME, COMMENT |
| D | DML | change data | INSERT, UPDATE, DELETE (SELECT often listed here) |
| D | DCL | control access | GRANT, REVOKE |
| T | TCL | control transactions | COMMIT, ROLLBACK, SAVEPOINT |

Many books add a fifth family **DQL** (SELECT). Full details: [SQL command types](../02_SQL_Basics/02-sql-command-types.md).

## TCCARD: DDL commands

| Letter | Command | One-liner |
|---|---|---|
| T | TRUNCATE | remove all rows, keep the table |
| C | COMMENT | attach a comment to a table/column |
| C | CREATE | make a new object |
| A | ALTER | change an existing object |
| R | RENAME | rename a table |
| D | DROP | delete the object completely |

```sql
CREATE TABLE demo (id INT);
ALTER TABLE demo ADD name VARCHAR(20) COMMENT 'person name';
RENAME TABLE demo TO demo2;
TRUNCATE TABLE demo2;
DROP TABLE demo2;
```

## UMEDI CALL SE: DML commands

Say it like a sentence: "U-medi, call se" ("you, call from the media").

| Letters | Command |
|---|---|
| U | UPDATE |
| M | MERGE |
| E | EXPLAIN PLAN |
| D | DELETE |
| I | INSERT |
| CALL | CALL |
| SE | SELECT |

> **Note:** MERGE, COMMENT (as a separate statement) and EXPLAIN PLAN are Oracle-style. MySQL has no MERGE (use `INSERT ... ON DUPLICATE KEY UPDATE`), uses plain `EXPLAIN` instead of `EXPLAIN PLAN`, and adds comments via the `COMMENT` clause inside CREATE/ALTER. CALL works in MySQL to run a stored procedure.

```sql
-- MySQL's replacement for MERGE (upsert)
INSERT INTO products (product_id, name, price)
VALUES (1, 'Pen', 15)
ON DUPLICATE KEY UPDATE price = VALUES(price);
```

## CARS: TCL commands

| Letter | Command | Meaning |
|---|---|---|
| C | COMMIT | save changes permanently |
| A | AUTOCOMMIT | each statement commits by itself |
| R | ROLLBACK | undo uncommitted changes |
| S | SAVEPOINT | a checkpoint you can roll back to |

> **Note:** In MySQL AUTOCOMMIT is a session setting, not a statement: `SET autocommit = 0;` turns it off. See [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md).

```sql
SET autocommit = 0;
START TRANSACTION;
UPDATE employees SET salary = salary + 1000 WHERE emp_id = 1;
SAVEPOINT after_raise;
DELETE FROM employees WHERE emp_id = 7;
ROLLBACK TO after_raise;   -- the delete is undone, the raise stays
COMMIT;
```

## nb2cd: data type families

**nb2cd = n, b, b, c, d.**

| Letter | Family | MySQL examples |
|---|---|---|
| n | Numeric | INT, BIGINT, DECIMAL(10,2), FLOAT |
| b | Boolean | BOOLEAN (stored as TINYINT(1)) |
| b | Binary | BINARY, VARBINARY, BLOB |
| c | Character | CHAR, VARCHAR, TEXT |
| d | Date | DATE, TIME, DATETIME, TIMESTAMP, YEAR |

Details: [Data types](../02_SQL_Basics/03-data-types.md).

## Query execution order: "Fat Wolves Gobble Hot Soup On Lazy days"

You *write* `SELECT ... FROM ... WHERE ...` but MySQL *runs* it in this order:

| Step | Clause | Mnemonic word |
|---|---|---|
| 1 | FROM / JOIN | Fat |
| 2 | WHERE | Wolves |
| 3 | GROUP BY | Gobble |
| 4 | HAVING | Hot |
| 5 | SELECT (and window functions) | Soup |
| 6 | ORDER BY | On |
| 7 | LIMIT | Lazy days |

> **Interview tip:** This is why you cannot use a SELECT alias inside WHERE (WHERE runs before SELECT), but MySQL lets you use it in ORDER BY.

## ACID: "A Clean Inbox Daily"

| Letter | Property | Bank-transfer example |
|---|---|---|
| A | Atomicity | debit and credit both happen or neither |
| C | Consistency | total money stays valid, rules hold |
| I | Isolation | two transfers do not see each other's half work |
| D | Durability | after COMMIT, a power cut cannot undo it |

More: [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md).

## Normal forms: "the key, the whole key, and nothing but the key"

| Phrase | Normal form | Rule |
|---|---|---|
| (atomic values) | 1NF | no repeating groups, one value per cell |
| the key | 1NF | every row identified by a key |
| the whole key | 2NF | no partial dependency on part of a composite key |
| nothing but the key | 3NF | no transitive dependency (non-key -> non-key) |
| "so help me Codd" | BCNF | every determinant is a candidate key |

More: [Normal forms](../09_Normalization/02-normal-forms.md).

## Bonus quick tricks

| Trick | Meaning |
|---|---|
| "DELETE is a pencil eraser, TRUNCATE is tearing pages, DROP is burning the notebook" | DELETE vs TRUNCATE vs DROP |
| "WHERE filters rows, HAVING filters groups" | WHERE vs HAVING |
| "UNION removes twins, UNION ALL keeps them" | UNION vs UNION ALL |
| "RANK skips, DENSE_RANK doesn't" | 1,1,3 vs 1,1,2 |
| "LEFT keeps everything on the left" | LEFT JOIN returns all left rows |

## Common mistakes

- Treating mnemonics as MySQL syntax: MERGE and EXPLAIN PLAN do not exist in MySQL.
- Typing `AUTOCOMMIT;` as a command; it is `SET autocommit = 0/1`.
- Putting GRANT/REVOKE under DML because the mind map label says so; they are DCL.
- Thinking SELECT runs first because it is written first.
- Saying TRUNCATE is DML; it is DDL (implicit commit, cannot be rolled back in MySQL).

## Interview questions

**Q1. Name the SQL command categories.**
DDL, DML, DCL, TCL (D3T), and often DQL for SELECT.

**Q2. Is TRUNCATE DDL or DML?**
DDL. It resets the table, causes an implicit commit and resets AUTO_INCREMENT.

**Q3. What is the logical order of execution of a SELECT?**
FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.

**Q4. Does MySQL support MERGE?**
No. Use `INSERT ... ON DUPLICATE KEY UPDATE` or `REPLACE`.

**Q5. How do you remember 2NF vs 3NF?**
2NF: depend on the whole key. 3NF: depend on nothing but the key.

## Quick recap

- D3T = DDL, DML, DCL, TCL.
- TCCARD = TRUNCATE, COMMENT, CREATE, ALTER, RENAME, DROP.
- UMEDI CALL SE = UPDATE, MERGE, EXPLAIN PLAN, DELETE, INSERT, CALL, SELECT (MERGE/EXPLAIN PLAN are Oracle-style).
- CARS = COMMIT, AUTOCOMMIT, ROLLBACK, SAVEPOINT (autocommit is a setting in MySQL).
- nb2cd = Numeric, Boolean, Binary, Character, Date.
- Execution order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.
- Normal forms: the key, the whole key, nothing but the key.
