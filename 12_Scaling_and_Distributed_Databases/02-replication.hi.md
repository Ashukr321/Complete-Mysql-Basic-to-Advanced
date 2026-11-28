# MySQL में Database Replication

Replication किसी database की live copies दूसरे servers पर रखता है, हर बदलाव को source server से एक या ज़्यादा replica servers तक भेजकर।

## Replication क्या है और क्यों ज़रूरी है?

एक school principal सोचिए जिसके पास मूल attendance register है। हर शाम एक clerk उस दिन की entries दो और दफ़्तरों में रखे duplicate registers में उतारता है। अगर मूल register आग में जल जाए, तो copy फिर भी बची रहती है। जो teachers सिर्फ़ attendance *देखना* चाहते हैं, वे copies इस्तेमाल कर सकते हैं, इसलिए principal के दफ़्तर में भीड़ नहीं होती।

यही replication है: एक **source** (मूल) और एक या ज़्यादा **replicas** (copies) जो लगातार बदलाव प्राप्त करती रहती हैं।

Companies replicate क्यों करती हैं:

| लक्ष्य | Replication कैसे मदद करता है |
|---|---|
| High availability | Source बंद हो जाए तो replica को promote करो और सेवा जारी रखो |
| Read scaling | `SELECT` traffic replicas पर भेजो (देखें [Database scaling](01-database-scaling.md)) |
| बिना load के backup | व्यस्त source की जगह replica से backup लो |
| Analytics / reporting | भारी reports replica पर चलाओ, app धीमी नहीं होगी |
| Geo distribution | दूसरे region के users के पास replica रखो |

> **Note:** Replication backup **नहीं** है। अगर किसी ने source पर `DELETE FROM orders;` चला दिया, तो replica भी ख़ुशी-ख़ुशी सब delete कर देगी। असली backup फिर भी चाहिए।

## Master–slave (source–replica) architecture

क्लासिक setup है **master–slave**। MySQL 8 नए शब्द **source** और **replica** इस्तेमाल करता है; interviewer इनमें से कोई भी बोल सकता है।

```
                 ┌──────────────┐
  writes ──────► │   SOURCE     │  (accepts INSERT / UPDATE / DELETE)
                 │  (master)    │
                 └──────┬───────┘
                        │ binary log events
         ┌──────────────┼──────────────┐
         ▼              ▼              ▼
   ┌──────────┐   ┌──────────┐   ┌──────────┐
   │ REPLICA 1│   │ REPLICA 2│   │ REPLICA 3│   (read-only, serve SELECT)
   └──────────┘   └──────────┘   └──────────┘
```

Setup के नियम:

- सिर्फ़ source writes स्वीकार करता है।
- Replicas वही बदलाव उसी क्रम में लागू करती हैं।
- Replicas पर आम तौर पर `super_read_only = ON` होता है।

## MySQL replication कैसे काम करता है (क़दम दर क़दम)

तीन logs/threads काम करते हैं:

| हिस्सा | कहाँ रहता है | काम |
|---|---|---|
| **Binary log (binlog)** | Source | हर data बदलाव को events के रूप में दर्ज करता है |
| **Binlog dump thread** | Source | Binlog events हर जुड़ी replica को भेजता है |
| **I/O thread** (receiver) | Replica | Events प्राप्त करके relay log में लिखता है |
| **Relay log** | Replica | लागू होने का इंतज़ार कर रहे events की local queue |
| **SQL thread** (applier) | Replica | Relay log पढ़कर बदलाव execute करता है |

एक `UPDATE` का flow:

```
Source:  UPDATE commits ──► written to binlog
                                  │ (dump thread sends)
Replica: I/O thread receives ──► relay log ──► SQL thread applies ──► data updated
```

Binlog format `ROW` (MySQL 8 में default, बदली हुई rows दर्ज करता है), `STATEMENT` (SQL text दर्ज करता है) या `MIXED` हो सकता है। `ROW` सबसे सुरक्षित है क्योंकि `NOW()` या `UUID()` जैसे functions replicas पर भी वही result देते हैं।

### Basic replica setup (MySQL 8.0.23+ syntax)

Source पर एक user बनाएँ जिससे replicas login करेंगी:

```sql
-- SOURCE पर
CREATE USER 'repl'@'10.0.0.%' IDENTIFIED BY 'StrongPass#1';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'10.0.0.%';
SHOW BINARY LOG STATUS;   -- MySQL 8.2+; पुराने 8.0 में SHOW MASTER STATUS
```

| File | Position | Binlog_Do_DB | Binlog_Ignore_DB | Executed_Gtid_Set |
|---|---|---|---|---|
| binlog.000003 | 1547 | | | 3e11fa47-...:1-120 |

