# SQL Command Types

SQL commands fall into five families: DDL, DML, DQL, DCL and TCL. Knowing which family a command belongs to tells you what it changes and if it can be undone.

![Types of SQL commands](../types-of-tcl-commands.webp)

## What and why

Think of running a library:

| Library job | SQL family |
|---|---|
| Building shelves, labelling sections, removing a shelf | DDL (structure) |
| Adding, editing, removing books on the shelves | DML (data) |
| A reader searching the catalogue | DQL (reading) |
| Giving or taking away a member's library card | DCL (permissions) |
| "Finish this batch of entries" or "undo the last batch" | TCL (transactions) |

Interviewers ask "Is TRUNCATE DDL or DML?" or "Can you roll back a DROP?" The family answers both.

## Overview

| Family | Full form | Works on | Main commands | Auto-commit? |
|---|---|---|---|---|
| DDL | Data Definition Language | Structure (schema) | CREATE, ALTER, DROP, TRUNCATE, RENAME, COMMENT | Yes, implicit commit |
| DML | Data Manipulation Language | Rows (data) | INSERT, UPDATE, DELETE, (MERGE, CALL) | No, can roll back |
| DQL | Data Query Language | Reading rows | SELECT | Not applicable |
| DCL | Data Control Language | Permissions | GRANT, REVOKE | Yes, implicit commit |
| TCL | Transaction Control Language | Transactions | COMMIT, ROLLBACK, SAVEPOINT, SET autocommit | Controls commits |

## Owner's memory tricks

| Family | Mnemonic | Expands to |
|---|---|---|
| DDL | **TCCARD** | TRUNCATE, COMMENT, CREATE, ALTER, RENAME, DROP |
| DML | **UMEDI CALL SE** | UPDATE, MERGE, EXPLAIN PLAN, DELETE, INSERT, CALL, SELECT |
| TCL | **CARS** | COMMIT, AUTOCOMMIT, ROLLBACK, SAVEPOINT |

> **Note:** The DML mnemonic comes from the Oracle-style classification, where SELECT and EXPLAIN PLAN are listed under DML. Most MySQL material puts SELECT alone in DQL. MySQL has no `MERGE` (use `INSERT ... ON DUPLICATE KEY UPDATE`) and uses `EXPLAIN` instead of `EXPLAIN PLAN`. Remember the mnemonic, but say "SELECT is DQL" in interviews unless asked about Oracle.

More tricks in [Memory tricks](../13_Interview_Revision/03-memory-tricks.md).

## DDL: Data Definition Language

DDL defines or changes the **structure**: databases, tables, columns, indexes, views.

```sql
-- CREATE: make a new object
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50) NOT NULL
);

-- ALTER: change an existing object
ALTER TABLE departments ADD COLUMN location VARCHAR(50);

-- RENAME: give a new name
RENAME TABLE departments TO dept;

-- COMMENT: attach a description
ALTER TABLE dept COMMENT = 'Company departments';

-- TRUNCATE: remove all rows, keep the structure
TRUNCATE TABLE dept;

-- DROP: remove the object completely
DROP TABLE dept;
```

| Command | Effect |
|---|---|
| CREATE | New database / table / view / index |
| ALTER | Add, change or drop columns and constraints |
| RENAME | Rename a table |
| COMMENT | Store a note on a table or column |
| TRUNCATE | Empty the table fast, reset AUTO_INCREMENT |
| DROP | Delete the object and its data |

> **Interview tip:** DDL statements cause an **implicit commit** in MySQL. Any open transaction is committed first, and the DDL itself cannot be rolled back.

## DML: Data Manipulation Language

DML changes the **rows** inside tables.

```sql
-- INSERT: add rows
INSERT INTO departments VALUES (1, 'HR'), (2, 'IT');

-- UPDATE: change rows
UPDATE departments SET dept_name = 'Tech' WHERE dept_id = 2;

-- DELETE: remove rows
DELETE FROM departments WHERE dept_id = 1;

-- CALL: run a stored procedure
CALL get_department(2);
```

After these, `SELECT * FROM departments;` gives:

| dept_id | dept_name |
|---|---|
| 2 | Tech |

MySQL's version of MERGE (upsert):

```sql
INSERT INTO departments (dept_id, dept_name) VALUES (2, 'IT')
ON DUPLICATE KEY UPDATE dept_name = VALUES(dept_name);
```

