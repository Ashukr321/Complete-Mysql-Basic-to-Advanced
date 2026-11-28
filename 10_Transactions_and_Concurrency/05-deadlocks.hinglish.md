# MySQL mein Deadlocks samjho

Deadlock tab hota hai jab do transactions ek doosre ke pakde hue lock ka wait karte hain. InnoDB ise detect karke ek ko error 1213 ke saath rollback karta hai.

## Deadlock kya hai?

Ek patle one-lane pul par do gaadiyan opposite side se aamne-saamne aati hain. Dono wait karti hain ki doosri peeche hate. Koi hilta nahi, hamesha ke liye. Database mein do transactions ek-ek lock pakde hote hain aur doosre ke lock ka wait karte hain. Koi finish nahi kar sakta, isliye koi apna lock release nahi karta.

Deadlocks un row locks se aate hain jo [Isolation levels](04-isolation-levels.md) mein samjhaye gaye hain.

Sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

## Do-session example

Aman Riya ko paisa bhejta hai aur usi pal Riya Aman ko paisa bhejti hai.

| Time | Session A (Aman → Riya) | Session B (Riya → Aman) |
|---|---|---|
| t1 | `START TRANSACTION;` | `START TRANSACTION;` |
| t2 | `UPDATE accounts SET balance = balance - 100 WHERE acc_id = 1;` row 1 lock | |
| t3 | | `UPDATE accounts SET balance = balance - 200 WHERE acc_id = 2;` row 2 lock |
| t4 | `UPDATE accounts SET balance = balance + 100 WHERE acc_id = 2;` row 2 ke liye **wait** | |
| t5 | | `UPDATE accounts SET balance = balance + 200 WHERE acc_id = 1;` row 1 ke liye **wait**, cycle! |
| t6 | aage badhta hai aur COMMIT kar sakta hai | `ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction` |

Wait-for graph:

```
   +-----------+   waits for row 2   +-----------+
   |    T_A    | ------------------> |    T_B    |
   | holds r1  | <------------------ | holds r2  |
   +-----------+   waits for row 1   +-----------+
               (cycle = deadlock)
```

## Zaroori conditions (Coffman conditions)

Deadlock tabhi ho sakta hai jab **chaaron** ek saath hold karein:

| Condition | Matlab | Hamare example mein |
|---|---|---|
| Mutual exclusion | Resource ek time par sirf ek transaction pakad sakta hai | Row par X lock |
| Hold and wait | Transaction ek lock pakde hue doosre ka wait kare | A row 1 pakde hai, row 2 ka wait |
| No preemption | Locks zabardasti chheene nahi ja sakte | InnoDB A ka lock nahi chheenega |
| Circular wait | Transactions ka cycle jisme har ek agle ka wait kare | A → B → A |

Koi bhi ek condition todo aur deadlock impossible. Databases usually **circular wait** par attack karte hain (lock ordering) ya detect karke deadlock resolve karte hain.

## InnoDB deadlocks kaise detect aur resolve karta hai

1. InnoDB transactions aur locks ka **wait-for graph** rakhta hai.
2. Jab kisi transaction ko wait karna pade, InnoDB cycle check karta hai (`innodb_deadlock_detect = ON` default).
3. Agar cycle hai, toh wo ek **victim** chunta hai, usually wo transaction jisne sabse kam rows modify ki (undo karna sasta).
4. Victim poora **rollback** hota hai aur error **1213** milta hai. Doosra transaction chalta rehta hai.

```sql
SHOW VARIABLES LIKE 'innodb_deadlock_detect';
```

| Variable_name | Value |
|---|---|
| innodb_deadlock_detect | ON |

> **Note:** Sirf last statement nahi, poora victim transaction rollback hota hai. Aapki application ko poora transaction **retry** karna chahiye.

Stored procedure mein retry pattern:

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

## Deadlocks inspect karna: SHOW ENGINE INNODB STATUS

```sql
SHOW ENGINE INNODB STATUS\G
```

`LATEST DETECTED DEADLOCK` section dikhata hai (short mein):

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

| Kya padhna hai | Kyun |
|---|---|
| Dono SQL statements | Kaunsi queries takrayi |
| HOLDS / WAITING FOR | Kaunse index records lock the |
| WE ROLL BACK TRANSACTION (n) | Kaun victim bana |

