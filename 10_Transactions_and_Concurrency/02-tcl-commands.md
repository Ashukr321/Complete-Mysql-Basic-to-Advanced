# TCL Commands: COMMIT, ROLLBACK, SAVEPOINT

TCL (Transaction Control Language) commands start, save, undo and finish transactions: START TRANSACTION, COMMIT, ROLLBACK and SAVEPOINT.

## What is TCL?

Think of writing an exam answer in pencil. While writing you can erase (ROLLBACK). You can put a small mark after each question so you can erase only back to that mark (SAVEPOINT). When you submit the sheet, it is final (COMMIT).

SQL commands are grouped into families (see [SQL command types](../02_SQL_Basics/02-sql-command-types.md)):

![Types of SQL commands](../types-of-tcl-commands.webp)

Look at the **TCL** column in the image: COMMIT, ROLLBACK and SAVEPOINT. These control the [ACID](01-acid-properties.md) transaction around your DML (INSERT, UPDATE, DELETE).

> **Tip:** Owner's mnemonic for TCL is **"CARS"**: **C**OMMIT, **A**UTOCOMMIT, **R**OLLBACK, **S**AVEPOINT.

## Sample data

```sql
CREATE TABLE accounts (
  acc_id  INT PRIMARY KEY,
  holder  VARCHAR(50),
  balance DECIMAL(10,2)
) ENGINE = InnoDB;

INSERT INTO accounts VALUES (1, 'Aman', 5000), (2, 'Riya', 2000);
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000.00 |
| 2 | Riya | 2000.00 |

## Command summary

| Command | Purpose |
|---|---|
| `START TRANSACTION` / `BEGIN` | Begin a new transaction |
| `COMMIT` | Make all changes permanent |
| `ROLLBACK` | Undo all changes since the transaction began |
| `SAVEPOINT name` | Mark a point inside the transaction |
| `ROLLBACK TO SAVEPOINT name` | Undo only changes after that savepoint |
| `RELEASE SAVEPOINT name` | Delete the savepoint (changes stay) |
| `SET autocommit = 0/1` | Turn automatic commit off/on for the session |

## START TRANSACTION and BEGIN

Both start a transaction. `START TRANSACTION` is standard SQL and preferred (inside stored procedures `BEGIN` means a code block, not a transaction).

```sql
START TRANSACTION;          -- or BEGIN;
START TRANSACTION READ ONLY; -- optional modifier for reporting queries
```

## COMMIT

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
UPDATE accounts SET balance = balance + 1000 WHERE acc_id = 2;
COMMIT;

SELECT * FROM accounts;
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 4000.00 |
| 2 | Riya | 3000.00 |

After COMMIT other sessions can see the new balances and the change survives a crash.

## ROLLBACK

```sql
START TRANSACTION;
DELETE FROM accounts;          -- oops!
SELECT COUNT(*) FROM accounts; -- 0 inside this transaction
ROLLBACK;

SELECT COUNT(*) AS cnt FROM accounts;
```

| cnt |
|---|
| 2 |

The accidental DELETE is undone.

## SAVEPOINT, ROLLBACK TO, RELEASE

Savepoints let you undo **part** of a transaction.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 1;  -- step A
SAVEPOINT after_bonus;

UPDATE accounts SET balance = balance - 9999 WHERE acc_id = 2; -- step B (mistake)
ROLLBACK TO SAVEPOINT after_bonus;                             -- undo only B

RELEASE SAVEPOINT after_bonus;  -- optional: forget the marker
COMMIT;

SELECT * FROM accounts;
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 4500.00 |
| 2 | Riya | 3000.00 |

Step A stayed, step B was undone.

> **Note:** `ROLLBACK TO SAVEPOINT` does **not** end the transaction; you still need COMMIT or ROLLBACK. Savepoints created after the target are deleted.

## AUTOCOMMIT

By default MySQL runs with `autocommit = 1`: every single statement is its own transaction and is committed immediately.

```sql
SELECT @@autocommit;
```

| @@autocommit |
|---|
| 1 |

Turn it off so statements wait for an explicit COMMIT:

```sql
SET autocommit = 0;
UPDATE accounts SET balance = 0 WHERE acc_id = 1;
ROLLBACK;                      -- works, because nothing was auto-committed
SET autocommit = 1;
```

| Mode | Behaviour |
|---|---|
| `autocommit = 1` (default) | Each statement commits on its own unless you use START TRANSACTION |
| `autocommit = 0` | A transaction is always open; you must COMMIT or ROLLBACK |

> **Tip:** `START TRANSACTION` temporarily disables autocommit until the next COMMIT/ROLLBACK, so you rarely need to change the variable.

## Implicit commits

Some statements **automatically COMMIT** the current transaction before (and after) they run. You cannot roll them back.

| Category | Examples |
|---|---|
| DDL | `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `RENAME TABLE` |
| Account management | `CREATE USER`, `GRANT`, `REVOKE` |
| Locking / control | `LOCK TABLES`, `UNLOCK TABLES` (if tables were locked), a new `START TRANSACTION` / `BEGIN` |

