# Partitioning aur Sharding samjho

Partitioning ek badi table ko ek hi server ke andar chhote pieces mein todta hai; sharding data ko kai servers par baant deta hai. Dono ko MySQL syntax ke saath seekho.

## Kya hai aur kyun chahiye

Socho ek school register hai jismein 20 saal ki attendance ek hi giant book mein hai. "March 2024" dhoondhne ke liye hazaaron pages palatne padenge. Do solutions:

- **Partitioning**: book ko har saal ke ek volume mein kaat do, lekin sab same shelf par rakho. Sirf wahi volume kholo jo chahiye.
- **Sharding**: school itna bada ho gaya ki ek shelf (ek server) mein saari books fit nahi hoti, to volumes alag-alag rooms (alag servers) mein bhej do.

| | Partitioning | Sharding |
|---|---|---|
| Data kahan rehta hai | Ek database server | Kai database servers |
| Query ko route kaun karta hai | Khud MySQL (partition pruning) | Application / proxy / middleware |
| Main goal | Badi tables par fast queries aur easy maintenance | Ek machine se zyada writes aur storage scale karna |

## Horizontal vs vertical partitioning

Ek `orders` table se shuru karte hain:

| order_id | customer_id | order_date | amount | invoice_pdf (big BLOB) |
|---|---|---|---|---|
| 1 | 101 | 2023-04-10 | 500 | ... |
| 2 | 102 | 2024-07-22 | 1200 | ... |
| 3 | 101 | 2025-01-05 | 300 | ... |

- **Horizontal partitioning** **rows** ko todta hai: 2023 ke orders ek piece mein, 2024 ke dusre mein. Har piece mein saare columns hote hain.
- **Vertical partitioning** **columns** ko todta hai: hot columns (`order_id, customer_id, order_date, amount`) ek table mein rakho aur kabhi-kabhi padhe jaane wala `invoice_pdf` ko `order_invoices(order_id, invoice_pdf)` mein shift karo.

| | Horizontal | Vertical |
|---|---|---|
| Kya todta hai | Rows | Columns |
| Har piece mein | Same columns, kam rows | Same rows, kam columns |
| MySQL support | Native `PARTITION BY` | Manual: alag tables jo key se join hoti hain |
| Typical use | Time-series data, logs, orders | Wide tables jinmein bade/kam use hone wale columns hain |

> **Note:** Sharding basically servers ke across kiya gaya horizontal partitioning hai.

## MySQL mein partitioning

MySQL (InnoDB) chaar main types support karta hai. Yaad rakhne wala rule: **partition column har unique key ka part hona chahiye, primary key ka bhi.**

### RANGE partitioning

Rows value range ke basis par partition mein jaati hain. Dates ke liye perfect.

```sql
CREATE TABLE orders (
    order_id    INT NOT NULL,
    customer_id INT NOT NULL,
    order_date  DATE NOT NULL,
    amount      DECIMAL(10,2),
    PRIMARY KEY (order_id, order_date)   -- partition column PK mein hona zaroori hai
)
PARTITION BY RANGE (YEAR(order_date)) (
    PARTITION p2023 VALUES LESS THAN (2024),
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION pmax  VALUES LESS THAN MAXVALUE
);

INSERT INTO orders VALUES
 (1, 101, '2023-04-10', 500), (2, 102, '2024-07-22', 1200),
 (3, 101, '2025-01-05', 300), (4, 103, '2025-03-18', 800);

-- Har partition mein kitni rows gayi?
SELECT PARTITION_NAME, TABLE_ROWS
FROM INFORMATION_SCHEMA.PARTITIONS
WHERE TABLE_NAME = 'orders';
```

| PARTITION_NAME | TABLE_ROWS |
|---|---|
| p2023 | 1 |
| p2024 | 1 |
| p2025 | 2 |
| pmax | 0 |

> **Note:** InnoDB ke liye `TABLE_ROWS` ek estimate hai; agar 0 dikhe to `ANALYZE TABLE orders` chalao.

**Partition pruning**: MySQL un partitions ko skip kar deta hai jo match ho hi nahi sakte.

```sql
EXPLAIN SELECT * FROM orders WHERE order_date >= '2025-01-01';
```

| id | select_type | table | partitions | type | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | orders | p2025,pmax | ALL | 2 |

Sirf `p2025` aur `pmax` scan hote hain, poori table nahi.

Purana data hatana slow `DELETE` ki jagah instant ho jaata hai:

