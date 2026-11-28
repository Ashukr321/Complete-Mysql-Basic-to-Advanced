# ACID Properties

A transaction is a group of SQL statements that succeed or fail together. ACID (Atomicity, Consistency, Isolation, Durability) makes that safe.

## What is a transaction?

You send Rs 1000 to a friend on UPI. Behind the scenes the bank runs two steps:

1. Debit Rs 1000 from your account.
2. Credit Rs 1000 to your friend's account.

If the server crashes after step 1 but before step 2, Rs 1000 vanishes. A **transaction** wraps both steps into one logical unit: either both happen or neither does.

Sample table used throughout this chapter:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

```sql
CREATE TABLE accounts (
  acc_id  INT PRIMARY KEY,
  holder  VARCHAR(50),
  balance DECIMAL(10,2) CHECK (balance >= 0)
) ENGINE = InnoDB;

INSERT INTO accounts VALUES (1, 'Aman', 5000), (2, 'Riya', 2000);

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

> **Note:** In MySQL only transactional engines like **InnoDB** (the default) support ACID. MyISAM ignores `ROLLBACK`.

The commands themselves are covered in [TCL commands](02-tcl-commands.md).

## The four properties at a glance

| Property | One-line meaning | InnoDB mechanism |
|---|---|---|
| Atomicity | All or nothing | Undo log |
| Consistency | Valid state to valid state | Constraints, FKs, triggers + the other three |
| Isolation | Concurrent transactions don't see each other's half-work | Locks + MVCC |
| Durability | Committed data survives crashes | Redo log, fsync, doublewrite buffer |

Mnemonic: **"All Correct, In Disk"**.

## Atomicity

**Meaning:** a transaction is indivisible. If any statement fails, every change made so far is undone.

**What breaks without it:** Aman is debited, the server crashes, Riya never gets credited. Money disappears.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
-- something goes wrong here (app error, crash, constraint failure)
ROLLBACK;

SELECT balance FROM accounts WHERE acc_id = 1;
```

| balance |
|---|
| 4000.00 |

**How InnoDB ensures it:** before changing a row, InnoDB writes the **old version** into the **undo log**. On `ROLLBACK` (or during crash recovery for uncommitted transactions) it replays the undo records to restore the old values.

## Consistency

**Meaning:** a transaction moves the database from one valid state to another. All rules (PRIMARY KEY, FOREIGN KEY, CHECK, NOT NULL, business rules) hold before and after.

**What breaks without it:** a transfer could leave a negative balance, or the total money in the bank could change (Rs 7000 before, Rs 6000 after).

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 9000 WHERE acc_id = 1;
```

```
ERROR 3819 (HY000): Check constraint 'accounts_chk_1' is violated.
```

The statement is rejected, so the invariant `balance >= 0` stays true. Invariant check:

```sql
SELECT SUM(balance) AS total FROM accounts;
```

| total |
|---|
| 7000.00 |

**How it is ensured:** partly by the database ([constraints](../04_Constraints_and_Keys/01-constraints.md), FKs, triggers) and partly by the developer writing correct transaction logic. Atomicity, isolation and durability together protect it.

> **Interview tip:** Consistency is the only ACID property that is shared responsibility between DBMS and application.

## Isolation

**Meaning:** concurrent transactions behave as if they ran one after another. A transaction should not see another's uncommitted changes.

**What breaks without it:** Aman's balance is 4000. Two ATMs both read 4000, both withdraw 3000, both write 1000. Rs 6000 withdrawn, only 3000 debited (a **lost update**). Or a report reads Riya's balance mid-transfer (a **dirty read**).

**How InnoDB ensures it:**

- **Row locks** (shared and exclusive) so two writers cannot modify the same row at once.
- **MVCC** (Multi-Version Concurrency Control): readers get a consistent snapshot built from undo log versions, so reads don't block writes.
- Configurable **isolation levels**; MySQL's default is `REPEATABLE READ`.

Details: [Isolation levels](04-isolation-levels.md) and [Deadlocks](05-deadlocks.md).

## Durability

**Meaning:** once `COMMIT` returns success, the change is permanent, even if power fails one second later.

**What breaks without it:** the app shows "Transfer successful", the server reboots, and the transfer is gone.

**How InnoDB ensures it:**

| Mechanism | Role |
|---|---|
| Redo log (write-ahead log) | Changes are written to the redo log on disk **before** COMMIT returns; data pages can be flushed later |
| fsync | `innodb_flush_log_at_trx_commit = 1` (default) forces the redo log to disk on every commit |
| Doublewrite buffer | Pages are first written to a doublewrite area so a half-written (torn) page can be repaired |
| Crash recovery | On restart, InnoDB replays the redo log for committed work and uses undo to roll back uncommitted work |

```sql
SHOW VARIABLES LIKE 'innodb_flush_log_at_trx_commit';
```

| Variable_name | Value |
|---|---|
| innodb_flush_log_at_trx_commit | 1 |

> **Note:** Setting it to 0 or 2 is faster but you may lose about one second of commits on a crash. More in [Transaction states and log](03-transaction-states-and-log.md).

## What breaks without each property

| Missing | Bank example failure |
|---|---|
| Atomicity | Debit done, credit lost |
| Consistency | Negative balance or total money changes |
| Isolation | Two ATMs withdraw from the same 4000 and both succeed |
| Durability | "Success" shown, data gone after reboot |

## Common mistakes

- Running transactions on a MyISAM table and expecting rollback to work.
- Leaving autocommit on and assuming several statements are one transaction.
- Thinking consistency is fully automatic; wrong application logic still corrupts data.
- Confusing isolation with security; isolation is about concurrent visibility.
- Turning off `innodb_flush_log_at_trx_commit=1` on financial systems for speed.

## Interview questions

**Q1. What is a transaction?**
A logical unit of work of one or more SQL statements that is executed completely or not at all.

**Q2. Explain ACID with an example.**
Bank transfer: both debit and credit happen (A), totals and constraints stay valid (C), concurrent transfers don't interfere (I), committed transfer survives a crash (D).

**Q3. How does InnoDB implement atomicity and durability?**
Atomicity with the undo log; durability with the redo log flushed on commit plus the doublewrite buffer.

**Q4. Which ACID property is the developer responsible for?**
Consistency, together with the DBMS through constraints.

**Q5. What is MVCC?**
Keeping multiple versions of a row so readers see a consistent snapshot without blocking writers.

## Quick recap

- Transaction = all-or-nothing unit of work, like a bank transfer.
- Atomicity: undo log rolls back partial work.
- Consistency: constraints + correct logic keep data valid.
- Isolation: locks and MVCC hide concurrent half-done work.
- Durability: redo log, fsync on commit, doublewrite buffer.
- Only InnoDB (not MyISAM) gives ACID in MySQL.
