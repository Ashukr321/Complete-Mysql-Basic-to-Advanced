# Transaction States और Logs समझें

Transaction, active से terminated तक states से गुज़रता है, और database crash के बाद recover करने के लिए logs, checkpoints और shadow copies इस्तेमाल करता है।

## States और logs क्यों पढ़ें?

Online train ticket booking सोचिए। आप seats चुनते हैं (active), pay पर click करते हैं (partially committed), PNR मिलता है (committed)। अगर payment विफल हो जाए, तो seats छोड़ दी जाती हैं (failed, aborted)। Railway server को इतना याद रखना पड़ता है कि बीच में crash हो जाए तो भी booking को undo या redo कर सके। वही याददाश्त **transaction log** है।

यह विषय बताता है कि [ACID](01-acid-properties.md) के atomicity और durability वाले वादे कैसे निभाए जाते हैं।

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

| State | क्या हो रहा है |
|---|---|
| Active | Statements चल रहे हैं (memory में reads/writes) |
| Partially committed | आखिरी statement हो गया; बदलाव अभी buffer में, disk पर गारंटी नहीं |
| Committed | बदलाव टिकाऊ रूप से दर्ज (redo log flush); COMMIT ने सफलता लौटाई |
| Failed | Error, crash या ROLLBACK के कारण सामान्य execution आगे नहीं चल सकता |
| Aborted | सभी बदलाव undo; database transaction से पहले वाली state में वापस |
| Terminated | Transaction system से बाहर (commit या abort के बाद) |

> **Interview tip:** **Aborted** के बाद DBMS transaction को **restart** कर सकता है (अगर विफलता logic error नहीं थी, जैसे deadlock) या **kill** कर सकता है।

### MySQL में active transactions देखना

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

हर commit पर हर बदला हुआ data page disk पर लिखना धीमा होगा (random I/O)। इसके बजाय DBMS एक छोटा, क्रमिक **log record** लिखता है जो बदलाव का वर्णन करता है।

**Write-Ahead Logging (WAL) नियम:**

1. बदलाव का log record, बदले हुए data page के लिखे जाने से **पहले** disk पर पहुँचना चाहिए।
2. Transaction तभी committed है जब उसके **सभी log records** disk पर हों।

Log record में आमतौर पर होता है:

| Field | उदाहरण |
|---|---|
| Transaction ID | T1 |
| Data item / page | accounts, acc_id = 1 |
| Old value (undo के लिए) | 5000 |
| New value (redo के लिए) | 4900 |

उदाहरण log क्रम:

```
<T1, START>
<T1, accounts.1.balance, 5000, 4900>
<T1, accounts.2.balance, 2000, 2100>
<T1, COMMIT>
```

## Undo बनाम redo

| बिंदु | Undo | Redo |
|---|---|---|
| उद्देश्य | Uncommitted बदलाव उलटना | Committed बदलाव दोबारा लगाना |
| उपयोग | Old value (before image) | New value (after image) |
| समर्थन | Atomicity, ROLLBACK, MVCC snapshots | Durability |
| किस पर लागू | जिन transactions का COMMIT record नहीं | जिन transactions का COMMIT record है |
| InnoDB storage | Undo tablespaces (undo logs) | Redo log files (`#innodb_redo`) |

```sql
SHOW VARIABLES LIKE 'innodb_redo_log_capacity';
```

| Variable_name | Value |
|---|---|
| innodb_redo_log_capacity | 104857600 |

> **Note:** `innodb_redo_log_capacity` MySQL 8.0.30 से उपलब्ध है। पुराने versions `innodb_log_file_size` और `innodb_log_files_in_group` इस्तेमाल करते हैं।

## Checkpoints

अगर log बढ़ता ही रहे, तो recovery को महीनों के records दोहराने पड़ेंगे। **Checkpoint** समय-समय पर:

1. Buffer pool से dirty (बदले हुए) pages disk पर flush करता है।
2. Log में checkpoint marker (LSN, log sequence number) दर्ज करता है।

Recovery पर DBMS को log केवल **आखिरी checkpoint से** पढ़ना होता है। InnoDB *fuzzy checkpointing* इस्तेमाल करता है: सब कुछ रोकने के बजाय background में धीरे-धीरे pages flush करता है।

```sql
SHOW ENGINE INNODB STATUS\G
```

Output का संबंधित हिस्सा (LOG section):

