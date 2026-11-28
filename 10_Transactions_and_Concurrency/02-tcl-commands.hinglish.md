# TCL Commands: COMMIT, ROLLBACK, SAVEPOINT

TCL (Transaction Control Language) commands transactions ko start, save, undo aur finish karte hain: START TRANSACTION, COMMIT, ROLLBACK aur SAVEPOINT.

## TCL kya hai?

Exam ka answer pencil se likhna socho. Likhte waqt aap mita sakte ho (ROLLBACK). Har question ke baad chhota sa mark laga sakte ho taaki sirf us mark tak mitao (SAVEPOINT). Jab sheet submit kar di, toh final (COMMIT).

SQL commands families mein grouped hain (dekho [SQL command types](../02_SQL_Basics/02-sql-command-types.md)):

![Types of SQL commands](../types-of-tcl-commands.webp)

Image mein **TCL** column dekho: COMMIT, ROLLBACK aur SAVEPOINT. Ye aapke DML (INSERT, UPDATE, DELETE) ke around [ACID](01-acid-properties.md) transaction ko control karte hain.

> **Tip:** Owner ka TCL mnemonic hai **"CARS"**: **C**OMMIT, **A**UTOCOMMIT, **R**OLLBACK, **S**AVEPOINT.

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
| `START TRANSACTION` / `BEGIN` | Naya transaction shuru karo |
| `COMMIT` | Saare changes permanent karo |
| `ROLLBACK` | Transaction shuru hone ke baad ke saare changes undo karo |
| `SAVEPOINT name` | Transaction ke andar ek point mark karo |
| `ROLLBACK TO SAVEPOINT name` | Sirf us savepoint ke baad ke changes undo karo |
| `RELEASE SAVEPOINT name` | Savepoint delete karo (changes rehte hain) |
| `SET autocommit = 0/1` | Session ke liye automatic commit off/on karo |

## START TRANSACTION aur BEGIN

Dono transaction start karte hain. `START TRANSACTION` standard SQL hai aur preferred hai (stored procedures ke andar `BEGIN` ka matlab code block hai, transaction nahi).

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

COMMIT ke baad doosre sessions naye balances dekh sakte hain aur change crash ke baad bhi bachta hai.

## ROLLBACK

```sql
START TRANSACTION;
DELETE FROM accounts;          -- oops!
SELECT COUNT(*) FROM accounts; -- is transaction ke andar 0
ROLLBACK;

SELECT COUNT(*) AS cnt FROM accounts;
```

| cnt |
|---|
| 2 |

Galti se hua DELETE undo ho gaya.

## SAVEPOINT, ROLLBACK TO, RELEASE

Savepoints se aap transaction ka **ek part** undo kar sakte ho.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 1;  -- step A
SAVEPOINT after_bonus;

UPDATE accounts SET balance = balance - 9999 WHERE acc_id = 2; -- step B (galti)
ROLLBACK TO SAVEPOINT after_bonus;                             -- sirf B undo

RELEASE SAVEPOINT after_bonus;  -- optional: marker bhool jao
COMMIT;

SELECT * FROM accounts;
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 4500.00 |
| 2 | Riya | 3000.00 |

Step A raha, step B undo hua.

> **Note:** `ROLLBACK TO SAVEPOINT` transaction ko end **nahi** karta; COMMIT ya ROLLBACK phir bhi chahiye. Target ke baad bane savepoints delete ho jaate hain.

## AUTOCOMMIT

Default mein MySQL `autocommit = 1` ke saath chalta hai: har single statement apna khud ka transaction hai aur turant commit hota hai.

```sql
SELECT @@autocommit;
```

| @@autocommit |
|---|
| 1 |

Ise off karo taaki statements explicit COMMIT ka wait karein:

```sql
SET autocommit = 0;
UPDATE accounts SET balance = 0 WHERE acc_id = 1;
ROLLBACK;                      -- kaam karta hai, kyunki kuch auto-commit nahi hua
SET autocommit = 1;
```