```sql
ALTER TABLE orders DROP PARTITION p2023;   -- 2023 ki saari rows ek saath hata deta hai
```

### LIST partitioning

Rows discrete values ki list ke basis par partition mein jaati hain, jaise region codes.

```sql
CREATE TABLE customers (
    customer_id INT NOT NULL,
    name        VARCHAR(50),
    region_id   INT NOT NULL,
    PRIMARY KEY (customer_id, region_id)
)
PARTITION BY LIST (region_id) (
    PARTITION p_north VALUES IN (1, 2, 3),
    PARTITION p_south VALUES IN (4, 5),
    PARTITION p_west  VALUES IN (6, 7)
);
```

> **Tip:** `region_id = 9` insert karoge to error aayega "Table has no partition for value 9". Har value plan karo, ya `RANGE` use karo.

### HASH partitioning

MySQL `MOD(expression, N)` calculate karke rows ko evenly spread karta hai. Jab koi natural range na ho tab achha hai.

```sql
CREATE TABLE sessions (
    session_id INT NOT NULL PRIMARY KEY,
    user_id    INT,
    created_at DATETIME
)
PARTITION BY HASH (session_id)
PARTITIONS 4;
```

`session_id = 10` partition `10 MOD 4 = 2` mein jaayega.

### KEY partitioning

HASH jaisa hi, lekin MySQL apna internal hash function use karta hai aur column non-integer (jaise `VARCHAR`) bhi ho sakta hai. Column list na do to primary key use hoti hai.

```sql
CREATE TABLE users (
    email VARCHAR(100) NOT NULL PRIMARY KEY,
    name  VARCHAR(50)
)
PARTITION BY KEY (email)
PARTITIONS 4;
```

| Type | Partition kaise decide hota hai | Best for |
|---|---|---|
| RANGE | Value ranges (`LESS THAN`) | Dates, time ke saath badhte IDs |
| LIST | Exact value lists (`IN`) | Regions, categories, status codes |
| HASH | `MOD(int expression, N)` | Integer column par even spread |
| KEY | MySQL internal hash, koi bhi column type | String/PK par even spread |

## Sharding

Jab ek server writes ya data size handle nahi kar paata (socho poore India ke Flipkart orders), tab rows ko kai independent MySQL servers mein baant dete hain.

- **Shard**: ek server (ya cluster) jo rows ka ek subset rakhta hai. Har shard ka schema same hota hai.
- **Shard key**: wo column jisse decide hota hai ki row kis shard mein jaayegi, jaise `customer_id`.

```
            Application / shard router
           /           |             \
   Shard 1          Shard 2         Shard 3
customer 1-1M   customer 1M-2M   customer 2M-3M
```

MySQL automatically shard nahi karta; routing application, proxy (ProxySQL) ya Vitess jaisa system karta hai.

### Sharding strategies

| Strategy | Kaise kaam karti hai | Pros | Cons |
|---|---|---|---|
| Range-based | `customer_id` 1–1M shard 1 mein, 1M–2M shard 2 mein | Simple, range queries easy | Hotspots: saare naye users last shard par |
| Hash-based | `shard = hash(customer_id) MOD N` | Even distribution | Range queries saare shards par jaati hain; N badla to zyada data move |
| Directory-based | Ek lookup table key ko shard se map karti hai | Flexible, koi bhi key kabhi bhi move karo | Lookup table extra hop aur single point of failure |

## Consistent hashing

`hash(key) MOD N` ki problem: 3 se 4 shards karne par lagbhag 75% keys ka result badal jaata hai, matlab almost saara data move karna padta hai.

**Consistent hashing** servers aur keys dono ko hash values ke ek circular ring (maan lo 0–359, degrees jaisa) par rakhta hai. Key ko us **pehle server par store karte hain jo key ki position se clockwise chalne par milta hai**.

```
                 0
             S1 (at 90)
   270                     90
   S3 (at 270)
                180
             S2 (at 180)

Key hashes:  K1 = 40  -> clockwise -> S1 (90)
             K2 = 120 -> clockwise -> S2 (180)
             K3 = 200 -> clockwise -> S3 (270)
             K4 = 300 -> clockwise -> wraps past 0 -> S1 (90)
```

| Key | Hash position | Server |
|---|---|---|
| K1 | 40 | S1 |
| K2 | 120 | S2 |
| K3 | 200 | S3 |
| K4 | 300 | S1 |

