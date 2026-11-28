# TCL Commands: COMMIT, ROLLBACK, SAVEPOINT

TCL (Transaction Control Language) commands transactions को शुरू, save, undo और समाप्त करते हैं: START TRANSACTION, COMMIT, ROLLBACK और SAVEPOINT।

## TCL क्या है?

परीक्षा का उत्तर pencil से लिखना सोचिए। लिखते समय आप मिटा सकते हैं (ROLLBACK)। हर प्रश्न के बाद छोटा-सा निशान लगा सकते हैं ताकि केवल उस निशान तक मिटाएँ (SAVEPOINT)। जब sheet जमा कर दी, तो अंतिम (COMMIT)।

SQL commands परिवारों में बँटे हैं (देखें [SQL command types](../02_SQL_Basics/02-sql-command-types.md)):

![Types of SQL commands](../types-of-tcl-commands.webp)

चित्र में **TCL** column देखिए: COMMIT, ROLLBACK और SAVEPOINT। ये आपके DML (INSERT, UPDATE, DELETE) के आसपास [ACID](01-acid-properties.md) transaction को नियंत्रित करते हैं।

> **Tip:** Owner का TCL mnemonic है **"CARS"**: **C**OMMIT, **A**UTOCOMMIT, **R**OLLBACK, **S**AVEPOINT।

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

## Command सारांश

| Command | उद्देश्य |
|---|---|
| `START TRANSACTION` / `BEGIN` | नया transaction शुरू करें |
| `COMMIT` | सभी बदलाव स्थायी करें |
| `ROLLBACK` | Transaction शुरू होने के बाद के सभी बदलाव undo करें |
| `SAVEPOINT name` | Transaction के अंदर एक बिंदु चिह्नित करें |
| `ROLLBACK TO SAVEPOINT name` | केवल उस savepoint के बाद के बदलाव undo करें |
| `RELEASE SAVEPOINT name` | Savepoint हटाएँ (बदलाव बने रहते हैं) |
| `SET autocommit = 0/1` | Session के लिए automatic commit बंद/चालू करें |

## START TRANSACTION और BEGIN

दोनों transaction शुरू करते हैं। `START TRANSACTION` standard SQL है और बेहतर है (stored procedures के अंदर `BEGIN` का मतलब code block है, transaction नहीं)।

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

COMMIT के बाद दूसरे sessions नए balances देख सकते हैं और बदलाव crash के बाद भी बचता है।

## ROLLBACK

```sql
START TRANSACTION;
DELETE FROM accounts;          -- oops!
SELECT COUNT(*) FROM accounts; -- इस transaction के अंदर 0
ROLLBACK;

SELECT COUNT(*) AS cnt FROM accounts;
```

| cnt |
|---|
| 2 |

गलती से हुआ DELETE undo हो गया।

## SAVEPOINT, ROLLBACK TO, RELEASE

Savepoints से आप transaction का **एक हिस्सा** undo कर सकते हैं।

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 1;  -- step A
SAVEPOINT after_bonus;

UPDATE accounts SET balance = balance - 9999 WHERE acc_id = 2; -- step B (गलती)
ROLLBACK TO SAVEPOINT after_bonus;                             -- केवल B undo

RELEASE SAVEPOINT after_bonus;  -- optional: marker भूल जाएँ
COMMIT;

SELECT * FROM accounts;
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 4500.00 |
| 2 | Riya | 3000.00 |

Step A रहा, step B undo हुआ।

> **Note:** `ROLLBACK TO SAVEPOINT` transaction को समाप्त **नहीं** करता; COMMIT या ROLLBACK फिर भी चाहिए। लक्ष्य के बाद बने savepoints हट जाते हैं।

## AUTOCOMMIT

Default में MySQL `autocommit = 1` के साथ चलता है: हर अकेला statement अपना खुद का transaction है और तुरंत commit होता है।

```sql
SELECT @@autocommit;
```

| @@autocommit |
|---|
| 1 |

इसे बंद करें ताकि statements स्पष्ट COMMIT की प्रतीक्षा करें:

```sql
SET autocommit = 0;
UPDATE accounts SET balance = 0 WHERE acc_id = 1;
ROLLBACK;                      -- काम करता है, क्योंकि कुछ auto-commit नहीं हुआ
SET autocommit = 1;
```

