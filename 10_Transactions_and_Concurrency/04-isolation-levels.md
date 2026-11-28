# Isolation Levels and Locking

Isolation levels decide how much one transaction can see of another's work. Learn dirty, non-repeatable and phantom reads, MVCC and locks.

## Why isolation matters

Picture a single BookMyShow seat and two users clicking "Book" at the same moment. If both transactions read "seat free" and both write "booked", one user gets a ticket for a seat that is not really theirs. Running transactions strictly one by one would be safe but painfully slow. **Isolation levels** let you choose the balance between safety and speed. This is the "I" of [ACID](01-acid-properties.md).

Sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

## Concurrency problems

### 1. Dirty read

Reading data another transaction has changed but **not committed**.

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `UPDATE accounts SET balance = 0 WHERE acc_id = 1;` | |
| t3 | | `SELECT balance FROM accounts WHERE acc_id = 1;` → **0** (dirty) |
| t4 | `ROLLBACK;` | |
| t5 | | B acted on a value 0 that never really existed |

### 2. Non-repeatable read

The same row read twice in one transaction returns **different values** because another transaction committed an update in between.

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `SELECT balance ... WHERE acc_id = 1;` → 5000 | |
| t3 | | `UPDATE accounts SET balance = 4000 WHERE acc_id = 1; COMMIT;` |
| t4 | `SELECT balance ... WHERE acc_id = 1;` → **4000** | |

### 3. Phantom read

The same **range query** returns **new rows** (phantoms) because another transaction inserted matching rows.

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `SELECT COUNT(*) FROM accounts WHERE balance > 1000;` → 2 | |
| t3 | | `INSERT INTO accounts VALUES (3,'Kabir',8000); COMMIT;` |
| t4 | `SELECT COUNT(*) FROM accounts WHERE balance > 1000;` → **3** | |

### 4. Lost update

Two transactions read the same value, both modify it, and the second write overwrites the first.

| Time | Session A | Session B |
|---|---|---|
| t1 | read balance → 5000 | |
| t2 | | read balance → 5000 |
| t3 | write 5000 - 1000 = **4000** | |
| t4 | | write 5000 - 3000 = **2000** |
| t5 | Final 2000; A's withdrawal of 1000 is lost | |

> **Note:** Lost update happens when the app does read → compute → write. Fix it with an atomic `UPDATE ... SET balance = balance - 1000` or with `SELECT ... FOR UPDATE`.

## The four isolation levels

| Isolation level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| READ UNCOMMITTED | Possible | Possible | Possible |
| READ COMMITTED | Prevented | Possible | Possible |
| REPEATABLE READ (MySQL default) | Prevented | Prevented | Possible in SQL standard; mostly prevented in InnoDB |
| SERIALIZABLE | Prevented | Prevented | Prevented |

Higher level = safer but more locking and less concurrency.

> **Interview tip:** InnoDB's REPEATABLE READ avoids phantoms for plain SELECTs (snapshot) and for locking reads (next-key/gap locks). That is stronger than the SQL standard requires.

## Checking and setting the level

```sql
SELECT @@transaction_isolation;
```

| @@transaction_isolation |
|---|
| REPEATABLE-READ |

```sql
-- Only the next transaction
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- All later transactions in this session
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- Server-wide default for new connections (needs privilege)
SET GLOBAL TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

| Scope | Affects |
|---|---|
| (none) | Only the next transaction in the current session |
| SESSION | All following transactions in the current session |
| GLOBAL | New sessions created after the change |

## MVCC basics

InnoDB uses **Multi-Version Concurrency Control**: when a row is updated, the old version is kept in the undo log. Each transaction reads from a **read view** (snapshot).

| Level | When the snapshot is taken |
|---|---|
| READ COMMITTED | Fresh snapshot for **every statement** |
| REPEATABLE READ | One snapshot at the **first read** of the transaction, reused till the end |

Result: normal SELECTs never block writers and writers never block normal SELECTs. These are called **consistent non-locking reads**.

Repeatable read in action:

```sql
-- Session A (REPEATABLE READ)
START TRANSACTION;
SELECT balance FROM accounts WHERE acc_id = 1;   -- 5000

-- Session B
UPDATE accounts SET balance = 4000 WHERE acc_id = 1;  -- autocommit

