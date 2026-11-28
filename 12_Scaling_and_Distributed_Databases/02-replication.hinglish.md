# MySQL mein Database Replication

Replication database ki live copies doosre servers par rakhta hai, har change ko source server se ek ya zyada replica servers tak bhej kar.

## Replication kya hai aur kyun chahiye?

Ek school principal socho jiske paas original attendance register hai. Har shaam ek clerk us din ki entries do aur offices mein rakhe duplicate registers mein copy karta hai. Agar original aag mein jal jaaye, toh copy phir bhi bachi rehti hai. Jo teachers sirf attendance *dekhna* chahte hain woh copies use kar sakte hain, isliye principal ke office mein bheed nahi hoti.

Yahi replication hai: ek **source** (original) aur ek ya zyada **replicas** (copies) jo lagatar changes receive karti rehti hain.

Companies replicate kyun karti hain:

| Goal | Replication kaise help karta hai |
|---|---|
| High availability | Source mar jaaye toh replica ko promote karo aur serve karte raho |
| Read scaling | `SELECT` traffic replicas par bhejo (dekho [Database scaling](01-database-scaling.md)) |
| Bina load ke backup | Busy source ki jagah replica se backup lo |
| Analytics / reporting | Heavy reports replica par chalao, app slow nahi hogi |
| Geo distribution | Doosre region ke users ke paas replica rakho |

> **Note:** Replication backup **nahi** hai. Agar kisi ne source par `DELETE FROM orders;` chala diya, toh replica bhi khushi-khushi sab delete kar degi. Asli backup phir bhi chahiye.

## Master–slave (source–replica) architecture

Classic setup hai **master–slave**. MySQL 8 naye words **source** aur **replica** use karta hai; interviewer dono mein se koi bhi bol sakta hai.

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

Setup ke rules:

- Sirf source writes accept karta hai.
- Replicas wahi changes usi order mein apply karti hain.
- Replicas par aam taur par `super_read_only = ON` hota hai.

## MySQL replication kaise kaam karta hai (step by step)

Teen logs/threads kaam karte hain:

| Piece | Kahan rehta hai | Kaam |
|---|---|---|
| **Binary log (binlog)** | Source | Har data change ko events ki tarah record karta hai |
| **Binlog dump thread** | Source | Binlog events har connected replica ko bhejta hai |
| **I/O thread** (receiver) | Replica | Events receive karke relay log mein likhta hai |
| **Relay log** | Replica | Apply hone ka wait kar rahe events ki local queue |
| **SQL thread** (applier) | Replica | Relay log padh kar changes execute karta hai |

Ek `UPDATE` ka flow:

```
Source:  UPDATE commits ──► written to binlog
                                  │ (dump thread sends)
Replica: I/O thread receives ──► relay log ──► SQL thread applies ──► data updated
```

Binlog format `ROW` (MySQL 8 mein default, changed rows log karta hai), `STATEMENT` (SQL text log karta hai) ya `MIXED` ho sakta hai. `ROW` sabse safe hai kyunki `NOW()` ya `UUID()` jaise functions replicas par bhi same result dete hain.

### Basic replica setup (MySQL 8.0.23+ syntax)

Source par ek user banao jisse replicas login karengi:

```sql
-- SOURCE par
CREATE USER 'repl'@'10.0.0.%' IDENTIFIED BY 'StrongPass#1';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'10.0.0.%';
SHOW BINARY LOG STATUS;   -- MySQL 8.2+; purane 8.0 mein SHOW MASTER STATUS
```

| File | Position | Binlog_Do_DB | Binlog_Ignore_DB | Executed_Gtid_Set |
|---|---|---|---|---|
| binlog.000003 | 1547 | | | 3e11fa47-...:1-120 |

Replica par, use source ki taraf point karo aur start karo (GTID-based, modern tareeka):

```sql
-- REPLICA par
CHANGE REPLICATION SOURCE TO
  SOURCE_HOST = '10.0.0.10',
  SOURCE_USER = 'repl',
  SOURCE_PASSWORD = 'StrongPass#1',
  SOURCE_AUTO_POSITION = 1,
  GET_SOURCE_PUBLIC_KEY = 1;

START REPLICA;
SHOW REPLICA STATUS\G
```

