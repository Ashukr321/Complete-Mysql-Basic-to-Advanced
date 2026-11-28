# Partitioning and Sharding

Partitioning splits one big table into smaller pieces inside one server; sharding spreads data across many servers. Learn both, with MySQL syntax.

## What and why

Imagine a school register with 20 years of attendance in one giant book. Finding "March 2024" means flipping through thousands of pages. Two fixes:

- **Partitioning**: cut the book into one volume per year, still kept on the same shelf. You only open the volume you need.
- **Sharding**: the school grows so big that one shelf (one server) cannot hold all books, so volumes go to different rooms (different servers).

| | Partitioning | Sharding |
|---|---|---|
| Where data lives | One database server | Many database servers |
| Who routes queries | MySQL itself (partition pruning) | Application / proxy / middleware |
| Main goal | Faster queries and easy maintenance on huge tables | Scale writes and storage beyond one machine |

## Horizontal vs vertical partitioning

Start with an `orders` table:

| order_id | customer_id | order_date | amount | invoice_pdf (big BLOB) |
|---|---|---|---|---|
| 1 | 101 | 2023-04-10 | 500 | ... |
| 2 | 102 | 2024-07-22 | 1200 | ... |
| 3 | 101 | 2025-01-05 | 300 | ... |

- **Horizontal partitioning** splits **rows**: 2023 orders in one piece, 2024 in another. Every piece has all columns.
- **Vertical partitioning** splits **columns**: keep hot columns (`order_id, customer_id, order_date, amount`) in one table and move the rarely read `invoice_pdf` to `order_invoices(order_id, invoice_pdf)`.

| | Horizontal | Vertical |
|---|---|---|
| Splits | Rows | Columns |
| Each piece has | Same columns, fewer rows | Same rows, fewer columns |
| MySQL support | Native `PARTITION BY` | Manual: separate tables joined by key |
| Typical use | Time-series data, logs, orders | Wide tables with large/rarely used columns |

> **Note:** Sharding is horizontal partitioning done across servers.

## Partitioning in MySQL

MySQL (InnoDB) supports four main types. The rule to remember: **the partition column must be part of every unique key, including the primary key.**

### RANGE partitioning

Rows go to a partition based on a value range. Perfect for dates.

```sql
CREATE TABLE orders (
    order_id    INT NOT NULL,
    customer_id INT NOT NULL,
    order_date  DATE NOT NULL,
    amount      DECIMAL(10,2),
    PRIMARY KEY (order_id, order_date)   -- partition column must be in the PK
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

-- How many rows landed in each partition?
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

> **Note:** `TABLE_ROWS` is an estimate for InnoDB; run `ANALYZE TABLE orders` if it shows 0.

**Partition pruning**: MySQL skips partitions that cannot match.

```sql
EXPLAIN SELECT * FROM orders WHERE order_date >= '2025-01-01';
```

| id | select_type | table | partitions | type | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | orders | p2025,pmax | ALL | 2 |

Only `p2025` and `pmax` are scanned, not the whole table.

Dropping old data becomes instant instead of a slow `DELETE`:

```sql
ALTER TABLE orders DROP PARTITION p2023;   -- removes all 2023 rows at once
```

### LIST partitioning

Rows go to a partition based on a list of discrete values, e.g. region codes.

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

> **Tip:** Inserting `region_id = 9` fails with "Table has no partition for value 9". Plan every value, or use `RANGE`.

### HASH partitioning

MySQL computes `MOD(expression, N)` to spread rows evenly. Good when there is no natural range.

```sql
CREATE TABLE sessions (
    session_id INT NOT NULL PRIMARY KEY,
    user_id    INT,
    created_at DATETIME
)
PARTITION BY HASH (session_id)
PARTITIONS 4;
```

`session_id = 10` goes to partition `10 MOD 4 = 2`.

### KEY partitioning

Like HASH, but MySQL uses its own internal hash function and the column can be non-integer (e.g. `VARCHAR`). With no column list it uses the primary key.

```sql
CREATE TABLE users (
    email VARCHAR(100) NOT NULL PRIMARY KEY,
    name  VARCHAR(50)
)
PARTITION BY KEY (email)
PARTITIONS 4;
```

| Type | Decides partition by | Best for |
|---|---|---|
| RANGE | Value ranges (`LESS THAN`) | Dates, IDs growing over time |
| LIST | Exact value lists (`IN`) | Regions, categories, status codes |
| HASH | `MOD(int expression, N)` | Even spread on integer column |
| KEY | MySQL internal hash, any column type | Even spread on string/PK |

## Sharding

When one server cannot handle the writes or the data size (think Flipkart orders across India), you split rows across several independent MySQL servers.

- **Shard**: one server (or cluster) that holds a subset of the rows. Each shard has the same schema.
- **Shard key**: the column used to decide which shard a row belongs to, e.g. `customer_id`.

```
            Application / shard router
           /           |             \
   Shard 1          Shard 2         Shard 3
