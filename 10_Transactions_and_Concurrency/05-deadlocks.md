# Deadlocks in MySQL

A deadlock happens when two transactions each wait for a lock the other holds. InnoDB detects it and rolls one back with error 1213.

## What is a deadlock?

Two cars meet on a narrow one-lane bridge from opposite ends. Each waits for the other to reverse. Nobody moves, forever. In a database, two transactions each hold a lock and wait for the lock the other one holds. Neither can finish, so neither releases its lock.

Deadlocks come from the row locks explained in [Isolation levels](04-isolation-levels.md).

Sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

## A two-session example

Aman sends money to Riya while Riya sends money to Aman, at the same moment.

| Time | Session A (Aman → Riya) | Session B (Riya → Aman) |
|---|---|---|
| t1 | `START TRANSACTION;` | `START TRANSACTION;` |
| t2 | `UPDATE accounts SET balance = balance - 100 WHERE acc_id = 1;` locks row 1 | |
| t3 | | `UPDATE accounts SET balance = balance - 200 WHERE acc_id = 2;` locks row 2 |
| t4 | `UPDATE accounts SET balance = balance + 100 WHERE acc_id = 2;` **waits** for row 2 | |
| t5 | | `UPDATE accounts SET balance = balance + 200 WHERE acc_id = 1;` **waits** for row 1, cycle! |
| t6 | proceeds and can COMMIT | `ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction` |

Wait-for graph:

```
   +-----------+   waits for row 2   +-----------+
   |    T_A    | ------------------> |    T_B    |
   | holds r1  | <------------------ | holds r2  |
   +-----------+   waits for row 1   +-----------+
               (cycle = deadlock)
```

## Necessary conditions (Coffman conditions)

A deadlock can occur only if **all four** hold at the same time:

| Condition | Meaning | In our example |
|---|---|---|
| Mutual exclusion | A resource can be held by only one transaction | X lock on a row |
| Hold and wait | A transaction holds one lock and waits for another | A holds row 1, waits for row 2 |
| No preemption | Locks cannot be forcibly taken away | InnoDB won't steal A's lock |
| Circular wait | A cycle of transactions each waiting on the next | A → B → A |

Break any one condition and deadlock is impossible. Databases usually attack **circular wait** (lock ordering) or resolve deadlocks after detection.

## How InnoDB detects and resolves deadlocks

1. InnoDB keeps a **wait-for graph** of transactions and locks.
2. When a transaction must wait, InnoDB checks for a cycle (`innodb_deadlock_detect = ON` by default).
3. If a cycle exists, it picks a **victim**, usually the transaction that modified the fewest rows (cheapest to undo).
4. The victim is **rolled back** completely and receives error **1213**. The other transaction continues.

```sql
SHOW VARIABLES LIKE 'innodb_deadlock_detect';
```

| Variable_name | Value |
|---|---|
| innodb_deadlock_detect | ON |

> **Note:** Only the victim transaction is rolled back, not just the last statement. Your application must **retry** the whole transaction.

Retry pattern in a stored procedure:

```sql
DELIMITER //
CREATE PROCEDURE safe_transfer(IN f INT, IN t INT, IN amt DECIMAL(10,2))
BEGIN
  DECLARE tries INT DEFAULT 0;
  DECLARE done  INT DEFAULT 0;
  WHILE done = 0 AND tries < 3 DO
    BEGIN
      DECLARE EXIT HANDLER FOR 1213 BEGIN ROLLBACK; SET tries = tries + 1; END;
      START TRANSACTION;
      UPDATE accounts SET balance = balance - amt WHERE acc_id = f;
      UPDATE accounts SET balance = balance + amt WHERE acc_id = t;
      COMMIT;
      SET done = 1;
    END;
  END WHILE;
END //
DELIMITER ;
```

## Inspecting deadlocks: SHOW ENGINE INNODB STATUS

```sql
SHOW ENGINE INNODB STATUS\G
```

The `LATEST DETECTED DEADLOCK` section shows (shortened):

```
------------------------
LATEST DETECTED DEADLOCK
------------------------
*** (1) TRANSACTION:
TRANSACTION 1901, ACTIVE 8 sec starting index read
UPDATE accounts SET balance = balance + 100 WHERE acc_id = 2
*** (1) HOLDS THE LOCK(S):  ... index PRIMARY of table `bank`.`accounts` ... lock_mode X locks rec but not gap
*** (1) WAITING FOR THIS LOCK TO BE GRANTED: ... lock_mode X ...
*** (2) TRANSACTION:
TRANSACTION 1902, ACTIVE 5 sec starting index read
UPDATE accounts SET balance = balance + 200 WHERE acc_id = 1
*** WE ROLL BACK TRANSACTION (2)
```

