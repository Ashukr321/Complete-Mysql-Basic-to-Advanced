# Scaling and Distributed Databases

Learn how MySQL grows beyond one server: scaling up and out, replication, partitioning, sharding and the CAP theorem.

## What you will learn

One MySQL server is enough for a college project, but apps like Flipkart, Swiggy or Paytm serve millions of users. This section explains how databases handle that growth, and the trade-offs that come with spreading data across many machines. These topics come up often in backend and system design interviews.

## Topics in this section

| # | Topic | What it covers |
|---|---|---|
| 1 | [Database scaling](01-database-scaling.md) | Vertical vs horizontal scaling, read replicas, caching, connection pooling, when to scale what |
| 2 | [Replication](02-replication.md) | Source–replica architecture, binlog/relay log, async vs semi-sync vs sync, lag, InnoDB Cluster |
| 3 | [Partitioning and sharding](03-partitioning-and-sharding.md) | MySQL RANGE/LIST/HASH/KEY partitions, sharding strategies, consistent hashing |
| 4 | [CAP theorem](04-cap-theorem.md) | Consistency, availability, partition tolerance, CP vs AP, PACELC, BASE vs ACID |

## Before you start

You should be comfortable with [Indexes](../08_Database_Objects/02-indexes.md), [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md) and [Query optimization](../11_Performance_and_Security/01-query-optimization.md). Always optimize first, scale second.
