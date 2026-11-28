# Isolation Levels aur Locking samjho

Isolation levels decide karte hain ki ek transaction doosre ka kitna kaam dekh sakta hai. Dirty, non-repeatable, phantom reads, MVCC aur locks seekho.

## Isolation kyun important hai

BookMyShow ki ek seat socho aur do users ek hi pal mein "Book" click karte hain. Agar dono transactions "seat free" padhein aur dono "booked" likhein, toh ek user ko aisi seat ka ticket mil jaata hai jo asal mein uski nahi. Transactions ko strictly ek-ek karke chalana safe hai par bahut slow. **Isolation levels** aapko safety aur speed ke beech balance choose karne dete hain. Ye [ACID](01-acid-properties.md) ka "I" hai.

Sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

## Concurrency problems

### 1. Dirty read

Aisa data padhna jo doosre transaction ne change kiya hai par **commit nahi** kiya.

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `UPDATE accounts SET balance = 0 WHERE acc_id = 1;` | |
| t3 | | `SELECT balance FROM accounts WHERE acc_id = 1;` → **0** (dirty) |
| t4 | `ROLLBACK;` | |
| t5 | | B ne value 0 par kaam kiya jo kabhi exist hi nahi ki |

### 2. Non-repeatable read

Ek transaction mein same row do baar padhne par **alag values** aati hain kyunki beech mein doosre transaction ne update commit kar diya.

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `SELECT balance ... WHERE acc_id = 1;` → 5000 | |
| t3 | | `UPDATE accounts SET balance = 4000 WHERE acc_id = 1; COMMIT;` |
| t4 | `SELECT balance ... WHERE acc_id = 1;` → **4000** | |

### 3. Phantom read

Same **range query** **nayi rows** (phantoms) return karti hai kyunki doosre transaction ne matching rows insert kar di.

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `SELECT COUNT(*) FROM accounts WHERE balance > 1000;` → 2 | |
| t3 | | `INSERT INTO accounts VALUES (3,'Kabir',8000); COMMIT;` |
| t4 | `SELECT COUNT(*) FROM accounts WHERE balance > 1000;` → **3** | |

### 4. Lost update

Do transactions same value padhte hain, dono modify karte hain, aur doosra write pehle wale ko overwrite kar deta hai.

| Time | Session A | Session B |
|---|---|---|
| t1 | read balance → 5000 | |
| t2 | | read balance → 5000 |
| t3 | write 5000 - 1000 = **4000** | |
| t4 | | write 5000 - 3000 = **2000** |
| t5 | Final 2000; A ka 1000 ka withdrawal kho gaya | |

> **Note:** Lost update tab hota hai jab app read → compute → write karta hai. Ise atomic `UPDATE ... SET balance = balance - 1000` ya `SELECT ... FOR UPDATE` se fix karo.

## Chaar isolation levels

| Isolation level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| READ UNCOMMITTED | Possible | Possible | Possible |
| READ COMMITTED | Prevented | Possible | Possible |
| REPEATABLE READ (MySQL default) | Prevented | Prevented | SQL standard mein possible; InnoDB mein mostly prevented |
| SERIALIZABLE | Prevented | Prevented | Prevented |

Higher level = zyada safe par zyada locking aur kam concurrency.

> **Interview tip:** InnoDB ka REPEATABLE READ plain SELECTs (snapshot) aur locking reads (next-key/gap locks) dono ke liye phantoms avoid karta hai. Ye SQL standard ki requirement se zyada strong hai.

## Level check aur set karna

```sql
SELECT @@transaction_isolation;
```

| @@transaction_isolation |
|---|
| REPEATABLE-READ |

```sql
-- Sirf agla transaction
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- Is session ke saare aage ke transactions
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- Naye connections ke liye server-wide default (privilege chahiye)
SET GLOBAL TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

| Scope | Kis par asar |
|---|---|
| (none) | Current session ka sirf agla transaction |
| SESSION | Current session ke saare aage ke transactions |
| GLOBAL | Change ke baad bane naye sessions |

## MVCC basics

InnoDB **Multi-Version Concurrency Control** use karta hai: jab row update hoti hai, purana version undo log mein rakha jaata hai. Har transaction ek **read view** (snapshot) se padhta hai.

| Level | Snapshot kab liya jaata hai |
|---|---|
| READ COMMITTED | **Har statement** ke liye fresh snapshot |
| REPEATABLE READ | Transaction ke **pehle read** par ek snapshot, end tak reuse |

Result: normal SELECTs writers ko kabhi block nahi karte aur writers normal SELECTs ko block nahi karte. Inhe **consistent non-locking reads** kehte hain.

Repeatable read action mein:

```sql
-- Session A (REPEATABLE READ)
START TRANSACTION;
SELECT balance FROM accounts WHERE acc_id = 1;   -- 5000

-- Session B
UPDATE accounts SET balance = 4000 WHERE acc_id = 1;  -- autocommit

