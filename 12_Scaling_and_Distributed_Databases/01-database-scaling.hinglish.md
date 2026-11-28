# Database Scaling: Vertical vs Horizontal

Database scaling ka matlab hai database ko itna bada aur strong banana ki woh zyada data, users aur queries bina slow ya down hue handle kar sake.

## Scaling kya hai aur kyun chahiye?

Ek chhoti kirana dukaan socho jismein ek hi dukaandaar hai. Normal din mein woh sabko serve kar leta hai. Diwali par line dukaan ke bahar tak chali jaati hai. Uske paas do options hain:

- **Zyada strong bano**: ek fast, experienced dukaandaar rakh lo (wahi counter, zyada power). Yeh hai **vertical scaling**.
- **Zyada log lao**: aur counters kholo, aur dukaandaar rakho. Yeh hai **horizontal scaling**.

Database bhi aise hi behave karta hai. Startup ek MySQL server se shuru hota hai. Users badhne par yeh dikhta hai:

| Symptom | Iska aam matlab |
|---|---|
| Peak hours mein queries slow | CPU ya disk I/O full ho gaya |
| "Too many connections" error | Connection limit (`max_connections`) cross ho gayi |
| Disk lagbhag full | Data server se bada ho gaya |
| Ek hi server down = poori app down | Koi redundancy nahi |

> **Note:** Hardware badhane se pehle slow queries aur missing indexes theek karo. Dekho [Query optimization](../11_Performance_and_Security/01-query-optimization.md) aur [Indexes](../08_Database_Objects/02-indexes.md). Kharab query ko scale karne se bas bill badhta hai.

## Vertical scaling (scale up)

Vertical scaling ka matlab hai **usi server** ko zyada resources dena: zyada CPU cores, zyada RAM, fast SSD/NVMe disk.

MySQL ke liye aksar RAM sabse bada fayda deti hai, kyunki InnoDB data aur indexes ko buffer pool mein cache karta hai.

```sql
-- How big is the InnoDB buffer pool right now? (in GB)
SELECT @@innodb_buffer_pool_size / 1024 / 1024 / 1024 AS buffer_pool_gb;
```

| buffer_pool_gb |
|---|
| 0.125000000000 |

Machine ko 32 GB RAM par upgrade karne ke baad isse badha sakte ho (MySQL 8 mein online resize hota hai):

```sql
-- Buffer pool ko 24 GB karo (dedicated DB server par RAM ka lagbhag 70-75%)
SET GLOBAL innodb_buffer_pool_size = 24 * 1024 * 1024 * 1024;
```

**Fayde:** code change nahi, data baantne ki problem nahi, simple.
**Nuksaan:** hardware ki ek limit hai, badi machines mehengi hain, aur phir bhi single point of failure hai; upgrade mein aksar downtime lagta hai.

## Horizontal scaling (scale out)

Horizontal scaling ka matlab hai **aur servers jodna** aur kaam unmein baant dena. Iske do main tareeke hain:

1. **Reads baanto**: same data ki copies kai servers par (read replicas, dekho [Replication](02-replication.md)).
2. **Data hi baant do**: rows ko alag-alag servers par split karo (sharding, dekho [Partitioning and sharding](03-partitioning-and-sharding.md)).

**Fayde:** lagbhag unlimited growth, better fault tolerance, sasta normal hardware.
**Nuksaan:** zyada complex: data consistency, replication lag, cross-server joins, zyada ops kaam. Dekho [CAP theorem](04-cap-theorem.md).

## Vertical vs horizontal scaling

| Point | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| Kaise | Badi machine | Zyada machines |
| Limit | Hardware maximum | Practically koi nahi |
| Cost | Top par bahut mehenga | Lagbhag linearly badhta hai |
| Scale karne mein downtime | Aksar haan (restart/migrate) | Aam taur par nahi (nodes add karo) |
| Single point of failure | Haan | Nahi (agar design sahi hai) |
| App code change | Nahi | Aksar (reads/writes routing, shard key) |
| Data consistency | Aasaan (ek copy) | Mushkil (kai copies) |
| Example | 8 GB RAM -> 64 GB RAM server | 1 primary + 3 read replicas, ya 4 shards |

> **Interview tip:** Bolo "pehle vertical scale karo kyunki simple hai, phir hardware ya availability limit aane par horizontal." Isse practical samajh dikhti hai.

## Read replicas

Zyadatar apps **read-heavy** hoti hain (Flipkart socho: lakhon log product dekhte hain, order bahut kam log karte hain). Read replica primary ki ek copy hai jo saare changes receive karti hai aur `SELECT` queries serve karti hai.

```
            writes (INSERT/UPDATE/DELETE)
   App  ───────────────────────────────►  Primary
    │                                        │ binlog
    │  reads (SELECT)                        ▼
    └──────────────────►  Replica 1   Replica 2   Replica 3
```

Replica ko aam taur par read-only mark karte hain taaki galti se koi usmein write na kare:

```sql
-- Replica par chalao
SET GLOBAL super_read_only = ON;
SELECT @@read_only, @@super_read_only;
```

| @@read_only | @@super_read_only |
|---|---|
| 1 | 1 |

