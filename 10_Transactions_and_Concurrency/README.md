# Transactions and Concurrency

Learn how MySQL keeps data correct when many users read and write at the same time, using transactions, logs, isolation levels and locks.

## What you'll learn

- What a transaction is and how ACID keeps a bank transfer safe.
- How to control transactions with COMMIT, ROLLBACK and SAVEPOINT.
- How logs, checkpoints and shadow copies let a database recover after a crash.
- Which concurrency problems each isolation level prevents, and how locks work.
- Why deadlocks happen and how to prevent and handle them.

## Why it matters

Every payment, booking and order system depends on transactions. Interviewers love ACID, isolation levels and deadlocks because they separate people who write queries from people who build reliable backends.

## Topics

1. [ACID Properties](01-acid-properties.md) — atomicity, consistency, isolation, durability and how InnoDB enforces each.
2. [TCL Commands](02-tcl-commands.md) — START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT, autocommit and implicit commits.
3. [Transaction States and Logs](03-transaction-states-and-log.md) — state diagram, write-ahead logging, undo/redo, checkpoints, recovery, shadow paging.
4. [Isolation Levels and Locking](04-isolation-levels.md) — dirty/non-repeatable/phantom reads, the four levels, MVCC, locking reads, row vs table locks.
5. [Deadlocks](05-deadlocks.md) — Coffman conditions, InnoDB detection, error 1213, prevention and lock wait timeouts.