-- Session A phir se
SELECT balance FROM accounts WHERE acc_id = 1;
COMMIT;
```

| balance |
|---|
| 5000.00 |

Session A ko abhi bhi 5000 dikhta hai (uska snapshot). COMMIT ke baad naya read 4000 dikhata hai.

## Locking reads

Jab aap jo padh rahe ho use **update** karne wale ho, toh snapshot kaafi nahi; aapko **latest** row aur us par lock chahiye.

| Statement | Lock | Doosre kya kar sakte hain |
|---|---|---|
| `SELECT ... FOR SHARE` (purana: `LOCK IN SHARE MODE`) | Shared (S) lock | Padh sakte hain, S lock bhi le sakte hain; update nahi |
| `SELECT ... FOR UPDATE` | Exclusive (X) lock | Sirf non-locking snapshot reads; lock ya update ke liye wait |

```sql
START TRANSACTION;
SELECT balance FROM accounts WHERE acc_id = 1 FOR UPDATE;  -- row locked
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
COMMIT;                                                    -- lock released
```

Doosra session wahi `FOR UPDATE` chalaye toh pehle ke commit tak wait karta hai, isliye lost update impossible hai.

Hot rows ke liye MySQL 8 options:

```sql
SELECT * FROM seats WHERE show_id = 7 AND status = 'free'
LIMIT 1 FOR UPDATE SKIP LOCKED;   -- jo rows doosre book kar rahe hain unhe skip karo

SELECT * FROM accounts WHERE acc_id = 1 FOR UPDATE NOWAIT;  -- wait ki jagah error
```

## Shared vs exclusive locks

| Point | Shared (S) lock | Exclusive (X) lock |
|---|---|---|
| Doosra naam | Read lock | Write lock |
| Kaun leta hai | `FOR SHARE` | `FOR UPDATE`, UPDATE, DELETE, INSERT |
| Ek saath kai? | Haan, kai S locks ek saath | Sirf ek, saath mein koi S lock nahi |

Compatibility matrix:

| Held \ Requested | S | X |
|---|---|---|
| S | Granted | Wait |
| X | Wait | Wait |

## Row locks vs table locks

| Point | Row-level lock (InnoDB) | Table-level lock |
|---|---|---|
| Granularity | Individual index records | Poora table |
| Concurrency | High | Low |
| Overhead | Zyada lock memory | Bahut kam |
| Kaise | DML aur locking reads ke saath automatic | `LOCK TABLES`, MyISAM, kuch DDL |

InnoDB **index records** lock karta hai. Agar WHERE column par usable index nahi hai, toh wo scan karke bahut saari rows lock karta hai, lagbhag table lock jaisa. Dekho [Indexes](../08_Database_Objects/02-indexes.md).

Explicit table locks:

```sql
LOCK TABLES accounts WRITE;    -- or READ
UPDATE accounts SET balance = balance * 1.01;
UNLOCK TABLES;
```

| Mode | Ye session | Doosre sessions |
|---|---|---|
| READ | Padh sakta hai, likh nahi sakta | Padh sakte hain, likh nahi sakte |
| WRITE | Padh aur likh sakta hai | Na padh sakte, na likh sakte |

> **Note:** `LOCK TABLES` implicit commit karta hai aur InnoDB ke saath rarely chahiye; row locks wale transactions prefer karo.

## Common mistakes

- "Speed ke liye" READ UNCOMMITTED use karna aur galat numbers report karna.
- `FOR UPDATE` ke bina read → compute → write karna, jisse lost updates hote hain.
- Maanna ki transaction ke andar plain SELECT row lock karta hai; nahi karta.
- WHERE columns par indexes miss karna, jisse row locks bade range locks ban jaate hain.
- GLOBAL isolation change karke current session ke badalne ki ummeed karna.
- Slow API calls ya user input ke dauraan locks pakde rakhna.

## Interview questions

**Q1. MySQL ka default isolation level kya hai?**
REPEATABLE READ (InnoDB).

**Q2. Non-repeatable read aur phantom read mein fark?**
Non-repeatable read: same row, alag value. Phantom: same range query, nayi ya gayab rows.

**Q3. MVCC kya hai?**
Purane row versions rakhna taaki har transaction bina writers ko block kiye consistent snapshot padhe.

**Q4. FOR UPDATE vs FOR SHARE?**
FOR UPDATE exclusive lock leta hai (doosre lock ya modify nahi kar sakte); FOR SHARE shared lock leta hai (doosre read-lock le sakte hain par modify nahi).

**Q5. Kaunsa isolation level saari anomalies rokta hai?**
SERIALIZABLE; isme InnoDB plain SELECTs ko FOR SHARE reads bana deta hai.

**Q6. Lost update kaise rokte ho?**
Atomic `UPDATE ... SET x = x - n`, `SELECT ... FOR UPDATE`, ya version column ke saath optimistic locking.

## Quick recap

- Problems: dirty read, non-repeatable read, phantom read, lost update.
- Levels: READ UNCOMMITTED < READ COMMITTED < REPEATABLE READ < SERIALIZABLE.
- MySQL default: REPEATABLE READ, MVCC snapshots ke saath.
- `SET [SESSION|GLOBAL] TRANSACTION ISOLATION LEVEL ...` se badlo.
- Locking reads: FOR SHARE (S lock), FOR UPDATE (X lock); MySQL 8 mein SKIP LOCKED / NOWAIT.
- InnoDB index records par row locks use karta hai; LOCK TABLES poore table lock karta hai.