| Mode | व्यवहार |
|---|---|
| `autocommit = 1` (default) | हर statement अपने आप commit होता है जब तक START TRANSACTION न लिखें |
| `autocommit = 0` | एक transaction हमेशा खुला; COMMIT या ROLLBACK करना ज़रूरी |

> **Tip:** `START TRANSACTION` अगले COMMIT/ROLLBACK तक autocommit को अस्थायी रूप से बंद कर देता है, इसलिए variable बदलने की ज़रूरत कम पड़ती है।

## Implicit commits

कुछ statements चलने से पहले (और बाद में) मौजूदा transaction को **अपने आप COMMIT** कर देते हैं। इन्हें rollback नहीं कर सकते।

| श्रेणी | उदाहरण |
|---|---|
| DDL | `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `RENAME TABLE` |
| Account management | `CREATE USER`, `GRANT`, `REVOKE` |
| Locking / control | `LOCK TABLES`, `UNLOCK TABLES` (अगर tables locked थीं), नया `START TRANSACTION` / `BEGIN` |

```sql
START TRANSACTION;
UPDATE accounts SET balance = 1 WHERE acc_id = 1;
CREATE TABLE audit_tmp (id INT);   -- यहाँ implicit COMMIT हो जाता है!
ROLLBACK;                          -- बहुत देर हो गई, UPDATE save हो चुका

SELECT balance FROM accounts WHERE acc_id = 1;
```

| balance |
|---|
| 1.00 |

> **Interview tip:** "क्या MySQL में TRUNCATE या DROP rollback कर सकते हैं?" नहीं, DDL implicit commit करता है। देखें [table operations](../02_SQL_Basics/05-table-operations.md)।

## पूरा bank transfer उदाहरण

एक stored procedure जो पैसा सुरक्षित रूप से transfer करता है और किसी भी error या कम balance पर rollback करता है:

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

-- नया data: Aman 5000, Riya 2000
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

Balances नहीं बदलते। `FOR UPDATE` Aman की row lock करता है ताकि कोई समानांतर transfer वही balance न पढ़ सके (देखें [Isolation levels](04-isolation-levels.md))। Procedures के बारे में और: [Stored procedures](../08_Database_Objects/03-stored-procedures-and-functions.md)।

## आम गलतियाँ

- `autocommit = 0` वाले session में COMMIT भूल जाना; locks पकड़े रहते हैं और दूसरे users प्रतीक्षा करते हैं।
- `ROLLBACK` से `DROP`, `TRUNCATE` या `ALTER` undo होने की उम्मीद करना।
- MyISAM tables पर TCL इस्तेमाल करना (कोई असर नहीं)।
- सोचना कि `ROLLBACK TO SAVEPOINT` transaction समाप्त कर देता है।
- User input की प्रतीक्षा करते हुए transaction खुला रखना; यह दूसरों को block करता है।

## Interview questions

**Q1. TCL commands क्या हैं?**
COMMIT, ROLLBACK, SAVEPOINT (साथ में ROLLBACK TO / RELEASE SAVEPOINT और SET autocommit); ये transactions नियंत्रित करते हैं।

**Q2. COMMIT और ROLLBACK में अंतर?**
COMMIT सभी बदलाव स्थायी रूप से save करता है; ROLLBACK transaction शुरू होने के बाद के सभी बदलाव रद्द करता है।

**Q3. SAVEPOINT क्या है?**
Transaction के अंदर एक नामित marker जहाँ तक आप आंशिक rollback कर सकते हैं।

**Q4. Autocommit क्या है?**
एक mode (default ON) जिसमें हर statement अपने transaction के रूप में तुरंत commit होता है।

**Q5. Implicit commit क्या है?**
DDL जैसे statements से होने वाला अपने आप commit, जिससे पहले के uncommitted बदलाव स्थायी हो जाते हैं।

## Quick recap

- TCL = COMMIT, ROLLBACK, SAVEPOINT; mnemonic "CARS" में AUTOCOMMIT भी है।
- START TRANSACTION (या BEGIN) transaction खोलता है।
- ROLLBACK TO SAVEPOINT केवल एक हिस्सा undo करता है; RELEASE marker हटाता है।
- Default autocommit = 1; START TRANSACTION इसे COMMIT/ROLLBACK तक override करता है।
- DDL (CREATE, ALTER, DROP, TRUNCATE) implicit commit करता है।
- Multi-step पैसे वाले logic को error handling के साथ transaction में रखें।