Output ke important fields:

| Field | Value | Matlab |
|---|---|---|
| Replica_IO_Running | Yes | I/O thread events receive kar raha hai |
| Replica_SQL_Running | Yes | SQL thread events apply kar raha hai |
| Seconds_Behind_Source | 0 | Seconds mein replication lag |
| Last_Error | | Khaali matlab sab theek |

> **Note:** Dono servers ka `server_id` alag hona chahiye, aur GTID replication ke liye dono ke `my.cnf` mein `gtid_mode=ON`, `enforce_gtid_consistency=ON` set hona chahiye. Purana syntax tha `CHANGE MASTER TO` / `START SLAVE` / `SHOW SLAVE STATUS`.

## Asynchronous vs semi-synchronous vs synchronous

Bada sawaal: **source client ko "committed" kab bolta hai?**

| Type | Source "OK" kab bolta hai... | Source crash par data loss risk | Write latency | MySQL example |
|---|---|---|---|---|
| Asynchronous | Apna binlog likhte hi; replicas baad mein catch up karti hain | Haan, recent transactions kho sakte hain | Sabse kam | Default MySQL replication |
| Semi-synchronous | Kam se kam ek replica ne event **receive** kar liya (relay log mein likh diya) | Bahut kam | Thoda zyada (ek network round trip) | `rpl_semi_sync_source` plugin |
| Synchronous | Saare (ya majority) nodes agree / commit kar chuke | Nahi (committed data ke liye) | Sabse zyada | Group Replication (virtually synchronous), NDB Cluster |

Analogy: async = letter post karke chal diye; semi-sync = post office ki "received" stamp lagne tak ruke; sync = har receiver ke sign karne tak ruke.

```sql
-- Source par semi-sync enable karo (MySQL 8.0.26+ plugin names)
INSTALL PLUGIN rpl_semi_sync_source SONAME 'semisync_source.so';
SET GLOBAL rpl_semi_sync_source_enabled = 1;
SHOW STATUS LIKE 'Rpl_semi_sync_source_status';
```

| Variable_name | Value |
|---|---|
| Rpl_semi_sync_source_status | ON |

> **Note:** Agar `rpl_semi_sync_source_timeout` (default 10 s) ke andar koi replica acknowledge nahi karti, toh semi-sync chupchaap async par wapas aa jaata hai.

## Replication lag

**Replication lag** woh delay hai jo source par change commit hone aur replica par dikhne ke beech hota hai. Yeh `Seconds_Behind_Source` mein dikhta hai.

Common causes aur fixes:

| Cause | Fix |
|---|---|
| Ek bahut bada transaction (jaise 1 crore rows update) | Chhote batches mein todo |
| Replica ka hardware source se kamzor | Hardware match karo |
| Single-threaded applier | Multi-threaded replica: `replica_parallel_workers` (8.0.27+ mein default 4) |
| Replica par lambi reports rows lock kar rahi hain | Alag reporting replica par le jao |
| Regions ke beech network latency | Lag accept karo ya local replicas rakho |

App par asar: user order karta hai, page replica se reload hota hai aur order "gayab" dikhta hai. Fix: write ke turant baad source se padho, ya check karo ki replica ne GTID apply kar liya hai (`WAIT_FOR_EXECUTED_GTID_SET`).

## Master–master replication

**Master–master** (multi-source / active-active) mein do servers ek doosre ko replicate karte hain aur dono writes accept karte hain.

```
   SOURCE A  ◄──────────────►  SOURCE B
   (writes)    both directions   (writes)
```

Fayde: koi bhi server writes le sakta hai, jaldi failover.
Risks: **write conflicts** (same row dono par ek saath update), duplicate auto-increment keys. Common bachav:

```sql
-- Server A odd ids dega, Server B even ids dega
SET GLOBAL auto_increment_increment = 2;
SET GLOBAL auto_increment_offset = 1;   -- B par 2 use karo
```

