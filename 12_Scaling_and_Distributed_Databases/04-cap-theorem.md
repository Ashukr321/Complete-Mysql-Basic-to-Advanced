# CAP Theorem

The CAP theorem says a distributed database cannot guarantee consistency and availability at the same time when the network splits.

## What and why

Picture a bank with two branches, Delhi and Mumbai, sharing one account ledger kept in sync by phone. One day the phone line goes dead. A customer walks into Mumbai and asks to withdraw money. The Mumbai clerk has two choices:

1. **Refuse** until the line is back, so the balance can't be wrong (choose **consistency**).
2. **Serve** the customer with the last known balance, risking that Delhi already paid out the same money (choose **availability**).

There is no third option while the line is down. That is the CAP theorem, stated by Eric Brewer in 2000 and proved in 2002.

It matters the moment you have more than one database node: [replication](02-replication.md), [sharding](03-partitioning-and-sharding.md), multi-region setups.

## The three letters

| Letter | Meaning | Bank example |
|---|---|---|
| **C** Consistency | Every read gets the most recent write (or an error). All nodes show the same data at the same time. | Both branches always show the same balance. |
| **A** Availability | Every request to a working node gets a non-error response, even if it may not be the latest data. | Every branch always serves customers. |
| **P** Partition tolerance | The system keeps working even when the network drops or delays messages between nodes. | Branches keep operating while the phone line is dead. |

> **Note:** "Consistency" in CAP means *linearizability* (all nodes agree on the latest value). It is not the same as the "C" in [ACID](../10_Transactions_and_Concurrency/01-acid-properties.md), which means constraints are never violated.

## What partition tolerance really means

A **network partition** is when nodes are alive but cannot talk to each other: a cable cut, a switch failure, a cloud zone losing connectivity.

```
   Node A  (Delhi)    X  network broken  X    Node B  (Mumbai)
   balance = 5000                              balance = 5000
   client writes: withdraw 3000                client reads: ?
```

In a distributed system, partitions **will** happen; you cannot opt out. So **P is not optional**. The real choice is:

> During a partition, do you give up **C** or **A**?

That is why "CA" systems really only exist on a single node (like one MySQL server), where there is no network between nodes to break.

## CP vs AP

| | CP (consistency + partition tolerance) | AP (availability + partition tolerance) |
|---|---|---|
| During a partition | Some nodes refuse requests or return errors | All nodes answer, maybe with stale data |
| Guarantees | No stale or conflicting reads | System always responds |
| After partition heals | Nothing to fix | Conflicting writes must be reconciled |
| Good for | Banking, payments, inventory counts, bookings | Social feeds, likes, product catalog, shopping cart, DNS |
| Examples | MongoDB (default, primary-only writes), HBase, etcd, ZooKeeper, MySQL InnoDB Cluster | Cassandra, DynamoDB, CouchDB, Riak |

> **Interview tip:** Always say "CAP only forces the choice **during a partition**". When the network is healthy, a good system gives you both C and A.

## Where MySQL fits

- **Single MySQL server**: no partitions between nodes, so it is consistent and available ("CA"), but it is a single point of failure.
- **MySQL with asynchronous replicas**: writes go to the source; replicas may lag. Reading from a replica can return stale data, which leans towards **AP for reads**.
- **MySQL InnoDB Cluster / Group Replication (single-primary)**: a write commits only when a majority of members agree. A minority side of a partition stops accepting writes, so it is **CP**.

Stale read on an async replica, step by step:

```sql
-- On the source (primary)
UPDATE accounts SET balance = 2000 WHERE acc_id = 1;
COMMIT;

-- On a lagging replica, a few milliseconds later
SELECT acc_id, balance FROM accounts WHERE acc_id = 1;
```

| acc_id | balance |
|---|---|
| 1 | 5000 |

The replica still shows the old balance: it stayed *available* but was not *consistent*. Checking lag on the replica:

```sql
SHOW REPLICA STATUS\G
```

