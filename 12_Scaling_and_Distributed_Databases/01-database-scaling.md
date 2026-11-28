# Database Scaling: Vertical vs Horizontal

Database scaling means growing your database so it can handle more data, more users and more queries without slowing down or going offline.

## What is scaling and why do we need it?

Picture a small kirana shop with one shopkeeper. On a normal day he serves everyone. During Diwali the queue goes out the door. He has two choices:

- **Get stronger**: hire a faster, more experienced shopkeeper (same counter, more power). This is **vertical scaling**.
- **Get more people**: open more counters with more shopkeepers. This is **horizontal scaling**.

A database behaves the same way. A startup begins with one MySQL server. As users grow, you see:

| Symptom | What it usually means |
|---|---|
| Queries getting slower at peak hours | CPU or disk I/O is saturated |
| "Too many connections" errors | Connection limit (`max_connections`) reached |
| Disk almost full | Data volume outgrew the server |
| Replica-free single server goes down = whole app down | No redundancy |

> **Note:** Before scaling hardware, first fix slow queries and missing indexes. See [Query optimization](../11_Performance_and_Security/01-query-optimization.md) and [Indexes](../08_Database_Objects/02-indexes.md). Scaling a bad query only makes it expensive.

## Vertical scaling (scale up)

Vertical scaling means giving the **same server** more resources: more CPU cores, more RAM, faster SSD/NVMe disks.

For MySQL, more RAM is often the biggest win because InnoDB caches data and indexes in the buffer pool.

```sql
-- How big is the InnoDB buffer pool right now? (in GB)
SELECT @@innodb_buffer_pool_size / 1024 / 1024 / 1024 AS buffer_pool_gb;
```

| buffer_pool_gb |
|---|
| 0.125000000000 |

After upgrading the machine to 32 GB RAM you could raise it (MySQL 8 can resize it online):

```sql
-- Set buffer pool to 24 GB (roughly 70-75% of RAM on a dedicated DB server)
SET GLOBAL innodb_buffer_pool_size = 24 * 1024 * 1024 * 1024;
```

**Pros:** no code change, no data distribution problem, simple.
**Cons:** hardware has a ceiling, big machines are costly, and it is still a single point of failure; upgrades often need downtime.

## Horizontal scaling (scale out)

Horizontal scaling means **adding more servers** and spreading the work across them. There are two main flavours:

1. **Spread the reads**: copies of the same data on many servers (read replicas, see [Replication](02-replication.md)).
2. **Spread the data itself**: split rows across servers (sharding, see [Partitioning and sharding](03-partitioning-and-sharding.md)).

**Pros:** almost unlimited growth, better fault tolerance, commodity hardware.
**Cons:** more complex: data consistency, replication lag, cross-server joins, more ops work. See [CAP theorem](04-cap-theorem.md).

## Vertical vs horizontal scaling

| Point | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| How | Bigger machine | More machines |
| Limit | Hardware maximum | Practically none |
| Cost curve | Gets very expensive at the top | Grows roughly linearly |
| Downtime to scale | Often yes (restart/migrate) | Usually no (add nodes) |
| Single point of failure | Yes | No (if designed well) |
| App code changes | None | Often (routing reads/writes, shard key) |
| Data consistency | Easy (one copy) | Harder (many copies) |
| Example | 8 GB RAM -> 64 GB RAM server | 1 primary + 3 read replicas, or 4 shards |

> **Interview tip:** Say "scale vertically first because it is simple, then scale horizontally when you hit hardware or availability limits." That shows practical judgement.

## Read replicas

Most apps are **read-heavy** (think Flipkart: millions view products, far fewer place orders). A read replica is a copy of the primary that receives all changes and serves `SELECT` queries.

```
            writes (INSERT/UPDATE/DELETE)
   App  ───────────────────────────────►  Primary
    │                                        │ binlog
    │  reads (SELECT)                        ▼
    └──────────────────►  Replica 1   Replica 2   Replica 3
```

A replica is usually marked read-only so nobody writes to it by mistake:

