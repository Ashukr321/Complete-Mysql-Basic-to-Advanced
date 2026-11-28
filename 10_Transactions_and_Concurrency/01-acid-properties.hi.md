# ACID Properties समझें

Transaction, SQL statements का समूह है जो एक साथ सफल या विफल होते हैं। ACID (Atomicity, Consistency, Isolation, Durability) इसे सुरक्षित बनाता है।

## Transaction क्या है?

आप UPI पर दोस्त को Rs 1000 भेजते हैं। पीछे bank दो कदम चलाता है:

1. आपके account से Rs 1000 debit।
2. दोस्त के account में Rs 1000 credit।

अगर server कदम 1 के बाद और कदम 2 से पहले crash हो जाए, तो Rs 1000 गायब। **Transaction** दोनों कदमों को एक logical unit में बाँधता है: या तो दोनों होंगे या कोई नहीं।

इस अध्याय में इस्तेमाल होने वाला sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

```sql
CREATE TABLE accounts (
  acc_id  INT PRIMARY KEY,
  holder  VARCHAR(50),
  balance DECIMAL(10,2) CHECK (balance >= 0)
) ENGINE = InnoDB;

INSERT INTO accounts VALUES (1, 'Aman', 5000), (2, 'Riya', 2000);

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

> **Note:** MySQL में केवल **InnoDB** (default) जैसे transactional engines ACID support करते हैं। MyISAM `ROLLBACK` को अनदेखा करता है।

Commands स्वयं [TCL commands](02-tcl-commands.md) में समझाए गए हैं।

## चारों गुण एक नज़र में

| गुण | एक पंक्ति में अर्थ | InnoDB mechanism |
|---|---|---|
| Atomicity | सब या कुछ नहीं | Undo log |
| Consistency | Valid state से valid state | Constraints, FKs, triggers + बाकी तीन |
| Isolation | Concurrent transactions एक-दूसरे का अधूरा काम नहीं देखते | Locks + MVCC |
| Durability | Committed data crash के बाद भी बचता है | Redo log, fsync, doublewrite buffer |

Mnemonic: **"All Correct, In Disk"**।

## Atomicity

**अर्थ:** transaction अविभाज्य है। अगर कोई भी statement विफल हो, तो अब तक के सारे बदलाव undo हो जाते हैं।

**इसके बिना क्या टूटेगा:** Aman से debit हो गया, server crash, Riya को credit कभी नहीं मिला। पैसा गायब।

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
-- यहाँ कुछ गलत होता है (app error, crash, constraint failure)
ROLLBACK;

SELECT balance FROM accounts WHERE acc_id = 1;
```

| balance |
|---|
| 4000.00 |

**InnoDB कैसे सुनिश्चित करता है:** row बदलने से पहले InnoDB **पुराना version** **undo log** में लिखता है। `ROLLBACK` पर (या crash recovery में uncommitted transactions के लिए) वह undo records दोहराकर पुरानी values वापस लाता है।

## Consistency

**अर्थ:** transaction database को एक valid state से दूसरी valid state में ले जाता है। सभी नियम (PRIMARY KEY, FOREIGN KEY, CHECK, NOT NULL, business rules) पहले और बाद में लागू रहते हैं।

