# Transaction States and Logs

A transaction moves through states from active to terminated, and the database uses logs, checkpoints and shadow copies to recover after crashes.

## Why study states and logs?

Think of an online train ticket booking. You select seats (active), click pay (partially committed), get the PNR (committed). If the payment fails, the seats are released (failed, aborted). The railway server must remember enough to undo or redo your booking even if it crashes mid-way. That memory is the **transaction log**.

This topic explains how the [ACID](01-acid-properties.md) promises of atomicity and durability are kept.

## Transaction states

```
                   last statement
   BEGIN    +--------+  executed   +-----------------------+   changes saved   +-----------+
  --------> | ACTIVE |------------->| PARTIALLY COMMITTED   |------------------>| COMMITTED |
            +--------+             +-----------------------+                   +-----------+
                |                              |                                     |
                | error / ROLLBACK             | failure before                      |
                v                              | permanent write                     |
            +--------+ <-----------------------+                                     |
            | FAILED |                                                               |
            +--------+                                                               |
                |  undo all changes                                                  |
                v                                                                    v
            +---------+                                                       +------------+
            | ABORTED |------------------------------------------------------>| TERMINATED |
            +---------+       (restart as new trx, or kill)                   +------------+
```

| State | What is happening |
|---|---|
| Active | Statements are executing (reads/writes in memory) |
| Partially committed | Last statement done; changes still in buffer, not yet guaranteed on disk |
| Committed | Changes are durably recorded (redo log flushed); COMMIT returned success |
| Failed | An error, crash or ROLLBACK means normal execution cannot continue |
| Aborted | All changes undone; database restored to the state before the transaction |
| Terminated | Transaction has left the system (after commit or abort) |

> **Interview tip:** After **aborted**, the DBMS can either **restart** the transaction (if the failure was not a logic error, e.g. deadlock) or **kill** it.

### Seeing active transactions in MySQL

```sql
-- Session A
START TRANSACTION;
UPDATE accounts SET balance = balance - 100 WHERE acc_id = 1;

-- Session B
SELECT trx_id, trx_state, trx_started, trx_rows_modified
FROM information_schema.innodb_trx;
```

| trx_id | trx_state | trx_started | trx_rows_modified |
|---|---|---|---|
| 1823 | RUNNING | 2026-11-28 10:15:02 | 1 |

## Transaction log (write-ahead logging)

Writing every changed data page to disk on each commit would be slow (random I/O). Instead the DBMS writes a small, sequential **log record** describing the change.

**Write-Ahead Logging (WAL) rule:**

1. The log record for a change must reach disk **before** the changed data page is written.
2. A transaction is committed only after **all its log records** are on disk.

A log record typically holds:

| Field | Example |
|---|---|
| Transaction ID | T1 |
| Data item / page | accounts, acc_id = 1 |
| Old value (for undo) | 5000 |
| New value (for redo) | 4900 |

Example log sequence:

```
<T1, START>
<T1, accounts.1.balance, 5000, 4900>
<T1, accounts.2.balance, 2000, 2100>
<T1, COMMIT>
```

## Undo vs redo

| Point | Undo | Redo |
|---|---|---|
| Purpose | Reverse uncommitted changes | Reapply committed changes |
| Uses | Old value (before image) | New value (after image) |
| Supports | Atomicity, ROLLBACK, MVCC snapshots | Durability |
| Applied to | Transactions without COMMIT record | Transactions with COMMIT record |
| InnoDB storage | Undo tablespaces (undo logs) | Redo log files (`#innodb_redo`) |

```sql
SHOW VARIABLES LIKE 'innodb_redo_log_capacity';
```

| Variable_name | Value |
|---|---|
| innodb_redo_log_capacity | 104857600 |

> **Note:** `innodb_redo_log_capacity` exists from MySQL 8.0.30. Older versions use `innodb_log_file_size` and `innodb_log_files_in_group`.

## Checkpoints