> **Tip:** Practice mein kai teams master–master chalati hain par conflicts se bachne ke liye **ek time par sirf ek side par write** karti hain (active-passive).

## Clustering aur replica sets (InnoDB Cluster, Group Replication)

**Cluster** (ya replica set, jaise MongoDB bolta hai) database servers ka ek group hai jo ek system ki tarah kaam karta hai, automatic failover ke saath.

- **Group Replication**: MySQL plugin jismein servers ek group banate hain aur consensus protocol (Paxos-based) use karte hain. Transaction tabhi commit hota hai jab majority agree kare, isliye yeh virtually synchronous hai. **Single-primary** (default, ek writer) ya **multi-primary** mode mein chalta hai. Ek failure jhelne ke liye kam se kam 3 nodes chahiye.
- **InnoDB Cluster**: poora package = Group Replication + **MySQL Router** (app traffic sahi node par bhejta hai) + **MySQL Shell** (admin tool). Primary mar jaaye toh group naya primary chunta hai aur Router traffic automatically redirect kar deta hai.
- **InnoDB ReplicaSet**: simple, MySQL Shell se managed async replication; manual failover.

```sql
-- Group Replication group ke members check karo
SELECT MEMBER_HOST, MEMBER_STATE, MEMBER_ROLE
FROM performance_schema.replication_group_members;
```

| MEMBER_HOST | MEMBER_STATE | MEMBER_ROLE |
|---|---|---|
| db1 | ONLINE | PRIMARY |
| db2 | ONLINE | SECONDARY |
| db3 | ONLINE | SECONDARY |

## Common mistakes

- Replica ko backup samajhna; galtiyan bhi replicate hoti hain.
- `super_read_only` set na karne se galti se replica par write ho jaana.
- Non-deterministic functions ke saath `STATEMENT` binlog format use karna, jisse replicas ka data alag ho jaata hai.
- Users ke missing data ki complaint aane tak `Seconds_Behind_Source` ignore karna.
- 2 nodes ke saath Group Replication chalana; ek gaya toh majority gayi.
- Source aur replica ka same `server_id`, jisse replication toot jaata hai.

## Interview questions

**Q1. MySQL replication kaise kaam karta hai?**
Source changes binary log mein likhta hai; replica ka I/O thread events relay log mein copy karta hai; SQL thread unhe replica par replay karta hai.

**Q2. Asynchronous aur semi-synchronous replication mein fark?**
Async kisi replica ka wait kiye bina commit karta hai; semi-sync tab tak rukta hai jab tak kam se kam ek replica confirm na kare ki event mil gaya, jisse data loss kam hota hai.

**Q3. Replication lag kya hai aur kaise kam karein?**
Replicas par change dikhne mein delay. Chhote transactions, parallel applier threads, achha replica hardware aur replicas par kam load se kam karo.

**Q4. Master–master replication ka risk kya hai?**
Dono nodes same data update karein toh write conflicts aur duplicate keys; aam taur par offset auto-increment ya sirf ek node par write karke bachte hain.

**Q5. InnoDB Cluster kya hai?**
MySQL ka high-availability solution jo Group Replication, MySQL Router aur MySQL Shell ko jodta hai, automatic primary election aur failover ke saath.

**Q6. Kya replication backup ka replacement hai?**
Nahi. Deletes aur corruption bhi replicate hote hain; point-in-time recovery ke liye backups aur binlogs chahiye.

## Quick recap

- Replication = source se replicas tak changes copy karna, availability, read scaling aur backups ke liye.
- Flow: source par binlog -> I/O thread -> relay log -> replica par SQL thread.
- Async sabse fast par data kho sakta hai; semi-sync ek replica ka wait karta hai; synchronous agreement ka wait karta hai.
- Replication lag track karne ke liye `Seconds_Behind_Source` monitor karo.
- Master–master dono taraf writes allow karta hai par conflicts ka risk hai.
- InnoDB Cluster = Group Replication + Router + Shell, automatic failover ke saath.
- Replication backup nahi hai.