| Field | Value |
|---|---|
| Log sequence number | 21894523 |
| Log flushed up to | 21894523 |
| Last checkpoint at | 21890112 |

## Crash के बाद recovery

Crash के बाद MySQL restart होने पर InnoDB अपने आप crash recovery चलाता है:

| चरण | क्रिया |
|---|---|
| 1. Analysis | आखिरी checkpoint से log पढ़ें; committed और uncommitted transactions खोजें |
| 2. Redo | **सभी** logged operations दोहराएँ ताकि pages crash-समय की state तक पहुँचें (committed काम बहाल) |
| 3. Undo | जिन transactions का COMMIT record नहीं, उन्हें undo logs से rollback करें |

उदाहरण: crash के समय T1 का `<T1, COMMIT>` log में था और T2 का नहीं। Recovery **T1 को redo** और **T2 को undo** करती है।

> **Tip:** याद रखें "Redo the winners, undo the losers"।

## Shadow copy (shadow paging)

Logging का एक विकल्प, सरल systems और textbooks में इस्तेमाल होता है।

**Database pointer की अवधारणा:** disk पर एक अकेला pointer (`db_pointer`) database की मौजूदा consistent copy की ओर इशारा करता है।

```
Before commit:                       After commit:

 db_pointer ---> [ DB copy (old) ]    db_pointer --+   [ DB copy (old) ]  (deleted)
                                                   |
                 [ DB copy (new) ]                 +-> [ DB copy (new) ]
                  (T1 writes here)
```

कदम:

1. Transaction database की (या जिन pages को बदलेगा उनकी) पूरी **shadow copy** बनाता है।
2. सभी updates नई copy में जाते हैं; पुरानी copy अछूती रहती है।
3. नई copy को disk पर flush करें।
4. **Commit** = `db_pointer` को atomically नई copy पर switch करें, फिर पुरानी हटाएँ।
5. **Abort / switch से पहले crash** = बस नई copy हटा दें; pointer अब भी पुरानी, consistent copy की ओर है।

| बिंदु | Log-based recovery | Shadow copy / paging |
|---|---|---|
| Undo चाहिए? | हाँ | नहीं |
| Redo चाहिए? | हाँ | नहीं |
| लागत | छोटे क्रमिक log writes | Data/pages copy करना, fragmentation |
| Concurrency | अच्छी | कमज़ोर (आमतौर पर एक समय में एक trx) |
| कौन इस्तेमाल करता है | MySQL InnoDB, PostgreSQL, Oracle | शुरुआती systems, SQLite rollback विचार, textbooks |

## आम गलतियाँ

- कहना कि आखिरी statement चलते ही transaction committed है; वह केवल *partially committed* है।
- Undo (old value) और redo (new value) को मिला देना।
- सोचना कि COMMIT पर data pages disk पर लिखे जाते हैं; केवल redo log लिखना ज़रूरी है।
- मानना कि checkpoints सही होने के लिए ज़रूरी हैं; वे मुख्यतः तेज़ recovery के लिए हैं।
- सोचना कि InnoDB shadow paging इस्तेमाल करता है; वह redo + undo के साथ WAL इस्तेमाल करता है।

## Interview questions

**Q1. Transaction की states बताइए।**
Active, partially committed, committed, failed, aborted, terminated।

**Q2. Write-ahead logging क्या है?**
बदलाव का log record, data page से पहले और COMMIT स्वीकार होने से पहले stable storage पर लिखा जाना चाहिए।

**Q3. Undo और redo log में अंतर?**
Undo uncommitted काम rollback करने के लिए old values रखता है; redo crash के बाद committed काम दोबारा लगाने के लिए new values रखता है।

**Q4. Checkpoint क्या है?**
एक बिंदु जहाँ dirty pages flush और दर्ज होते हैं ताकि recovery log केवल वहीं से पढ़े।

**Q5. Shadow paging समझाइए।**
Updates copy में जाते हैं; commit database pointer को atomically copy पर बदल देता है; abort बस copy हटा देता है।

## Quick recap

- States: active, partially committed, committed / failed, aborted, terminated।
- WAL: पहले log, data बाद में; commit = log disk पर।
- Undo = old values (atomicity), redo = new values (durability)।
- Checkpoints recovery छोटी करते हैं; InnoDB fuzzy checkpoints इस्तेमाल करता है।
- Crash recovery: committed को redo, uncommitted को undo।
- Shadow copy: copy में लिखें, db pointer बदलकर commit।