If the log keeps growing, recovery would have to replay months of records. A **checkpoint** periodically:

1. Flushes dirty (modified) pages from the buffer pool to disk.
2. Records a checkpoint marker (LSN, log sequence number) in the log.

On recovery the DBMS only needs to scan the log **from the last checkpoint**. InnoDB uses *fuzzy checkpointing*: it flushes pages gradually in the background instead of stopping everything.

```sql
SHOW ENGINE INNODB STATUS\G
```

Relevant part of the output (LOG section):

| Field | Value |
|---|---|
| Log sequence number | 21894523 |
| Log flushed up to | 21894523 |
| Last checkpoint at | 21890112 |

## Recovery after a crash

When MySQL restarts after a crash, InnoDB runs crash recovery automatically:

| Phase | Action |
|---|---|
| 1. Analysis | Read log from last checkpoint; find committed and uncommitted transactions |
| 2. Redo | Replay changes of **all** logged operations so pages reach the crash-time state (committed work is restored) |
| 3. Undo | Roll back transactions that have no COMMIT record using undo logs |

Example: at crash time T1 had `<T1, COMMIT>` in the log and T2 did not. Recovery **redoes T1** and **undoes T2**.

> **Tip:** Remember "Redo the winners, undo the losers".

## Shadow copy (shadow paging)

An alternative to logging, used in simple systems and in textbooks.

**Database pointer concept:** a single pointer on disk (`db_pointer`) points to the current consistent copy of the database.

```
Before commit:                       After commit:

 db_pointer ---> [ DB copy (old) ]    db_pointer --+   [ DB copy (old) ]  (deleted)
                                                   |
                 [ DB copy (new) ]                 +-> [ DB copy (new) ]
                  (T1 writes here)
```

Steps:

1. Transaction makes a full **shadow copy** of the database (or of the pages it changes).
2. All updates go to the new copy; the old copy is untouched.
3. Flush the new copy to disk.
4. **Commit** = atomically switch `db_pointer` to the new copy, then delete the old one.
5. **Abort / crash before switch** = just delete the new copy; the pointer still points to the old, consistent copy.

| Point | Log-based recovery | Shadow copy / paging |
|---|---|---|
| Undo needed? | Yes | No |
| Redo needed? | Yes | No |
| Cost | Small sequential log writes | Copying data/pages, fragmentation |
| Concurrency | Good | Poor (usually one trx at a time) |
| Used by | MySQL InnoDB, PostgreSQL, Oracle | Early systems, SQLite rollback idea, textbooks |

## Common mistakes

- Saying a transaction is committed as soon as its last statement runs; that is only *partially committed*.
- Mixing up undo (old value) and redo (new value).
- Thinking data pages are written to disk at COMMIT; only the redo log must be.
- Believing checkpoints are needed for correctness; they are mainly for faster recovery.
- Assuming shadow paging is what InnoDB uses; it uses WAL with redo + undo.

## Interview questions

**Q1. List the states of a transaction.**
Active, partially committed, committed, failed, aborted, terminated.

**Q2. What is write-ahead logging?**
The log record of a change must be written to stable storage before the data page and before COMMIT is acknowledged.

**Q3. Difference between undo and redo log?**
Undo stores old values to roll back uncommitted work; redo stores new values to reapply committed work after a crash.

**Q4. What is a checkpoint?**
A point where dirty pages are flushed and recorded so recovery only scans the log from there.

**Q5. Explain shadow paging.**
Updates go to a copy; commit atomically swaps the database pointer to the copy; abort just discards it.

## Quick recap

- States: active, partially committed, committed / failed, aborted, terminated.
- WAL: log first, data later; commit = log on disk.
- Undo = old values (atomicity), redo = new values (durability).
- Checkpoints shorten recovery; InnoDB uses fuzzy checkpoints.
- Crash recovery: redo committed, undo uncommitted.
- Shadow copy: write to a copy, commit by switching the db pointer.