-- Session A again
SELECT balance FROM accounts WHERE acc_id = 1;
COMMIT;
```

| balance |
|---|
| 5000.00 |

Session A still sees 5000 (its snapshot). After COMMIT a new read shows 4000.

## Locking reads

When you plan to **update** what you read, a snapshot is not enough; you need the **latest** row and a lock on it.

| Statement | Lock taken | Others can |
|---|---|---|
| `SELECT ... FOR SHARE` (old: `LOCK IN SHARE MODE`) | Shared (S) lock | Read, also take S lock; cannot update |
| `SELECT ... FOR UPDATE` | Exclusive (X) lock | Only do non-locking snapshot reads; must wait to lock or update |

```sql
START TRANSACTION;
SELECT balance FROM accounts WHERE acc_id = 1 FOR UPDATE;  -- row locked
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
COMMIT;                                                    -- lock released
```

A second session running the same `FOR UPDATE` waits until the first commits, so the lost update is impossible.

MySQL 8 options for hot rows:

```sql
SELECT * FROM seats WHERE show_id = 7 AND status = 'free'
LIMIT 1 FOR UPDATE SKIP LOCKED;   -- skip rows others are booking

SELECT * FROM accounts WHERE acc_id = 1 FOR UPDATE NOWAIT;  -- error instead of waiting
```

## Shared vs exclusive locks

| Point | Shared (S) lock | Exclusive (X) lock |
|---|---|---|
| Also called | Read lock | Write lock |
| Taken by | `FOR SHARE` | `FOR UPDATE`, UPDATE, DELETE, INSERT |
| Many at once? | Yes, many S locks together | Only one, no S locks alongside |

Compatibility matrix:

| Held \ Requested | S | X |
|---|---|---|
| S | Granted | Wait |
| X | Wait | Wait |

## Row locks vs table locks

| Point | Row-level lock (InnoDB) | Table-level lock |
|---|---|---|
| Granularity | Individual index records | Whole table |
| Concurrency | High | Low |
| Overhead | More lock memory | Very little |
| How | Automatic with DML and locking reads | `LOCK TABLES`, MyISAM, some DDL |

InnoDB locks **index records**. If no usable index exists on the WHERE column, it scans and locks many rows, almost like a table lock. See [Indexes](../08_Database_Objects/02-indexes.md).

Explicit table locks:

```sql
LOCK TABLES accounts WRITE;    -- or READ
UPDATE accounts SET balance = balance * 1.01;
UNLOCK TABLES;
```

| Mode | This session | Other sessions |
|---|---|---|
| READ | Can read, cannot write | Can read, cannot write |
| WRITE | Can read and write | Cannot read or write |

> **Note:** `LOCK TABLES` causes an implicit commit and is rarely needed with InnoDB; prefer transactions with row locks.

## Common mistakes

- Using READ UNCOMMITTED "for speed" and reporting wrong numbers.
- Doing read → compute → write without `FOR UPDATE`, causing lost updates.
- Assuming a plain SELECT inside a transaction locks the row; it does not.
- Missing indexes on WHERE columns, so row locks become huge range locks.
- Changing GLOBAL isolation and expecting the current session to change.
- Holding locks during slow API calls or user input.

## Interview questions

**Q1. What is MySQL's default isolation level?**
REPEATABLE READ (InnoDB).

**Q2. Difference between non-repeatable read and phantom read?**
Non-repeatable read: same row, different value. Phantom: same range query, new or missing rows.

**Q3. What is MVCC?**
Keeping old row versions so each transaction reads a consistent snapshot without blocking writers.

**Q4. FOR UPDATE vs FOR SHARE?**
FOR UPDATE takes an exclusive lock (others can't lock or modify); FOR SHARE takes a shared lock (others can read-lock but not modify).

**Q5. Which isolation level prevents all anomalies?**
SERIALIZABLE; InnoDB turns plain SELECTs into FOR SHARE reads under it.

**Q6. How do you prevent a lost update?**
Atomic `UPDATE ... SET x = x - n`, `SELECT ... FOR UPDATE`, or optimistic locking with a version column.

## Quick recap

- Problems: dirty read, non-repeatable read, phantom read, lost update.
- Levels: READ UNCOMMITTED < READ COMMITTED < REPEATABLE READ < SERIALIZABLE.
- MySQL default: REPEATABLE READ, backed by MVCC snapshots.
- `SET [SESSION|GLOBAL] TRANSACTION ISOLATION LEVEL ...` changes it.
- Locking reads: FOR SHARE (S lock), FOR UPDATE (X lock); SKIP LOCKED / NOWAIT in MySQL 8.
- InnoDB uses row locks on index records; LOCK TABLES locks whole tables.
