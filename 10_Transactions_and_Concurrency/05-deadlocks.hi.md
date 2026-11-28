# MySQL में Deadlocks समझें

Deadlock तब होता है जब दो transactions एक-दूसरे के पकड़े हुए lock की प्रतीक्षा करते हैं। InnoDB इसे पहचानकर एक को error 1213 के साथ rollback करता है।

## Deadlock क्या है?

एक पतले one-lane पुल पर दो गाड़ियाँ विपरीत दिशाओं से आमने-सामने आती हैं। दोनों प्रतीक्षा करती हैं कि दूसरी पीछे हटे। कोई नहीं हिलता, हमेशा के लिए। Database में दो transactions एक-एक lock पकड़े होते हैं और दूसरे के lock की प्रतीक्षा करते हैं। कोई पूरा नहीं कर सकता, इसलिए कोई अपना lock नहीं छोड़ता।

Deadlocks उन row locks से आते हैं जो [Isolation levels](04-isolation-levels.md) में समझाए गए हैं।

Sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

## दो-session उदाहरण

Aman, Riya को पैसा भेजता है और उसी पल Riya, Aman को पैसा भेजती है।

| Time | Session A (Aman → Riya) | Session B (Riya → Aman) |
|---|---|---|
| t1 | `START TRANSACTION;` | `START TRANSACTION;` |
| t2 | `UPDATE accounts SET balance = balance - 100 WHERE acc_id = 1;` row 1 lock | |
| t3 | | `UPDATE accounts SET balance = balance - 200 WHERE acc_id = 2;` row 2 lock |
| t4 | `UPDATE accounts SET balance = balance + 100 WHERE acc_id = 2;` row 2 के लिए **प्रतीक्षा** | |
| t5 | | `UPDATE accounts SET balance = balance + 200 WHERE acc_id = 1;` row 1 के लिए **प्रतीक्षा**, cycle! |
| t6 | आगे बढ़ता है और COMMIT कर सकता है | `ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction` |

Wait-for graph:

```
   +-----------+   waits for row 2   +-----------+
   |    T_A    | ------------------> |    T_B    |
   | holds r1  | <------------------ | holds r2  |
   +-----------+   waits for row 1   +-----------+
               (cycle = deadlock)
```

## आवश्यक शर्तें (Coffman conditions)

Deadlock तभी हो सकता है जब **चारों** एक साथ लागू हों:

| शर्त | अर्थ | हमारे उदाहरण में |
|---|---|---|
| Mutual exclusion | Resource एक समय में केवल एक transaction पकड़ सकता है | Row पर X lock |
| Hold and wait | Transaction एक lock पकड़े हुए दूसरे की प्रतीक्षा करे | A row 1 पकड़े है, row 2 की प्रतीक्षा |
| No preemption | Locks ज़बरदस्ती छीने नहीं जा सकते | InnoDB, A का lock नहीं छीनेगा |
| Circular wait | Transactions का चक्र जिसमें हर एक अगले की प्रतीक्षा करे | A → B → A |

कोई भी एक शर्त तोड़ें और deadlock असंभव। Databases आमतौर पर **circular wait** पर काम करते हैं (lock ordering) या पहचानकर deadlock सुलझाते हैं।

## InnoDB deadlocks कैसे पहचानता और सुलझाता है

1. InnoDB transactions और locks का **wait-for graph** रखता है।
2. जब किसी transaction को प्रतीक्षा करनी पड़े, InnoDB चक्र जाँचता है (`innodb_deadlock_detect = ON` default)।
3. अगर चक्र है, तो वह एक **victim** चुनता है, आमतौर पर वह transaction जिसने सबसे कम rows बदलीं (undo करना सस्ता)।
4. Victim पूरा **rollback** होता है और error **1213** मिलता है। दूसरा transaction चलता रहता है।

```sql
SHOW VARIABLES LIKE 'innodb_deadlock_detect';
```

| Variable_name | Value |
|---|---|
| innodb_deadlock_detect | ON |

> **Note:** केवल आखिरी statement नहीं, पूरा victim transaction rollback होता है। आपकी application को पूरा transaction **retry** करना चाहिए।

Stored procedure में retry pattern:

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

## Deadlocks की जाँच: SHOW ENGINE INNODB STATUS

```sql
SHOW ENGINE INNODB STATUS\G
```

`LATEST DETECTED DEADLOCK` section दिखाता है (संक्षेप में):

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

| क्या पढ़ें | क्यों |
|---|---|
| दोनों SQL statements | कौन-सी queries टकराईं |
| HOLDS / WAITING FOR | कौन-से index records lock थे |
| WE ROLL BACK TRANSACTION (n) | कौन victim बना |

> **Tip:** `innodb_print_all_deadlocks = ON` set करें ताकि केवल नवीनतम नहीं, हर deadlock error log में आए।