**S4 ko position 225 par add karo**: sirf 180 aur 225 ke beech wali keys S3 se S4 par move hongi. K3 (200) move hoti hai; K1, K2, K4 wahin rehti hain. Almost saari keys ki jagah lagbhag `1/N` keys hi move hoti hain.

**S2 hatao**: sirf S2 ki keys (K2) clockwise agle server (S4 ya S3) par chali jaati hain.

> **Tip:** Real systems har server ko ring par kai points par rakhte hain (**virtual nodes**) taaki load balanced rahe. Cassandra, DynamoDB aur kai caches yahi use karte hain.

## Sharding ki problems

| Problem | Kyun dikkat hai | Common fix |
|---|---|---|
| Cross-shard joins | Ek JOIN ka data alag servers par hai | Aisa shard key chuno ki related data saath rahe (orders bhi `customer_id` se shard karo); denormalize karo |
| Cross-shard transactions | Servers ke across ek single ACID transaction nahi | Avoid karo; sagas ya 2-phase commit |
| Rebalancing | Naye shards add karne par live data move karna | Consistent hashing, directory-based mapping |
| Hotspots | Ek shard par zyada traffic (celebrity user, latest range) | Better shard key, range ki jagah hash |
| Global unique IDs | Har shard ka `AUTO_INCREMENT` collide karta hai | UUIDs, Snowflake IDs, har shard ke liye ID ranges |
| Operational cost | Backups, schema changes x N servers | Vitess jaise tools |

## Partitioning vs sharding

| Point | Partitioning | Sharding |
|---|---|---|
| Scope | Single server | Multiple servers |
| MySQL mein built-in | Haan (`PARTITION BY`) | Nahi (app/proxy/Vitess) |
| Ek machine se aage writes scale | Nahi | Haan |
| Joins aur transactions | Normal kaam karte hain | Shards ke across mushkil |
| Complexity | Kam | Zyada |
| Kab use karein | Badi table, time-based data, easy purging | Jab ek server load ya size handle na kar paaye |

## Common mistakes

- Bhool jaana ki partition column primary key aur har unique key mein hona chahiye.
- Sochna ki partitioning har query fast kar dega; jin queries mein partition column nahi hota wo saare partitions scan karti hain.
- Partitioned InnoDB tables par foreign keys use karna (supported nahi hai).
- Bahut jaldi sharding karna; pehle indexes, caching aur [read replicas](02-replication.md) try karo.
- Low cardinality ya skewed shard key chunna (jaise `country`), jisse hotspots bante hain.
- `MOD N` hashing use karna aur phir hairan hona ki shard add karne par sab reshuffle ho gaya.

## Interview questions

**Partitioning aur sharding mein kya difference hai?**
Partitioning table ko same server par pieces mein todta hai; sharding data ko multiple servers par baant deta hai, har server rows ka ek subset rakhta hai.

**Shard key kya hai aur kaise choose karein?**
Wo column jo decide karta hai ki row kis shard mein jaayegi. High-cardinality, evenly distributed column chuno jis par zyada queries filter karti hain, taaki related data ek hi shard par rahe.

**Consistent hashing explain karo.**
Servers aur keys ek ring par hash hote hain; har key clockwise agle server ki hoti hai. Server add/remove karne par sirf lagbhag 1/N keys move hoti hain.

**MySQL kaun se partition types support karta hai?**
RANGE, LIST, HASH aur KEY (saath mein LINEAR variants aur subpartitioning).

**Partition pruning kya hai?**
MySQL un partitions ko skip karta hai jinmein matching rows ho hi nahi sakti, ye `EXPLAIN` ke `partitions` column mein dikhta hai.

**Sharding kaun si problems laata hai?**
Cross-shard joins aur transactions, rebalancing, hotspots, global ID generation aur zyada operational cost.

## Quick recap

- Partitioning = ek server par ek table ko todna; sharding = data ko servers ke across todna.
- Horizontal rows todta hai, vertical columns.
- MySQL types: RANGE, LIST, HASH, KEY; partition column har unique key mein hona chahiye.
- Pruning se MySQL sirf relevant partitions scan karta hai; `DROP PARTITION` fast purge karta hai.
- Sharding strategies: range, hash, directory.
- Consistent hashing mein servers badalne par sirf ~1/N keys move hoti hain.
- Sharding ke pain points: cross-shard joins, rebalancing, hotspots.
- Related: [Database scaling](01-database-scaling.md), [Indexes](../08_Database_Objects/02-indexes.md), [CAP theorem](04-cap-theorem.md).
