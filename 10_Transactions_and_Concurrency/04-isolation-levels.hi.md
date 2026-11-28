# Isolation Levels और Locking समझें

Isolation levels तय करते हैं कि एक transaction दूसरे का कितना काम देख सकता है। Dirty, non-repeatable, phantom reads, MVCC और locks सीखें।

## Isolation क्यों ज़रूरी है

BookMyShow की एक seat सोचिए और दो users एक ही पल में "Book" पर click करते हैं। अगर दोनों transactions "seat free" पढ़ें और दोनों "booked" लिखें, तो एक user को ऐसी seat का ticket मिल जाता है जो असल में उसकी नहीं। Transactions को सख्ती से एक-एक करके चलाना सुरक्षित है पर बहुत धीमा। **Isolation levels** आपको सुरक्षा और गति के बीच संतुलन चुनने देते हैं। यह [ACID](01-acid-properties.md) का "I" है।

Sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

## Concurrency की समस्याएँ

### 1. Dirty read

ऐसा data पढ़ना जो दूसरे transaction ने बदला है पर **commit नहीं** किया।

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `UPDATE accounts SET balance = 0 WHERE acc_id = 1;` | |
| t3 | | `SELECT balance FROM accounts WHERE acc_id = 1;` → **0** (dirty) |
| t4 | `ROLLBACK;` | |
| t5 | | B ने value 0 पर काम किया जो कभी असल में थी ही नहीं |

### 2. Non-repeatable read

एक transaction में वही row दो बार पढ़ने पर **अलग values** आती हैं क्योंकि बीच में दूसरे transaction ने update commit कर दिया।

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `SELECT balance ... WHERE acc_id = 1;` → 5000 | |
| t3 | | `UPDATE accounts SET balance = 4000 WHERE acc_id = 1; COMMIT;` |
| t4 | `SELECT balance ... WHERE acc_id = 1;` → **4000** | |

### 3. Phantom read

वही **range query** **नई rows** (phantoms) लौटाती है क्योंकि दूसरे transaction ने मेल खाती rows insert कर दीं।

| Time | Session A | Session B |
|---|---|---|
| t1 | `START TRANSACTION;` | |
| t2 | `SELECT COUNT(*) FROM accounts WHERE balance > 1000;` → 2 | |
| t3 | | `INSERT INTO accounts VALUES (3,'Kabir',8000); COMMIT;` |
| t4 | `SELECT COUNT(*) FROM accounts WHERE balance > 1000;` → **3** | |

### 4. Lost update

दो transactions एक ही value पढ़ते हैं, दोनों बदलते हैं, और दूसरा write पहले वाले को मिटा देता है।

| Time | Session A | Session B |
|---|---|---|
| t1 | read balance → 5000 | |
| t2 | | read balance → 5000 |
| t3 | write 5000 - 1000 = **4000** | |
| t4 | | write 5000 - 3000 = **2000** |
| t5 | अंतिम 2000; A की 1000 की निकासी खो गई | |

> **Note:** Lost update तब होता है जब app read → compute → write करता है। इसे atomic `UPDATE ... SET balance = balance - 1000` या `SELECT ... FOR UPDATE` से ठीक करें।

## चार isolation levels

| Isolation level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| READ UNCOMMITTED | संभव | संभव | संभव |
| READ COMMITTED | रोका गया | संभव | संभव |
| REPEATABLE READ (MySQL default) | रोका गया | रोका गया | SQL standard में संभव; InnoDB में ज़्यादातर रोका गया |
| SERIALIZABLE | रोका गया | रोका गया | रोका गया |

ऊँचा level = ज़्यादा सुरक्षित पर ज़्यादा locking और कम concurrency।

> **Interview tip:** InnoDB का REPEATABLE READ plain SELECTs (snapshot) और locking reads (next-key/gap locks) दोनों के लिए phantoms से बचाता है। यह SQL standard की माँग से ज़्यादा मज़बूत है।

## Level देखना और बदलना

```sql
SELECT @@transaction_isolation;
```

| @@transaction_isolation |
|---|
| REPEATABLE-READ |

```sql
-- केवल अगला transaction
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- इस session के सभी आगे के transactions
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- नए connections के लिए server-wide default (privilege चाहिए)
SET GLOBAL TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

| Scope | किस पर असर |
|---|---|
| (none) | मौजूदा session का केवल अगला transaction |
| SESSION | मौजूदा session के सभी आगे के transactions |
| GLOBAL | बदलाव के बाद बने नए sessions |

## MVCC की मूल बातें

InnoDB **Multi-Version Concurrency Control** इस्तेमाल करता है: जब row update होती है, पुराना version undo log में रखा जाता है। हर transaction एक **read view** (snapshot) से पढ़ता है।

| Level | Snapshot कब लिया जाता है |
|---|---|
| READ COMMITTED | **हर statement** के लिए नया snapshot |
| REPEATABLE READ | Transaction के **पहले read** पर एक snapshot, अंत तक वही |

परिणाम: सामान्य SELECTs writers को कभी block नहीं करते और writers सामान्य SELECTs को block नहीं करते। इन्हें **consistent non-locking reads** कहते हैं।

Repeatable read काम करते हुए:

```sql
-- Session A (REPEATABLE READ)
START TRANSACTION;
SELECT balance FROM accounts WHERE acc_id = 1;   -- 5000

-- Session B
UPDATE accounts SET balance = 4000 WHERE acc_id = 1;  -- autocommit