| Field | Value |
|---|---|
| Replica_IO_Running | Yes |
| Replica_SQL_Running | Yes |
| Seconds_Behind_Source | 3 |

> **Tip:** For "read your own writes", send reads that must be fresh (like the balance right after a payment) to the primary.

## Examples from popular databases

| Database | CAP leaning | Why |
|---|---|---|
| MySQL / PostgreSQL (single node) | CA | One node; no inter-node partition |
| MySQL InnoDB Cluster | CP | Majority quorum; minority side stops writes |
| MongoDB | CP (by default) | Only the primary accepts writes; during election, writes pause |
| Cassandra | AP (tunable) | Any replica accepts writes; with `QUORUM` reads/writes it behaves more like CP |
| DynamoDB | AP (eventually consistent reads by default) | Strongly consistent reads are optional |
| Redis Cluster | AP-ish | Async replication can lose acknowledged writes on failover |

> **Note:** Many modern databases are **tunable**; CAP labels describe their default behaviour, not a law.

## PACELC (briefly)

CAP only talks about the partition case. PACELC adds the normal case:

> **If P**artition: choose **A** or **C**. **E**lse (normal operation): choose **L**atency or **C**onsistency.

Even without a partition, waiting for every replica to confirm a write (consistency) is slower than replying immediately (low latency).

| System | PACELC | Meaning |
|---|---|---|
| Cassandra, DynamoDB | PA/EL | Prefer availability and low latency |
| MySQL InnoDB Cluster, HBase | PC/EC | Prefer consistency always |
| MongoDB | PC/EC (default config) | Consistent primary reads |

## BASE vs ACID

AP systems usually follow **BASE** instead of strict ACID.

- **B**asically **A**vailable: the system always responds.
- **S**oft state: data may change over time even without new writes (replicas catching up).
- **E**ventual consistency: if writes stop, all replicas eventually agree.

| Point | ACID | BASE |
|---|---|---|
| Focus | Correctness | Availability and scale |
| Consistency | Strong, immediate | Eventual |
| Typical systems | MySQL, PostgreSQL, Oracle | Cassandra, DynamoDB, CouchDB |
| Scaling style | Mostly vertical, replicas | Horizontal, many nodes |
| Example use | Bank transfer, order payment | Likes count, news feed, analytics |

## Common mistakes

- Saying "pick any two of three" as if CA is a real choice for a distributed system; P is mandatory.
- Confusing CAP consistency with ACID consistency.
- Thinking a CP system is "never available"; it is only unavailable on the minority side during a partition.
- Labelling a database permanently CP or AP; many are tunable per query.
- Reading critical data from async replicas and being surprised by stale results.

## Interview questions

**What is the CAP theorem?**
In a distributed system, when a network partition happens, you must choose between consistency (latest data or error) and availability (always a response).

**What does partition tolerance mean?**
The system keeps working even if messages between nodes are lost or delayed because the network split.

**Why can't a distributed system be CA?**
Network partitions are unavoidable in distributed systems, so you must tolerate them; then only C or A can be kept during the partition.

**Is MongoDB CP or AP? Cassandra?**
MongoDB is CP by default (single primary for writes). Cassandra is AP by default with tunable consistency.

**What is PACELC?**
An extension of CAP: during a partition choose A or C; else choose latency or consistency.

**ACID vs BASE?**
ACID gives strong, immediate consistency for transactions; BASE favours availability with eventual consistency.

## Quick recap

- C = latest data everywhere, A = always a response, P = survive network splits.
- P is mandatory in distributed systems, so the real choice is C or A during a partition.
- CP: banking, inventory (MongoDB, InnoDB Cluster). AP: feeds, carts (Cassandra, DynamoDB).
- CAP consistency is not ACID consistency.
- Async MySQL replicas can serve stale reads; read critical data from the primary.
- PACELC adds latency vs consistency when there is no partition.
- BASE = Basically Available, Soft state, Eventual consistency.