| What to read | Why |
|---|---|
| The two SQL statements | Which queries clashed |
| HOLDS / WAITING FOR | Which index records were locked |
| WE ROLL BACK TRANSACTION (n) | Which one became the victim |

> **Tip:** Set `innodb_print_all_deadlocks = ON` to log every deadlock to the error log, not just the latest one.

Live lock waits can be seen with:

```sql
SELECT * FROM performance_schema.data_lock_waits;
SELECT * FROM sys.innodb_lock_waits;
```

## Prevention

| Technique | How it helps |
|---|---|
| Consistent lock order | Always lock rows in the same order (e.g. lower `acc_id` first); circular wait cannot form |
| Keep transactions short | Less time holding locks, fewer overlaps; no user input or API calls inside |
| Proper indexes | Without an index InnoDB locks many rows (or gaps) while scanning; with one, only the needed rows. See [Indexes](../08_Database_Objects/02-indexes.md) |
| Lock everything up front | `SELECT ... FOR UPDATE` all needed rows at the start |
| Lower isolation where safe | READ COMMITTED uses fewer gap locks than REPEATABLE READ |
| Retry on 1213 | Deadlocks can't be fully avoided; handle them gracefully |

Consistent lock order applied to the transfer:

```sql
START TRANSACTION;
-- lock both rows, always smaller id first
SELECT acc_id, balance FROM accounts
WHERE acc_id IN (1, 2)
ORDER BY acc_id
FOR UPDATE;

UPDATE accounts SET balance = balance - 100 WHERE acc_id = 2;
UPDATE accounts SET balance = balance + 100 WHERE acc_id = 1;
COMMIT;
```

| acc_id | balance |
|---|---|
| 1 | 5000.00 |
| 2 | 2000.00 |

Both A and B now try to lock row 1 first; the second one simply waits instead of deadlocking.

## Deadlock vs lock wait timeout

| Point | Deadlock | Lock wait timeout |
|---|---|---|
| Cause | Circular wait between transactions | One transaction waits too long for a lock held by another (no cycle) |
| Detection | Immediate, by the wait-for graph | After `innodb_lock_wait_timeout` seconds (default 50) |
| Error | 1213 (40001) Deadlock found | 1205 (HY000) Lock wait timeout exceeded |
| What is rolled back | Whole victim transaction | Only the waiting **statement** by default |
| Fix | Lock ordering, retry | Find the long-running blocker, shorten transactions |

```sql
SHOW VARIABLES LIKE 'innodb_lock_wait_timeout';
```

| Variable_name | Value |
|---|---|
| innodb_lock_wait_timeout | 50 |

> **Interview tip:** Set `innodb_rollback_on_timeout = ON` if you want a timeout to roll back the whole transaction instead of just the statement.

## Common mistakes

- Treating error 1213 as fatal instead of retrying the transaction.
- Updating rows in different orders in different code paths.
- Running long transactions that wait on user clicks or external APIs.
- Missing indexes on WHERE/JOIN columns used in UPDATE or DELETE.
- Confusing deadlock (cycle) with simple blocking (lock wait).
- Turning off `innodb_deadlock_detect` without a short lock wait timeout.

## Interview questions

**Q1. What is a deadlock?**
A situation where two or more transactions wait for each other's locks in a cycle, so none can proceed.

**Q2. What are the four Coffman conditions?**
Mutual exclusion, hold and wait, no preemption, circular wait.

**Q3. How does MySQL handle deadlocks?**
InnoDB detects the cycle, rolls back the cheaper victim transaction and returns error 1213; the other continues.

**Q4. How do you prevent deadlocks?**
Lock rows in a consistent order, keep transactions short, use proper indexes, and retry on 1213.

**Q5. Deadlock vs lock wait timeout?**
Deadlock is a cycle detected instantly (1213); lock wait timeout is a long wait without a cycle (1205 after 50 s).

## Quick recap

- Deadlock = circular wait for locks between transactions.
- Needs all four Coffman conditions; break circular wait with lock ordering.
- InnoDB detects instantly, rolls back a victim with error 1213.
- `SHOW ENGINE INNODB STATUS` shows the latest deadlock.
- Prevent: same lock order, short transactions, good indexes, retry logic.
- Lock wait timeout (1205) is a different error: no cycle, just a long wait.