-- Session A फिर से
SELECT balance FROM accounts WHERE acc_id = 1;
COMMIT;
```

| balance |
|---|
| 5000.00 |

Session A को अब भी 5000 दिखता है (उसका snapshot)। COMMIT के बाद नया read 4000 दिखाता है।

## Locking reads

जब आप जो पढ़ रहे हैं उसे **update** करने वाले हैं, तो snapshot काफ़ी नहीं; आपको **नवीनतम** row और उस पर lock चाहिए।

| Statement | Lock | दूसरे क्या कर सकते हैं |
|---|---|---|
| `SELECT ... FOR SHARE` (पुराना: `LOCK IN SHARE MODE`) | Shared (S) lock | पढ़ सकते हैं, S lock भी ले सकते हैं; update नहीं |
| `SELECT ... FOR UPDATE` | Exclusive (X) lock | केवल non-locking snapshot reads; lock या update के लिए प्रतीक्षा |

```sql
START TRANSACTION;
SELECT balance FROM accounts WHERE acc_id = 1 FOR UPDATE;  -- row locked
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
COMMIT;                                                    -- lock released
```

दूसरा session वही `FOR UPDATE` चलाए तो पहले के commit तक प्रतीक्षा करता है, इसलिए lost update असंभव है।

Hot rows के लिए MySQL 8 विकल्प:

```sql
SELECT * FROM seats WHERE show_id = 7 AND status = 'free'
LIMIT 1 FOR UPDATE SKIP LOCKED;   -- जो rows दूसरे book कर रहे हैं उन्हें छोड़ें

SELECT * FROM accounts WHERE acc_id = 1 FOR UPDATE NOWAIT;  -- प्रतीक्षा के बजाय error
```

## Shared बनाम exclusive locks

| बिंदु | Shared (S) lock | Exclusive (X) lock |
|---|---|---|
| दूसरा नाम | Read lock | Write lock |
| कौन लेता है | `FOR SHARE` | `FOR UPDATE`, UPDATE, DELETE, INSERT |
| एक साथ कई? | हाँ, कई S locks एक साथ | केवल एक, साथ में कोई S lock नहीं |

Compatibility matrix:

| Held \ Requested | S | X |
|---|---|---|
| S | Granted | Wait |
| X | Wait | Wait |

## Row locks बनाम table locks

| बिंदु | Row-level lock (InnoDB) | Table-level lock |
|---|---|---|
| Granularity | अलग-अलग index records | पूरा table |
| Concurrency | ऊँची | कम |
| Overhead | ज़्यादा lock memory | बहुत कम |
| कैसे | DML और locking reads के साथ अपने आप | `LOCK TABLES`, MyISAM, कुछ DDL |

InnoDB **index records** lock करता है। अगर WHERE column पर उपयोगी index नहीं है, तो वह scan करके बहुत सारी rows lock करता है, लगभग table lock जैसा। देखें [Indexes](../08_Database_Objects/02-indexes.md)।

स्पष्ट table locks:

```sql
LOCK TABLES accounts WRITE;    -- or READ
UPDATE accounts SET balance = balance * 1.01;
UNLOCK TABLES;
```

| Mode | यह session | दूसरे sessions |
|---|---|---|
| READ | पढ़ सकता है, लिख नहीं सकता | पढ़ सकते हैं, लिख नहीं सकते |
| WRITE | पढ़ और लिख सकता है | न पढ़ सकते, न लिख सकते |

> **Note:** `LOCK TABLES` implicit commit करता है और InnoDB के साथ शायद ही चाहिए; row locks वाले transactions बेहतर हैं।

## आम गलतियाँ

- "गति के लिए" READ UNCOMMITTED इस्तेमाल करना और गलत आँकड़े दिखाना।
- `FOR UPDATE` के बिना read → compute → write करना, जिससे lost updates होते हैं।
- मानना कि transaction के अंदर plain SELECT row lock करता है; नहीं करता।
- WHERE columns पर indexes न होना, जिससे row locks बड़े range locks बन जाते हैं।
- GLOBAL isolation बदलकर मौजूदा session के बदलने की उम्मीद करना।
- धीमी API calls या user input के दौरान locks पकड़े रखना।

## Interview questions

**Q1. MySQL का default isolation level क्या है?**
REPEATABLE READ (InnoDB)।

**Q2. Non-repeatable read और phantom read में अंतर?**
Non-repeatable read: वही row, अलग value। Phantom: वही range query, नई या गायब rows।

**Q3. MVCC क्या है?**
पुराने row versions रखना ताकि हर transaction बिना writers को block किए consistent snapshot पढ़े।

**Q4. FOR UPDATE बनाम FOR SHARE?**
FOR UPDATE exclusive lock लेता है (दूसरे lock या बदलाव नहीं कर सकते); FOR SHARE shared lock लेता है (दूसरे read-lock ले सकते हैं पर बदल नहीं सकते)।

**Q5. कौन-सा isolation level सभी anomalies रोकता है?**
SERIALIZABLE; इसमें InnoDB plain SELECTs को FOR SHARE reads बना देता है।

**Q6. Lost update कैसे रोकते हैं?**
Atomic `UPDATE ... SET x = x - n`, `SELECT ... FOR UPDATE`, या version column के साथ optimistic locking।

## Quick recap

- समस्याएँ: dirty read, non-repeatable read, phantom read, lost update।
- Levels: READ UNCOMMITTED < READ COMMITTED < REPEATABLE READ < SERIALIZABLE।
- MySQL default: REPEATABLE READ, MVCC snapshots के साथ।
- `SET [SESSION|GLOBAL] TRANSACTION ISOLATION LEVEL ...` से बदलें।
- Locking reads: FOR SHARE (S lock), FOR UPDATE (X lock); MySQL 8 में SKIP LOCKED / NOWAIT।
- InnoDB index records पर row locks इस्तेमाल करता है; LOCK TABLES पूरे table lock करता है।