```sql
START TRANSACTION;
UPDATE accounts SET balance = 1 WHERE acc_id = 1;
CREATE TABLE audit_tmp (id INT);   -- implicit COMMIT happens here!
ROLLBACK;                          -- too late, the UPDATE is already saved

SELECT balance FROM accounts WHERE acc_id = 1;
```

| balance |
|---|
| 1.00 |

> **Interview tip:** "Can you rollback a TRUNCATE or DROP in MySQL?" No, DDL causes an implicit commit. See [table operations](../02_SQL_Basics/05-table-operations.md).

## Complete bank transfer example

A stored procedure that transfers money safely and rolls back on any error or insufficient balance:

```sql
DELIMITER //
CREATE PROCEDURE transfer(IN from_acc INT, IN to_acc INT, IN amt DECIMAL(10,2))
BEGIN
  DECLARE bal DECIMAL(10,2);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;
  SELECT balance INTO bal FROM accounts WHERE acc_id = from_acc FOR UPDATE;

  IF bal < amt THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient balance';
  END IF;

  UPDATE accounts SET balance = balance - amt WHERE acc_id = from_acc;
  UPDATE accounts SET balance = balance + amt WHERE acc_id = to_acc;
  COMMIT;
END //
DELIMITER ;

-- Fresh data: Aman 5000, Riya 2000
CALL transfer(1, 2, 1500);
SELECT * FROM accounts;
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 3500.00 |
| 2 | Riya | 3500.00 |

```sql
CALL transfer(1, 2, 99999);
```

```
ERROR 1644 (45000): Insufficient balance
```

Balances stay unchanged. `FOR UPDATE` locks Aman's row so no parallel transfer can read the same balance (see [Isolation levels](04-isolation-levels.md)). More on procedures: [Stored procedures](../08_Database_Objects/03-stored-procedures-and-functions.md).

## Common mistakes

- Forgetting COMMIT in a session with `autocommit = 0`; locks stay held and other users wait.
- Expecting `ROLLBACK` to undo `DROP`, `TRUNCATE` or `ALTER`.
- Using TCL on MyISAM tables (no effect).
- Thinking `ROLLBACK TO SAVEPOINT` ends the transaction.
- Keeping a transaction open while waiting for user input; it blocks others.

## Interview questions

**Q1. What are TCL commands?**
COMMIT, ROLLBACK, SAVEPOINT (plus ROLLBACK TO / RELEASE SAVEPOINT and SET autocommit); they control transactions.

**Q2. Difference between COMMIT and ROLLBACK?**
COMMIT saves all changes permanently; ROLLBACK discards all changes since the transaction began.

**Q3. What is a SAVEPOINT?**
A named marker inside a transaction to which you can partially roll back.

**Q4. What is autocommit?**
A mode (default ON) where each statement is committed immediately as its own transaction.

**Q5. What is an implicit commit?**
An automatic commit triggered by statements like DDL, so earlier uncommitted changes become permanent.

## Quick recap

- TCL = COMMIT, ROLLBACK, SAVEPOINT; mnemonic "CARS" adds AUTOCOMMIT.
- START TRANSACTION (or BEGIN) opens a transaction.
- ROLLBACK TO SAVEPOINT undoes only part; RELEASE removes the marker.
- autocommit = 1 by default; START TRANSACTION overrides it till COMMIT/ROLLBACK.
- DDL (CREATE, ALTER, DROP, TRUNCATE) causes an implicit commit.
- Wrap multi-step money logic in a transaction with error handling.