> **Tip:** `innodb_print_all_deadlocks = ON` set karo taaki sirf latest nahi, har deadlock error log mein aaye.

Live lock waits aise dekh sakte ho:

```sql
SELECT * FROM performance_schema.data_lock_waits;
SELECT * FROM sys.innodb_lock_waits;
```

## Prevention

| Technique | Kaise help karti hai |
|---|---|
| Consistent lock order | Rows hamesha same order mein lock karo (jaise chhota `acc_id` pehle); circular wait ban hi nahi sakta |
| Transactions chhote rakho | Locks kam time pakde, kam overlap; andar user input ya API calls nahi |
| Sahi indexes | Index ke bina InnoDB scan karte hue bahut rows (ya gaps) lock karta hai; index ke saath sirf zaroori rows. Dekho [Indexes](../08_Database_Objects/02-indexes.md) |
| Sab kuch shuru mein lock karo | Saari zaroori rows start mein `SELECT ... FOR UPDATE` karo |
| Jahan safe ho wahan lower isolation | READ COMMITTED, REPEATABLE READ se kam gap locks use karta hai |
| 1213 par retry | Deadlocks poori tarah avoid nahi ho sakte; gracefully handle karo |

Transfer par consistent lock order:

```sql
START TRANSACTION;
-- dono rows lock karo, hamesha chhota id pehle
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

Ab A aur B dono pehle row 1 lock karne ki koshish karte hain; doosra bas wait karta hai, deadlock nahi hota.

## Deadlock vs lock wait timeout

| Point | Deadlock | Lock wait timeout |
|---|---|---|
| Cause | Transactions ke beech circular wait | Ek transaction doosre ke pakde lock ka bahut der wait kare (koi cycle nahi) |
| Detection | Turant, wait-for graph se | `innodb_lock_wait_timeout` seconds (default 50) ke baad |
| Error | 1213 (40001) Deadlock found | 1205 (HY000) Lock wait timeout exceeded |
| Kya rollback hota hai | Poora victim transaction | Default mein sirf waiting **statement** |
| Fix | Lock ordering, retry | Lamba chalne wala blocker dhundo, transactions chhote karo |

```sql
SHOW VARIABLES LIKE 'innodb_lock_wait_timeout';
```

| Variable_name | Value |
|---|---|
| innodb_lock_wait_timeout | 50 |

> **Interview tip:** Agar timeout par sirf statement nahi, poora transaction rollback chahiye toh `innodb_rollback_on_timeout = ON` set karo.

## Common mistakes

- Error 1213 ko fatal maan lena, transaction retry na karna.
- Alag code paths mein rows ko alag order mein update karna.
- Aise lambe transactions chalana jo user clicks ya external APIs ka wait karein.
- UPDATE ya DELETE mein use hone wale WHERE/JOIN columns par indexes na hona.
- Deadlock (cycle) ko simple blocking (lock wait) se confuse karna.
- Short lock wait timeout ke bina `innodb_deadlock_detect` band kar dena.

## Interview questions

**Q1. Deadlock kya hai?**
Aisi situation jahan do ya zyada transactions cycle mein ek doosre ke locks ka wait karte hain, isliye koi aage nahi badh sakta.

**Q2. Chaar Coffman conditions kya hain?**
Mutual exclusion, hold and wait, no preemption, circular wait.

**Q3. MySQL deadlocks kaise handle karta hai?**
InnoDB cycle detect karta hai, saste victim transaction ko rollback karke error 1213 deta hai; doosra chalta rehta hai.

**Q4. Deadlocks kaise rokte ho?**
Rows consistent order mein lock karo, transactions chhote rakho, sahi indexes use karo, aur 1213 par retry karo.

**Q5. Deadlock vs lock wait timeout?**
Deadlock ek cycle hai jo turant detect hota hai (1213); lock wait timeout bina cycle ka lamba wait hai (50 s baad 1205).

## Quick recap

- Deadlock = transactions ke beech locks ke liye circular wait.
- Chaaron Coffman conditions chahiye; lock ordering se circular wait todo.
- InnoDB turant detect karta hai, victim ko error 1213 ke saath rollback karta hai.
- `SHOW ENGINE INNODB STATUS` latest deadlock dikhata hai.
- Bachav: same lock order, chhote transactions, achhe indexes, retry logic.
- Lock wait timeout (1205) alag error hai: koi cycle nahi, bas lamba wait.