Live lock waits ऐसे देख सकते हैं:

```sql
SELECT * FROM performance_schema.data_lock_waits;
SELECT * FROM sys.innodb_lock_waits;
```

## बचाव

| Technique | कैसे मदद करती है |
|---|---|
| एक जैसा lock क्रम | Rows हमेशा एक ही क्रम में lock करें (जैसे छोटा `acc_id` पहले); circular wait बन ही नहीं सकता |
| Transactions छोटे रखें | Locks कम समय पकड़े, कम overlap; अंदर user input या API calls नहीं |
| सही indexes | Index के बिना InnoDB scan करते हुए बहुत rows (या gaps) lock करता है; index के साथ केवल ज़रूरी rows। देखें [Indexes](../08_Database_Objects/02-indexes.md) |
| सब कुछ शुरू में lock करें | सभी ज़रूरी rows शुरुआत में `SELECT ... FOR UPDATE` करें |
| जहाँ सुरक्षित हो वहाँ कम isolation | READ COMMITTED, REPEATABLE READ से कम gap locks इस्तेमाल करता है |
| 1213 पर retry | Deadlocks पूरी तरह टाले नहीं जा सकते; उन्हें सही से संभालें |

Transfer पर एक जैसा lock क्रम:

```sql
START TRANSACTION;
-- दोनों rows lock करें, हमेशा छोटा id पहले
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

अब A और B दोनों पहले row 1 lock करने की कोशिश करते हैं; दूसरा बस प्रतीक्षा करता है, deadlock नहीं होता।

## Deadlock बनाम lock wait timeout

| बिंदु | Deadlock | Lock wait timeout |
|---|---|---|
| कारण | Transactions के बीच circular wait | एक transaction दूसरे के पकड़े lock की बहुत देर प्रतीक्षा करे (कोई चक्र नहीं) |
| पहचान | तुरंत, wait-for graph से | `innodb_lock_wait_timeout` seconds (default 50) के बाद |
| Error | 1213 (40001) Deadlock found | 1205 (HY000) Lock wait timeout exceeded |
| क्या rollback होता है | पूरा victim transaction | Default में केवल प्रतीक्षा करने वाला **statement** |
| समाधान | Lock ordering, retry | लंबा चलने वाला blocker खोजें, transactions छोटे करें |

```sql
SHOW VARIABLES LIKE 'innodb_lock_wait_timeout';
```

| Variable_name | Value |
|---|---|
| innodb_lock_wait_timeout | 50 |

> **Interview tip:** अगर timeout पर केवल statement नहीं, पूरा transaction rollback चाहिए तो `innodb_rollback_on_timeout = ON` set करें।

## आम गलतियाँ

- Error 1213 को घातक मान लेना, transaction retry न करना।
- अलग code paths में rows को अलग क्रम में update करना।
- ऐसे लंबे transactions चलाना जो user clicks या बाहरी APIs की प्रतीक्षा करें।
- UPDATE या DELETE में इस्तेमाल होने वाले WHERE/JOIN columns पर indexes न होना।
- Deadlock (चक्र) को साधारण blocking (lock wait) समझ लेना।
- छोटे lock wait timeout के बिना `innodb_deadlock_detect` बंद कर देना।

## Interview questions

**Q1. Deadlock क्या है?**
ऐसी स्थिति जहाँ दो या अधिक transactions चक्र में एक-दूसरे के locks की प्रतीक्षा करते हैं, इसलिए कोई आगे नहीं बढ़ सकता।

**Q2. चार Coffman conditions क्या हैं?**
Mutual exclusion, hold and wait, no preemption, circular wait।

**Q3. MySQL deadlocks कैसे संभालता है?**
InnoDB चक्र पहचानता है, सस्ते victim transaction को rollback करके error 1213 देता है; दूसरा चलता रहता है।

**Q4. Deadlocks कैसे रोकते हैं?**
Rows एक जैसे क्रम में lock करें, transactions छोटे रखें, सही indexes इस्तेमाल करें, और 1213 पर retry करें।

**Q5. Deadlock बनाम lock wait timeout?**
Deadlock एक चक्र है जो तुरंत पकड़ा जाता है (1213); lock wait timeout बिना चक्र की लंबी प्रतीक्षा है (50 s बाद 1205)।

## Quick recap

- Deadlock = transactions के बीच locks के लिए circular wait।
- चारों Coffman conditions चाहिए; lock ordering से circular wait तोड़ें।
- InnoDB तुरंत पहचानता है, victim को error 1213 के साथ rollback करता है।
- `SHOW ENGINE INNODB STATUS` नवीनतम deadlock दिखाता है।
- बचाव: एक जैसा lock क्रम, छोटे transactions, अच्छे indexes, retry logic।
- Lock wait timeout (1205) अलग error है: कोई चक्र नहीं, बस लंबी प्रतीक्षा।