> **Note:** Replicas primary se thoda peeche ho sakti hain (replication lag). Jis user ne abhi profile update ki, use replica se purana data dikh sakta hai. Common fix "read-your-own-writes" hai: kuch seconds tak us user ke reads primary par bhejo.

## Caching layer

Sabse fast query woh hai jo MySQL tak jaaye hi nahi. **Redis** ya **Memcached** jaisa cache database ke aage baithta hai aur hot results memory mein rakhta hai.

Common pattern hai **cache-aside**:

1. App Redis mein `product:101` dhoondhti hai.
2. Hit: wahi return karo (microseconds).
3. Miss: SQL chalao, result Redis mein TTL ke saath store karo (jaise 5 minute), return karo.
4. Update par: MySQL mein likho, phir cache key delete karo.

```sql
-- Woh query jise cache bacha raha hai (sirf cache miss par chalti hai)
SELECT product_id, name, price FROM products WHERE product_id = 101;
```

| product_id | name | price |
|---|---|---|
| 101 | Wireless Mouse | 799.00 |

Achhe candidates: product pages, user profiles, config, leaderboards. Bure candidates: bank balance ya jo bhi abhi ke abhi exact hona chahiye.

> **Note:** MySQL 8 ne purana built-in query cache hata diya hai, isliye caching application layer (Redis) ya ProxySQL mein hoti hai.

## Connection pooling

MySQL connection kholne mein time lagta hai (TCP handshake, authentication, har thread ki memory). Agar har web request apna connection khole aur band kare, toh server ki mehnat waste hoti hai aur `max_connections` hit ho sakta hai.

**Connection pool** kuch fixed open connections rakhta hai aur requests ko udhaar deta hai. Examples: HikariCP (Java), mysql2 pool (Node.js), SQLAlchemy pool (Python), ya ProxySQL jaisa proxy.

```sql
-- How close are we to the connection limit?
SHOW VARIABLES LIKE 'max_connections';
SHOW STATUS LIKE 'Threads_connected';
```

| Variable_name | Value |
|---|---|
| max_connections | 151 |

| Variable_name | Value |
|---|---|
| Threads_connected | 37 |

> **Tip:** Bada pool hamesha fast nahi hota. Har app instance ke liye 10-30 connections ka pool aksar 500 se behtar chalta hai, kyunki DB kam context switching karta hai.

## Kab kya scale karein

| Problem | Pehle yeh try karo |
|---|---|
| Kuch queries slow | EXPLAIN, indexes add karo, query rewrite karo |
| Same data baar-baar read | Cache (Redis) lagao |
| Bahut zyada connections | Connection pooling / proxy |
| Sab queries par CPU ya RAM full | Vertical scaling (bada server, bada buffer pool) |
| Ek server reads nahi sambhal pa raha | Read replicas |
| High availability chahiye | Replicas + automatic failover (InnoDB Cluster) |
| Writes ya data size ek server se bada | Partitioning, phir sharding |

Typical growth path: **ek server -> queries tune -> bada server -> cache + pool -> read replicas -> sharding**.

## Common mistakes

- Missing indexes aur kharab queries theek kiye bina hardware scale karna.
- Replication lag handle kiye bina reads replicas par bhejna (users ko stale data dikhta hai).
- Bina invalidation plan ke data cache karna, jisse users ko purane price dikhte hain.
- Pool use karne ki jagah `max_connections` bahut high set kar dena.
- Bahut jaldi sharding par kood jaana; isse bahut complexity aati hai jo zyadatar apps ko kabhi chahiye nahi hoti.
- Sochna ki replicas write load mein help karti hain; har replica phir bhi har write apply karti hai.

## Interview questions

**Q1. Vertical aur horizontal scaling mein kya fark hai?**
Vertical ek server mein zyada CPU/RAM/disk jodta hai; horizontal aur servers jodta hai aur load ya data unmein baant deta hai.

**Q2. Pehle kaunsa choose karoge aur kyun?**
Vertical, kyunki code change nahi chahiye aur ek consistent copy rehti hai. Hardware cost ya availability limit aane par horizontal par jao.

**Q3. Kya read replicas write-heavy workload mein help karti hain?**
Nahi. Har write phir bhi primary par jaata hai aur har replica par replay hota hai. Write scaling ke liye sharding chahiye.

**Q4. Connection pooling kyun use karte hain?**
Connection banana mehenga hai; pool fixed number of open connections reuse karta hai, latency kam karta hai aur `max_connections` ko bachata hai.

**Q5. Cache-aside kya hai?**
App pehle cache se padhti hai; miss par database se padh kar cache bharti hai; write par DB update karke cache key invalidate karti hai.

## Quick recap

- Scaling = zyada data, users aur queries handle karna.
- Vertical = badi machine; simple par limited aur single point of failure.
- Horizontal = zyada machines; scalable aur fault tolerant par complex.
- Read replicas reads scale karti hain, writes nahi; replication lag ka dhyan rakho.
- Cache (Redis) repeated reads hatata hai; connection pool connections reuse karta hai.
- Hardware khareedne se pehle hamesha queries aur indexes optimize karo.
- Sharding aakhri step hai, jab writes ya data ek server mein fit na ho.
