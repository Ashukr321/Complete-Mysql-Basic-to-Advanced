# Transaction States aur Logs samjho

Transaction active se terminated tak states se guzarta hai, aur database crash ke baad recover karne ke liye logs, checkpoints aur shadow copies use karta hai.

## States aur logs kyun padhein?

Online train ticket booking socho. Aap seats select karte ho (active), pay click karte ho (partially committed), PNR milta hai (committed). Agar payment fail ho jaaye, toh seats release ho jaati hain (failed, aborted). Railway server ko itna yaad rakhna padta hai ki beech mein crash ho jaaye toh bhi booking undo ya redo kar sake. Wahi yaaddasht **transaction log** hai.

Ye topic batata hai ki [ACID](01-acid-properties.md) ke atomicity aur durability wale promises kaise nibhaye jaate hain.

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

| State | Kya ho raha hai |
|---|---|
| Active | Statements execute ho rahe hain (memory mein reads/writes) |
| Partially committed | Last statement ho gaya; changes abhi buffer mein, disk par guarantee nahi |
| Committed | Changes durably record ho gaye (redo log flush); COMMIT ne success return kiya |
| Failed | Error, crash ya ROLLBACK ki wajah se normal execution aage nahi chal sakta |
| Aborted | Saare changes undo; database transaction se pehle wali state mein wapas |
| Terminated | Transaction system se nikal gaya (commit ya abort ke baad) |

> **Interview tip:** **Aborted** ke baad DBMS transaction ko **restart** kar sakta hai (agar failure logic error nahi tha, jaise deadlock) ya **kill** kar sakta hai.

### MySQL mein active transactions dekhna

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

Har commit par har changed data page disk par likhna slow hoga (random I/O). Iske bajaye DBMS ek chhota, sequential **log record** likhta hai jo change describe karta hai.

**Write-Ahead Logging (WAL) rule:**

1. Change ka log record changed data page likhe jaane se **pehle** disk par pahunchna chahiye.
2. Transaction tabhi committed hai jab uske **saare log records** disk par hon.

Log record mein usually hota hai:

| Field | Example |
|---|---|
| Transaction ID | T1 |
| Data item / page | accounts, acc_id = 1 |
| Old value (undo ke liye) | 5000 |
| New value (redo ke liye) | 4900 |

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
| Purpose | Uncommitted changes ulatna | Committed changes dobara lagana |
| Uses | Old value (before image) | New value (after image) |
| Support karta hai | Atomicity, ROLLBACK, MVCC snapshots | Durability |
| Kis par lagta hai | Jin transactions ka COMMIT record nahi | Jin transactions ka COMMIT record hai |
| InnoDB storage | Undo tablespaces (undo logs) | Redo log files (`#innodb_redo`) |

```sql
SHOW VARIABLES LIKE 'innodb_redo_log_capacity';
```

| Variable_name | Value |
|---|---|
| innodb_redo_log_capacity | 104857600 |

> **Note:** `innodb_redo_log_capacity` MySQL 8.0.30 se hai. Purane versions `innodb_log_file_size` aur `innodb_log_files_in_group` use karte hain.

## Checkpoints

Agar log badhta hi rahe, toh recovery ko mahino ke records replay karne padenge. **Checkpoint** periodically:

1. Buffer pool se dirty (modified) pages disk par flush karta hai.
2. Log mein checkpoint marker (LSN, log sequence number) record karta hai.

Recovery par DBMS ko log sirf **last checkpoint se** scan karna padta hai. InnoDB *fuzzy checkpointing* use karta hai: sab kuch rokne ke bajaye background mein dheere-dheere pages flush karta hai.

```sql
SHOW ENGINE INNODB STATUS\G
```

Output ka relevant part (LOG section):

| Field | Value |
|---|---|
| Log sequence number | 21894523 |
| Log flushed up to | 21894523 |
| Last checkpoint at | 21890112 |

## Crash ke baad recovery