Details in [INSERT, UPDATE, DELETE](06-insert-update-delete.md). Stored procedures are in [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md).

## DQL: Data Query Language

DQL only **reads**. It has one command: SELECT.

```sql
SELECT dept_id, dept_name
FROM departments
WHERE dept_id > 0
ORDER BY dept_name;
```

| dept_id | dept_name |
|---|---|
| 2 | Tech |

`EXPLAIN` shows how MySQL would run a query without changing data:

```sql
EXPLAIN SELECT * FROM departments WHERE dept_id = 2;
```

| id | select_type | table | type | key | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | departments | const | PRIMARY | 1 |

SELECT is covered fully in [SELECT and DISTINCT](../03_Querying_Data/01-select-and-distinct.md).

## DCL: Data Control Language

DCL gives or removes **permissions**.

```sql
CREATE USER 'intern'@'localhost' IDENTIFIED BY 'Str0ng#Pass';

-- GRANT: give permission
GRANT SELECT, INSERT ON company.employees TO 'intern'@'localhost';

-- REVOKE: take permission back
REVOKE INSERT ON company.employees FROM 'intern'@'localhost';

SHOW GRANTS FOR 'intern'@'localhost';
```

| Grants for intern@localhost |
|---|
| GRANT USAGE ON \*.\* TO `intern`@`localhost` |
| GRANT SELECT ON `company`.`employees` TO `intern`@`localhost` |

More in [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md).

## TCL: Transaction Control Language

TCL groups DML statements into a transaction: all succeed or none do. Classic example: a bank transfer.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE acc_id = 1;
SAVEPOINT after_debit;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 2;
-- something looks wrong? go back only to the savepoint
ROLLBACK TO after_debit;
-- or undo everything
ROLLBACK;
-- or make it permanent
COMMIT;
```

| Command | Meaning |
|---|---|
| START TRANSACTION / BEGIN | Open a transaction |
| COMMIT | Save all changes permanently |
| ROLLBACK | Undo all changes since the start |
| SAVEPOINT name | Mark a point inside the transaction |
| ROLLBACK TO name | Undo back to that savepoint only |
| SET autocommit = 0/1 | Turn auto-commit off/on (default is 1 = on) |

```sql
SELECT @@autocommit;
```

| @@autocommit |
|---|
| 1 |

> **Note:** With autocommit = 1, every single DML statement is committed immediately unless you start a transaction explicitly.

Deep dive in [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md) and [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md).

## Which can be rolled back?

| Statement | Family | Rollback possible? |
|---|---|---|
| INSERT / UPDATE / DELETE | DML | Yes, inside a transaction |
| SELECT | DQL | Nothing to roll back |
| TRUNCATE | DDL | No |
| DROP / CREATE / ALTER | DDL | No |
| GRANT / REVOKE | DCL | No |

## Common mistakes

- Calling TRUNCATE a DML command. It is DDL, because it recreates the table internally.
- Expecting `ROLLBACK` to undo a `DROP TABLE`.
- Running `ALTER TABLE` in the middle of a transaction and being surprised the earlier updates got committed.
- Assuming MySQL supports `MERGE`; it does not.
- Forgetting that autocommit is ON by default, so a wrong UPDATE is saved instantly.

## Interview questions

**Q1. What are the types of SQL commands?**
DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK, SAVEPOINT).

**Q2. Is TRUNCATE DDL or DML? Why?**
DDL. It deallocates and recreates the table storage instead of deleting row by row, auto-commits and resets AUTO_INCREMENT.

**Q3. Can DDL be rolled back in MySQL?**
No. DDL causes an implicit commit before and after it runs.

**Q4. Difference between DCL and TCL?**
DCL controls who can access data (GRANT/REVOKE). TCL controls when changes become permanent (COMMIT/ROLLBACK).

**Q5. What is a SAVEPOINT?**
A named marker inside a transaction so you can roll back part of it with `ROLLBACK TO name`.

## Quick recap

- Five families: DDL structure, DML data, DQL read, DCL permissions, TCL transactions.
- DDL = TCCARD, DML = UMEDI CALL SE, TCL = CARS.
- In MySQL, SELECT is usually called DQL; MERGE does not exist.
- DDL and DCL auto-commit; DML can be rolled back inside a transaction.
- TRUNCATE is DDL.
- autocommit is ON by default.