```sql
-- Run on the replica
SET GLOBAL super_read_only = ON;
SELECT @@read_only, @@super_read_only;
```

| @@read_only | @@super_read_only |
|---|---|
| 1 | 1 |

> **Note:** Replicas can be a little behind the primary (replication lag). A user who just updated their profile might read old data from a replica. A common fix is "read-your-own-writes": send that user's reads to the primary for a few seconds.

## Caching layer

The fastest query is the one you never send to MySQL. A cache like **Redis** or **Memcached** sits in front of the database and keeps hot results in memory.

The usual pattern is **cache-aside**:

1. App looks for `product:101` in Redis.
2. Hit: return it (microseconds).
3. Miss: run the SQL, store the result in Redis with a TTL (e.g. 5 minutes), return it.
4. On update: write to MySQL, then delete the cache key.

```sql
-- The query the cache is protecting (runs only on cache miss)
SELECT product_id, name, price FROM products WHERE product_id = 101;
```

| product_id | name | price |
|---|---|---|
| 101 | Wireless Mouse | 799.00 |

Good candidates: product pages, user profiles, config, leaderboards. Bad candidates: bank balances or anything that must be exact right now.

> **Note:** MySQL 8 removed the old built-in query cache, so caching is done in the application layer (Redis) or by ProxySQL.

## Connection pooling

Opening a MySQL connection costs time (TCP handshake, authentication, memory per thread). If every web request opens and closes its own connection, the server wastes effort and may hit `max_connections`.

A **connection pool** keeps a fixed set of open connections and lends them to requests. Examples: HikariCP (Java), mysql2 pool (Node.js), SQLAlchemy pool (Python), or a proxy such as ProxySQL.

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

> **Tip:** A bigger pool is not always faster. A pool of 10-30 connections per app instance often beats 500, because the DB spends less time context switching.

## When to scale what

| Problem you see | First thing to try |
|---|---|
| A few slow queries | EXPLAIN, add indexes, rewrite query |
| Same data read again and again | Add a cache (Redis) |
| Too many connections | Connection pooling / proxy |
| CPU or RAM maxed on all queries | Vertical scaling (bigger server, bigger buffer pool) |
| Reads overwhelm one server | Read replicas |
| Need high availability | Replicas + automatic failover (InnoDB Cluster) |
| Writes or data size exceed one server | Partitioning, then sharding |

A typical growth path: **one server -> tune queries -> bigger server -> cache + pool -> read replicas -> sharding**.

## Common mistakes

- Scaling hardware before fixing missing indexes and bad queries.
- Sending reads to replicas without handling replication lag (users see stale data).
- Caching data without an invalidation plan, so users see old prices.
- Setting `max_connections` very high instead of using a pool.
- Jumping to sharding too early; it adds huge complexity that most apps never need.
- Thinking replicas help with write load; every replica still applies every write.

## Interview questions

**Q1. What is the difference between vertical and horizontal scaling?**
Vertical adds more CPU/RAM/disk to one server; horizontal adds more servers and spreads load or data across them.

**Q2. Which one would you choose first and why?**
Vertical, because it needs no code change and keeps one consistent copy. Move to horizontal when you hit hardware cost or availability limits.

**Q3. Do read replicas help with a write-heavy workload?**
No. Every write still goes to the primary and is replayed on each replica. For write scaling you need sharding.

**Q4. Why use connection pooling?**
Creating connections is expensive; a pool reuses a fixed number of open connections, cutting latency and protecting `max_connections`.

**Q5. What is cache-aside?**
The app reads from the cache first; on a miss it reads the database and fills the cache; on writes it updates the DB and invalidates the cache key.

## Quick recap

- Scaling = handling more data, users and queries.
- Vertical = bigger machine; simple but limited and a single point of failure.
- Horizontal = more machines; scalable and fault tolerant but complex.
- Read replicas scale reads, not writes; watch out for replication lag.
- A cache (Redis) removes repeated reads; connection pools reuse connections.
- Always optimize queries and indexes before buying hardware.
- Sharding is the last step, for when writes or data no longer fit one server.