customer 1-1M   customer 1M-2M   customer 2M-3M
```

MySQL does not shard automatically; the routing is done by the application, a proxy (ProxySQL), or a system like Vitess.

### Sharding strategies

| Strategy | How it works | Pros | Cons |
|---|---|---|---|
| Range-based | `customer_id` 1–1M to shard 1, 1M–2M to shard 2 | Simple, range queries easy | Hotspots: new users all hit the last shard |
| Hash-based | `shard = hash(customer_id) MOD N` | Even distribution | Range queries hit all shards; changing N moves most data |
| Directory-based | A lookup table maps key to shard | Flexible, move any key anytime | Lookup table is extra hop and single point of failure |

## Consistent hashing

Problem with `hash(key) MOD N`: going from 3 to 4 shards changes the result for about 75% of keys, so almost all data must move.

**Consistent hashing** puts both servers and keys on a circular ring of hash values (say 0–359, like degrees). A key is stored on the **first server found moving clockwise** from the key's position.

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

**Add S4 at position 225**: only keys between 180 and 225 move from S3 to S4. K3 (200) moves; K1, K2, K4 stay put. Roughly `1/N` of keys move instead of almost all.

**Remove S2**: only S2's keys (K2) move to the next server clockwise (S4 or S3).

> **Tip:** Real systems place each server at many points on the ring (**virtual nodes**) so load stays balanced. Cassandra, DynamoDB and many caches use this.

## Problems with sharding

| Problem | Why it hurts | Common fix |
|---|---|---|
| Cross-shard joins | Data for one JOIN lives on different servers | Choose shard key so related data co-locates (e.g. orders sharded by `customer_id` too); denormalize |
| Cross-shard transactions | No single ACID transaction across servers | Avoid; use sagas or 2-phase commit |
| Rebalancing | Adding shards means moving data while live | Consistent hashing, directory-based mapping |
| Hotspots | One shard gets most traffic (celebrity user, latest range) | Better shard key, hash instead of range |
| Global unique IDs | `AUTO_INCREMENT` per shard collides | UUIDs, Snowflake IDs, ID ranges per shard |
| Operational cost | Backups, schema changes x N servers | Tools like Vitess |

## Partitioning vs sharding

| Point | Partitioning | Sharding |
|---|---|---|
| Scope | Single server | Multiple servers |
| Built into MySQL | Yes (`PARTITION BY`) | No (app/proxy/Vitess) |
| Scales writes beyond one machine | No | Yes |
| Joins and transactions | Work normally | Hard across shards |
| Complexity | Low | High |
| Use when | Huge table, time-based data, easy purging | One server can no longer handle load or size |

## Common mistakes

- Forgetting that the partition column must be in the primary key and every unique key.
- Expecting partitioning to speed up every query; queries without the partition column scan all partitions.
- Using foreign keys on partitioned InnoDB tables (not supported).
- Sharding too early; try indexes, caching and [read replicas](02-replication.md) first.
- Picking a shard key with low cardinality or skew (e.g. `country`), creating hotspots.
- Using `MOD N` hashing and then being surprised that adding a shard reshuffles everything.

## Interview questions

**What is the difference between partitioning and sharding?**
Partitioning splits a table into pieces on the same server; sharding splits data across multiple servers, each holding a subset of rows.

**What is a shard key and how do you choose one?**
The column that decides which shard a row goes to. Pick a high-cardinality, evenly distributed column that most queries filter on, so related data stays on one shard.

**Explain consistent hashing.**
Servers and keys are hashed onto a ring; each key belongs to the next server clockwise. Adding or removing a server moves only about 1/N of the keys.

**What partition types does MySQL support?**
RANGE, LIST, HASH and KEY (plus LINEAR variants and subpartitioning).

**What is partition pruning?**
MySQL skips partitions that cannot contain matching rows, visible in the `partitions` column of `EXPLAIN`.

**What problems does sharding introduce?**
Cross-shard joins and transactions, rebalancing, hotspots, global ID generation and higher operational cost.

## Quick recap

- Partitioning = split one table on one server; sharding = split data across servers.
- Horizontal splits rows, vertical splits columns.
- MySQL types: RANGE, LIST, HASH, KEY; partition column must be in every unique key.
- Pruning lets MySQL scan only relevant partitions; `DROP PARTITION` purges fast.
- Sharding strategies: range, hash, directory.
- Consistent hashing moves only ~1/N keys when servers change.
- Sharding pain points: cross-shard joins, rebalancing, hotspots.
- Related: [Database scaling](01-database-scaling.md), [Indexes](../08_Database_Objects/02-indexes.md), [CAP theorem](04-cap-theorem.md).