**इसके बिना क्या टूटेगा:** transfer negative balance छोड़ सकता है, या bank का कुल पैसा बदल सकता है (पहले Rs 7000, बाद में Rs 6000)।

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 9000 WHERE acc_id = 1;
```

```
ERROR 3819 (HY000): Check constraint 'accounts_chk_1' is violated.
```

Statement अस्वीकार हो जाता है, इसलिए नियम `balance >= 0` सही रहता है। जाँच:

```sql
SELECT SUM(balance) AS total FROM accounts;
```

| total |
|---|
| 7000.00 |

**कैसे सुनिश्चित होता है:** कुछ database से ([constraints](../04_Constraints_and_Keys/01-constraints.md), FKs, triggers) और कुछ developer के सही transaction logic लिखने से। Atomicity, isolation और durability मिलकर इसकी रक्षा करते हैं।

> **Interview tip:** Consistency ही अकेला ACID गुण है जो DBMS और application की साझा ज़िम्मेदारी है।

## Isolation

**अर्थ:** concurrent transactions ऐसे व्यवहार करें जैसे एक के बाद एक चले हों। एक transaction को दूसरे के uncommitted बदलाव नहीं दिखने चाहिए।

**इसके बिना क्या टूटेगा:** Aman का balance 4000 है। दो ATM दोनों 4000 पढ़ते हैं, दोनों 3000 निकालते हैं, दोनों 1000 लिखते हैं। Rs 6000 निकले, केवल 3000 debit हुआ (**lost update**)। या कोई report transfer के बीच Riya का balance पढ़ लेती है (**dirty read**)।

**InnoDB कैसे सुनिश्चित करता है:**

- **Row locks** (shared और exclusive) ताकि दो writers एक ही row एक साथ न बदलें।
- **MVCC** (Multi-Version Concurrency Control): readers को undo log versions से बना consistent snapshot मिलता है, इसलिए reads, writes को block नहीं करते।
- बदले जा सकने वाले **isolation levels**; MySQL का default `REPEATABLE READ` है।

विवरण: [Isolation levels](04-isolation-levels.md) और [Deadlocks](05-deadlocks.md)।

## Durability

**अर्थ:** जब `COMMIT` सफलता लौटा दे, बदलाव स्थायी है, भले एक सेकंड बाद बिजली चली जाए।

**इसके बिना क्या टूटेगा:** app "Transfer successful" दिखाता है, server reboot होता है, और transfer गायब।

**InnoDB कैसे सुनिश्चित करता है:**

| Mechanism | भूमिका |
|---|---|
| Redo log (write-ahead log) | COMMIT लौटने से **पहले** बदलाव disk पर redo log में लिखे जाते हैं; data pages बाद में flush हो सकते हैं |
| fsync | `innodb_flush_log_at_trx_commit = 1` (default) हर commit पर redo log को disk पर लिखवाता है |
| Doublewrite buffer | Pages पहले doublewrite area में लिखे जाते हैं ताकि आधा लिखा (torn) page ठीक हो सके |
| Crash recovery | Restart पर InnoDB committed काम के लिए redo log दोहराता है और uncommitted काम को undo से rollback करता है |

```sql
SHOW VARIABLES LIKE 'innodb_flush_log_at_trx_commit';
```

| Variable_name | Value |
|---|---|
| innodb_flush_log_at_trx_commit | 1 |

> **Note:** इसे 0 या 2 करना तेज़ है पर crash पर लगभग एक सेकंड के commits खो सकते हैं। अधिक [Transaction states and log](03-transaction-states-and-log.md) में।

## हर गुण के बिना क्या टूटता है

| गायब | Bank उदाहरण में विफलता |
|---|---|
| Atomicity | Debit हो गया, credit खो गया |
| Consistency | Negative balance या कुल पैसा बदल गया |
| Isolation | दो ATM एक ही 4000 से निकालते हैं और दोनों सफल |
| Durability | "Success" दिखा, reboot के बाद data गायब |

## आम गलतियाँ

- MyISAM table पर transactions चलाना और rollback काम करने की उम्मीद रखना।
- Autocommit चालू छोड़कर मान लेना कि कई statements एक transaction हैं।
- सोचना कि consistency पूरी तरह अपने आप है; गलत application logic फिर भी data खराब करता है।
- Isolation को security समझ लेना; isolation concurrent visibility के बारे में है।
- Financial systems पर गति के लिए `innodb_flush_log_at_trx_commit=1` बंद कर देना।

## Interview questions

**Q1. Transaction क्या है?**
एक या अधिक SQL statements की logical unit of work जो पूरी execute होती है या बिल्कुल नहीं।

**Q2. ACID को उदाहरण से समझाइए।**
Bank transfer: debit और credit दोनों होते हैं (A), totals और constraints valid रहते हैं (C), concurrent transfers दखल नहीं देते (I), committed transfer crash के बाद भी बचता है (D)।

**Q3. InnoDB atomicity और durability कैसे लागू करता है?**
Atomicity undo log से; durability commit पर flush होने वाले redo log और doublewrite buffer से।

**Q4. किस ACID गुण के लिए developer ज़िम्मेदार है?**
Consistency, DBMS के constraints के साथ मिलकर।

**Q5. MVCC क्या है?**
Row के कई versions रखना ताकि readers बिना writers को block किए consistent snapshot देखें।

## Quick recap

- Transaction = all-or-nothing unit of work, जैसे bank transfer।
- Atomicity: undo log अधूरे काम को rollback करता है।
- Consistency: constraints + सही logic data को valid रखते हैं।
- Isolation: locks और MVCC concurrent अधूरा काम छिपाते हैं।
- Durability: redo log, commit पर fsync, doublewrite buffer।
- MySQL में केवल InnoDB (MyISAM नहीं) ACID देता है।