| Mode | Behaviour |
|---|---|
| `autocommit = 1` (default) | Har statement khud commit hota hai jab tak START TRANSACTION use na karo |
| `autocommit = 0` | Ek transaction hamesha open; COMMIT ya ROLLBACK karna zaroori |

> **Tip:** `START TRANSACTION` agle COMMIT/ROLLBACK tak autocommit ko temporarily disable kar deta hai, isliye variable badalne ki zaroorat kam padti hai.

## Implicit commits

Kuch statements current transaction ko chalne se pehle (aur baad mein) **automatically COMMIT** kar dete hain. Inhe rollback nahi kar sakte.

| Category | Examples |
|---|---|
| DDL | `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `RENAME TABLE` |
| Account management | `CREATE USER`, `GRANT`, `REVOKE` |
| Locking / control | `LOCK TABLES`, `UNLOCK TABLES` (agar tables locked thi), naya `START TRANSACTION` / `BEGIN` |

```sql
START TRANSACTION;
UPDATE accounts SET balance = 1 WHERE acc_id = 1;
CREATE TABLE audit_tmp (id INT);   -- yahan implicit COMMIT ho jaata hai!
ROLLBACK;                          -- bahut der ho gayi, UPDATE save ho chuka

SELECT balance FROM accounts WHERE acc_id = 1;
```

| balance |
|---|
| 1.00 |

> **Interview tip:** "Kya MySQL mein TRUNCATE ya DROP rollback kar sakte ho?" Nahi, DDL implicit commit karta hai. Dekho [table operations](../02_SQL_Basics/05-table-operations.md).

## Complete bank transfer example

Ek stored procedure jo paisa safely transfer karta hai aur kisi bhi error ya kam balance par rollback karta hai:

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

Balances unchanged rehte hain. `FOR UPDATE` Aman ki row lock karta hai taaki koi parallel transfer same balance na padh sake (dekho [Isolation levels](04-isolation-levels.md)). Procedures ke baare mein aur: [Stored procedures](../08_Database_Objects/03-stored-procedures-and-functions.md).

## Common mistakes

- `autocommit = 0` wale session mein COMMIT bhool jana; locks pakde rehte hain aur doosre users wait karte hain.
- `ROLLBACK` se `DROP`, `TRUNCATE` ya `ALTER` undo hone ki ummeed karna.
- MyISAM tables par TCL use karna (koi effect nahi).
- Sochna ki `ROLLBACK TO SAVEPOINT` transaction end kar deta hai.
- User input ka wait karte hue transaction open rakhna; ye doosron ko block karta hai.

## Interview questions

**Q1. TCL commands kya hain?**
COMMIT, ROLLBACK, SAVEPOINT (saath mein ROLLBACK TO / RELEASE SAVEPOINT aur SET autocommit); ye transactions control karte hain.

**Q2. COMMIT aur ROLLBACK mein fark?**
COMMIT saare changes permanently save karta hai; ROLLBACK transaction shuru hone ke baad ke saare changes discard karta hai.

**Q3. SAVEPOINT kya hai?**
Transaction ke andar ek named marker jahan tak aap partially rollback kar sakte ho.

**Q4. Autocommit kya hai?**
Ek mode (default ON) jisme har statement apne transaction ke roop mein turant commit hota hai.

**Q5. Implicit commit kya hai?**
DDL jaise statements se trigger hone wala automatic commit, jisse pehle ke uncommitted changes permanent ho jaate hain.

## Quick recap

- TCL = COMMIT, ROLLBACK, SAVEPOINT; mnemonic "CARS" mein AUTOCOMMIT bhi hai.
- START TRANSACTION (ya BEGIN) transaction open karta hai.
- ROLLBACK TO SAVEPOINT sirf ek part undo karta hai; RELEASE marker hatata hai.
- Default autocommit = 1; START TRANSACTION ise COMMIT/ROLLBACK tak override karta hai.
- DDL (CREATE, ALTER, DROP, TRUNCATE) implicit commit karta hai.
- Multi-step money logic ko error handling ke saath transaction mein wrap karo.