Crash ke baad MySQL restart hota hai toh InnoDB automatically crash recovery chalata hai:

| Phase | Action |
|---|---|
| 1. Analysis | Last checkpoint se log padho; committed aur uncommitted transactions dhundo |
| 2. Redo | **Saare** logged operations replay karo taaki pages crash-time state tak pahunchein (committed kaam restore) |
| 3. Undo | Jin transactions ka COMMIT record nahi, unhe undo logs se rollback karo |

Example: crash ke time T1 ka `<T1, COMMIT>` log mein tha aur T2 ka nahi. Recovery **T1 ko redo** aur **T2 ko undo** karti hai.

> **Tip:** Yaad rakho "Redo the winners, undo the losers".

## Shadow copy (shadow paging)

Logging ka ek alternative, simple systems aur textbooks mein use hota hai.

**Database pointer concept:** disk par ek single pointer (`db_pointer`) database ki current consistent copy ko point karta hai.

```
Before commit:                       After commit:

 db_pointer ---> [ DB copy (old) ]    db_pointer --+   [ DB copy (old) ]  (deleted)
                                                   |
                 [ DB copy (new) ]                 +-> [ DB copy (new) ]
                  (T1 writes here)
```

Steps:

1. Transaction database ki (ya jo pages badlega unki) poori **shadow copy** banata hai.
2. Saare updates nayi copy mein jaate hain; purani copy untouched rehti hai.
3. Nayi copy disk par flush karo.
4. **Commit** = `db_pointer` ko atomically nayi copy par switch karo, phir purani delete karo.
5. **Abort / switch se pehle crash** = bas nayi copy delete karo; pointer abhi bhi purani, consistent copy ko point karta hai.

| Point | Log-based recovery | Shadow copy / paging |
|---|---|---|
| Undo chahiye? | Haan | Nahi |
| Redo chahiye? | Haan | Nahi |
| Cost | Chhote sequential log writes | Data/pages copy karna, fragmentation |
| Concurrency | Achhi | Kharab (usually ek time par ek trx) |
| Kaun use karta hai | MySQL InnoDB, PostgreSQL, Oracle | Early systems, SQLite rollback idea, textbooks |

## Common mistakes

- Kehna ki last statement chalte hi transaction committed hai; wo sirf *partially committed* hai.
- Undo (old value) aur redo (new value) ko mix karna.
- Sochna ki COMMIT par data pages disk par likhe jaate hain; sirf redo log likhna zaroori hai.
- Maanna ki checkpoints correctness ke liye zaroori hain; wo mainly fast recovery ke liye hain.
- Sochna ki InnoDB shadow paging use karta hai; wo redo + undo ke saath WAL use karta hai.

## Interview questions

**Q1. Transaction ki states batao.**
Active, partially committed, committed, failed, aborted, terminated.

**Q2. Write-ahead logging kya hai?**
Change ka log record data page se pehle aur COMMIT acknowledge hone se pehle stable storage par likha jaana chahiye.

**Q3. Undo aur redo log mein fark?**
Undo uncommitted kaam rollback karne ke liye old values rakhta hai; redo crash ke baad committed kaam dobara lagane ke liye new values rakhta hai.

**Q4. Checkpoint kya hai?**
Ek point jahan dirty pages flush aur record hote hain taaki recovery log sirf wahan se scan kare.

**Q5. Shadow paging samjhao.**
Updates copy mein jaate hain; commit database pointer ko atomically copy par swap karta hai; abort bas copy discard karta hai.

## Quick recap

- States: active, partially committed, committed / failed, aborted, terminated.
- WAL: pehle log, data baad mein; commit = log disk par.
- Undo = old values (atomicity), redo = new values (durability).
- Checkpoints recovery chhoti karte hain; InnoDB fuzzy checkpoints use karta hai.
- Crash recovery: committed ko redo, uncommitted ko undo.
- Shadow copy: copy mein likho, db pointer switch karke commit.