Replica पर, उसे source की ओर point करें और शुरू करें (GTID-based, आधुनिक तरीक़ा):

```sql
-- REPLICA पर
CHANGE REPLICATION SOURCE TO
  SOURCE_HOST = '10.0.0.10',
  SOURCE_USER = 'repl',
  SOURCE_PASSWORD = 'StrongPass#1',
  SOURCE_AUTO_POSITION = 1,
  GET_SOURCE_PUBLIC_KEY = 1;

START REPLICA;
SHOW REPLICA STATUS\G
```

Output के महत्वपूर्ण fields:

| Field | Value | मतलब |
|---|---|---|
| Replica_IO_Running | Yes | I/O thread events प्राप्त कर रहा है |
| Replica_SQL_Running | Yes | SQL thread events लागू कर रहा है |
| Seconds_Behind_Source | 0 | Seconds में replication lag |
| Last_Error | | ख़ाली मतलब सब ठीक |

> **Note:** दोनों servers का `server_id` अलग होना चाहिए, और GTID replication के लिए दोनों के `my.cnf` में `gtid_mode=ON`, `enforce_gtid_consistency=ON` set होना चाहिए। पुराना syntax था `CHANGE MASTER TO` / `START SLAVE` / `SHOW SLAVE STATUS`।

## Asynchronous बनाम semi-synchronous बनाम synchronous

बड़ा सवाल: **source client को "committed" कब बताता है?**

| प्रकार | Source "OK" कब कहता है... | Source crash पर data loss का जोखिम | Write latency | MySQL उदाहरण |
|---|---|---|---|---|
| Asynchronous | अपना binlog लिखते ही; replicas बाद में बराबरी पर आती हैं | हाँ, हाल के transactions खो सकते हैं | सबसे कम | Default MySQL replication |
| Semi-synchronous | कम से कम एक replica ने event **प्राप्त** कर लिया (relay log में लिख दिया) | बहुत कम | थोड़ा ज़्यादा (एक network round trip) | `rpl_semi_sync_source` plugin |
| Synchronous | सभी (या बहुमत) nodes सहमत / commit कर चुके | नहीं (committed data के लिए) | सबसे ज़्यादा | Group Replication (virtually synchronous), NDB Cluster |

उदाहरण: async = चिट्ठी post करके चल दिए; semi-sync = post office की "received" मुहर लगने तक रुके; sync = हर पाने वाले के हस्ताक्षर होने तक रुके।

```sql
-- Source पर semi-sync चालू करें (MySQL 8.0.26+ plugin names)
INSTALL PLUGIN rpl_semi_sync_source SONAME 'semisync_source.so';
SET GLOBAL rpl_semi_sync_source_enabled = 1;
SHOW STATUS LIKE 'Rpl_semi_sync_source_status';
```

| Variable_name | Value |
|---|---|
| Rpl_semi_sync_source_status | ON |

> **Note:** अगर `rpl_semi_sync_source_timeout` (default 10 s) के अंदर कोई replica पुष्टि नहीं करती, तो semi-sync चुपचाप async पर लौट आता है।

## Replication lag

**Replication lag** वह देरी है जो source पर बदलाव commit होने और replica पर दिखने के बीच होती है। यह `Seconds_Behind_Source` में दिखती है।

आम कारण और समाधान:

| कारण | समाधान |
|---|---|
| एक बहुत बड़ा transaction (जैसे 1 करोड़ rows update) | छोटे batches में तोड़ें |
| Replica का hardware source से कमज़ोर | Hardware बराबर करें |
| Single-threaded applier | Multi-threaded replica: `replica_parallel_workers` (8.0.27+ में default 4) |
| Replica पर लंबी reports rows lock कर रही हैं | अलग reporting replica पर ले जाएँ |
| Regions के बीच network latency | Lag स्वीकार करें या local replicas रखें |

App पर असर: user order करता है, page replica से reload होता है और order "ग़ायब" दिखता है। समाधान: write के तुरंत बाद source से पढ़ें, या जाँचें कि replica ने GTID लागू कर लिया है (`WAIT_FOR_EXECUTED_GTID_SET`)।

## Master–master replication

**Master–master** (multi-source / active-active) में दो servers एक-दूसरे को replicate करते हैं और दोनों writes स्वीकार करते हैं।

```
   SOURCE A  ◄──────────────►  SOURCE B
   (writes)    both directions   (writes)
```

फ़ायदे: कोई भी server writes ले सकता है, जल्दी failover।
जोखिम: **write conflicts** (एक ही row दोनों पर एक साथ update), duplicate auto-increment keys। आम बचाव:

```sql
-- Server A विषम (odd) ids देगा, Server B सम (even) ids देगा
SET GLOBAL auto_increment_increment = 2;
SET GLOBAL auto_increment_offset = 1;   -- B पर 2 इस्तेमाल करें
```

> **Tip:** व्यवहार में कई teams master–master चलाती हैं पर conflicts से बचने के लिए **एक समय में सिर्फ़ एक तरफ़ write** करती हैं (active-passive)।

## Clustering और replica sets (InnoDB Cluster, Group Replication)

**Cluster** (या replica set, जैसा MongoDB कहता है) database servers का एक समूह है जो एक system की तरह काम करता है, automatic failover के साथ।

- **Group Replication**: MySQL plugin जिसमें servers एक group बनाते हैं और consensus protocol (Paxos-based) इस्तेमाल करते हैं। Transaction तभी commit होता है जब बहुमत सहमत हो, इसलिए यह virtually synchronous है। **Single-primary** (default, एक writer) या **multi-primary** mode में चलता है। एक failure झेलने के लिए कम से कम 3 nodes चाहिए।
- **InnoDB Cluster**: पूरा package = Group Replication + **MySQL Router** (app traffic सही node पर भेजता है) + **MySQL Shell** (admin tool)। Primary बंद हो जाए तो group नया primary चुनता है और Router traffic अपने आप मोड़ देता है।
- **InnoDB ReplicaSet**: सरल, MySQL Shell से managed async replication; manual failover।

```sql
-- Group Replication group के members जाँचें
SELECT MEMBER_HOST, MEMBER_STATE, MEMBER_ROLE
FROM performance_schema.replication_group_members;
```

| MEMBER_HOST | MEMBER_STATE | MEMBER_ROLE |
|---|---|---|
| db1 | ONLINE | PRIMARY |
| db2 | ONLINE | SECONDARY |
| db3 | ONLINE | SECONDARY |

## Common mistakes

- Replica को backup समझना; गलतियाँ भी replicate होती हैं।
- `super_read_only` set न करने से गलती से replica पर write हो जाना।
- Non-deterministic functions के साथ `STATEMENT` binlog format इस्तेमाल करना, जिससे replicas का data अलग हो जाता है।
- Users की missing data की शिकायत आने तक `Seconds_Behind_Source` को अनदेखा करना।
- 2 nodes के साथ Group Replication चलाना; एक गया तो बहुमत गया।
- Source और replica का एक ही `server_id`, जिससे replication टूट जाता है।

## Interview questions

**Q1. MySQL replication कैसे काम करता है?**
Source बदलाव binary log में लिखता है; replica का I/O thread events को relay log में copy करता है; SQL thread उन्हें replica पर दोहराता है।

**Q2. Asynchronous और semi-synchronous replication में अंतर?**
Async किसी replica का इंतज़ार किए बिना commit करता है; semi-sync तब तक रुकता है जब तक कम से कम एक replica पुष्टि न करे कि event मिल गया, जिससे data loss घटता है।

**Q3. Replication lag क्या है और कैसे घटाएँ?**
Replicas पर बदलाव दिखने में देरी। छोटे transactions, parallel applier threads, बेहतर replica hardware और replicas पर कम load से घटाएँ।

**Q4. Master–master replication का जोखिम क्या है?**
दोनों nodes एक ही data update करें तो write conflicts और duplicate keys; आम तौर पर offset auto-increment या सिर्फ़ एक node पर write करके बचते हैं।

**Q5. InnoDB Cluster क्या है?**
MySQL का high-availability समाधान जो Group Replication, MySQL Router और MySQL Shell को जोड़ता है, automatic primary election और failover के साथ।

**Q6. क्या replication backup का विकल्प है?**
नहीं। Deletes और corruption भी replicate होते हैं; point-in-time recovery के लिए backups और binlogs चाहिए।

## Quick recap

- Replication = source से replicas तक बदलाव copy करना, availability, read scaling और backups के लिए।
- Flow: source पर binlog -> I/O thread -> relay log -> replica पर SQL thread।
- Async सबसे तेज़ पर data खो सकता है; semi-sync एक replica का इंतज़ार करता है; synchronous सहमति का इंतज़ार करता है।
- Replication lag देखने के लिए `Seconds_Behind_Source` पर नज़र रखें।
- Master–master दोनों तरफ़ writes की अनुमति देता है पर conflicts का जोखिम है।
- InnoDB Cluster = Group Replication + Router + Shell, automatic failover के साथ।
- Replication backup नहीं है।
