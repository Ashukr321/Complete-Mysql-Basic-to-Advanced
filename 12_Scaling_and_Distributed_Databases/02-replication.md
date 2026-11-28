# Database Replication in MySQL

Replication keeps live copies of a database on other servers by shipping every change from a source server to one or more replica servers.

## What is replication and why do we need it?

Think of a school principal who keeps the original attendance register. Every evening a clerk copies the day's entries into duplicate registers kept in two other offices. If the original is lost in a fire, a copy still exists. Teachers who only want to *look up* attendance can use the copies, so the principal's office is not crowded.

That is replication: one **source** (the original) and one or more **replicas** (the copies) that keep receiving changes.

Why companies replicate:

| Goal | How replication helps |
|---|---|
| High availability | If the source dies, promote a replica and keep serving |
| Read scaling | Send `SELECT` traffic to replicas (see [Database scaling](01-database-scaling.md)) |
| Backups without load | Take backups from a replica, not the busy source |
| Analytics / reporting | Heavy reports run on a replica without slowing the app |
| Geo distribution | Keep a replica near users in another region |

> **Note:** Replication is **not** a backup. If someone runs `DELETE FROM orders;` on the source, the replica happily deletes everything too. You still need real backups.

## Master–slave (source–replica) architecture

The classic setup is **master–slave**. MySQL 8 uses the newer words **source** and **replica**; interviewers may use either.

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

Rules of the setup:

- Only the source accepts writes.
- Replicas apply the same changes in the same order.
- Replicas are usually set `super_read_only = ON`.

## How MySQL replication works (step by step)

Three logs/threads do the work:

| Piece | Lives on | Job |
|---|---|---|
| **Binary log (binlog)** | Source | Records every data change as events |
| **Binlog dump thread** | Source | Sends binlog events to each connected replica |
| **I/O thread** (receiver) | Replica | Receives events and writes them to the relay log |
| **Relay log** | Replica | Local queue of events waiting to be applied |
| **SQL thread** (applier) | Replica | Reads relay log and executes the changes |

Flow for one `UPDATE`:

```
Source:  UPDATE commits ──► written to binlog
                                  │ (dump thread sends)
Replica: I/O thread receives ──► relay log ──► SQL thread applies ──► data updated
```

Binlog format can be `ROW` (default in MySQL 8, logs the changed rows), `STATEMENT` (logs the SQL text) or `MIXED`. `ROW` is safest because functions like `NOW()` or `UUID()` give the same result on replicas.

### Setting up a basic replica (MySQL 8.0.23+ syntax)

On the source, create a user that replicas log in with:

```sql
-- On the SOURCE
CREATE USER 'repl'@'10.0.0.%' IDENTIFIED BY 'StrongPass#1';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'10.0.0.%';
SHOW BINARY LOG STATUS;   -- MySQL 8.2+; older 8.0 uses SHOW MASTER STATUS
```

| File | Position | Binlog_Do_DB | Binlog_Ignore_DB | Executed_Gtid_Set |
|---|---|---|---|---|
| binlog.000003 | 1547 | | | 3e11fa47-...:1-120 |

On the replica, point it at the source and start (GTID-based, the modern way):

```sql
-- On the REPLICA
CHANGE REPLICATION SOURCE TO
  SOURCE_HOST = '10.0.0.10',
  SOURCE_USER = 'repl',
  SOURCE_PASSWORD = 'StrongPass#1',
  SOURCE_AUTO_POSITION = 1,
  GET_SOURCE_PUBLIC_KEY = 1;

START REPLICA;
SHOW REPLICA STATUS\G
```

Important fields from the output:

| Field | Value | Meaning |
|---|---|---|
| Replica_IO_Running | Yes | I/O thread is receiving events |
| Replica_SQL_Running | Yes | SQL thread is applying events |
| Seconds_Behind_Source | 0 | Replication lag in seconds |
| Last_Error | | Empty means healthy |

> **Note:** Both `server_id` values must be different and `gtid_mode=ON`, `enforce_gtid_consistency=ON` must be set in `my.cnf` on both servers for GTID replication. Older syntax was `CHANGE MASTER TO` / `START SLAVE` / `SHOW SLAVE STATUS`.

## Asynchronous vs semi-synchronous vs synchronous

The big question is: **when does the source tell the client "committed"?**

| Type | Source says "OK" when... | Data loss risk if source crashes | Write latency | MySQL example |
|---|---|---|---|---|
| Asynchronous | It wrote its own binlog; replicas catch up later | Yes, recent transactions may be lost | Lowest | Default MySQL replication |
| Semi-synchronous | At least one replica has **received** the event (written to relay log) | Very low | Slightly higher (one network round trip) | `rpl_semi_sync_source` plugin |
| Synchronous | All (or a majority of) nodes have agreed / committed | None (for committed data) | Highest | Group Replication (virtually synchronous), NDB Cluster |

Analogy: async = you post a letter and walk away; semi-sync = you wait until the post office stamps it as received; sync = you wait until every recipient signs for it.

```sql
-- Enable semi-sync on the source (MySQL 8.0.26+ plugin names)
INSTALL PLUGIN rpl_semi_sync_source SONAME 'semisync_source.so';
SET GLOBAL rpl_semi_sync_source_enabled = 1;
SHOW STATUS LIKE 'Rpl_semi_sync_source_status';
```

| Variable_name | Value |
|---|---|
| Rpl_semi_sync_source_status | ON |

> **Note:** If no replica acknowledges within `rpl_semi_sync_source_timeout` (default 10 s), semi-sync silently falls back to async.

## Replication lag

**Replication lag** is the delay between a change committing on the source and becoming visible on a replica. You see it in `Seconds_Behind_Source`.

Common causes and fixes:

| Cause | Fix |
|---|---|
| Huge single transaction (e.g. updating 10 million rows) | Break into small batches |
| Replica hardware weaker than source | Match hardware |
| Single-threaded applier | Use multi-threaded replica: `replica_parallel_workers` (default 4 in 8.0.27+) |
| Long-running reports on replica locking rows | Move to a dedicated reporting replica |
| Network latency across regions | Accept lag or use local replicas |

Effect on the app: a user places an order, the page reloads from a replica, and the order "is missing". Fix by reading from the source right after a write, or by checking that the replica has applied the GTID (`WAIT_FOR_EXECUTED_GTID_SET`).

## Master–master replication

In **master–master** (multi-source / active-active), two servers replicate to each other and both accept writes.

```
   SOURCE A  ◄──────────────►  SOURCE B
   (writes)    both directions   (writes)
```

Benefits: either server can take writes, quick failover.
Risks: **write conflicts** (same row updated on both at once), duplicate auto-increment keys. Common mitigations:

```sql
-- Server A gives odd ids, Server B gives even ids
SET GLOBAL auto_increment_increment = 2;
SET GLOBAL auto_increment_offset = 1;   -- on B use 2
```

> **Tip:** In practice many teams run master–master but **write to only one side at a time** (active-passive) to avoid conflicts.

## Clustering and replica sets (InnoDB Cluster, Group Replication)

A **cluster** (or replica set, as MongoDB calls it) is a group of database servers that act as one system, with automatic failover.

- **Group Replication**: a MySQL plugin where servers form a group and use a consensus protocol (Paxos-based). A transaction commits only when a majority agrees, so it is virtually synchronous. Runs in **single-primary** (default, one writer) or **multi-primary** mode. Needs at least 3 nodes to survive one failure.
- **InnoDB Cluster**: the full package = Group Replication + **MySQL Router** (sends app traffic to the right node) + **MySQL Shell** (admin tool). If the primary dies, the group elects a new one and Router redirects traffic automatically.
- **InnoDB ReplicaSet**: simpler, async replication managed by MySQL Shell; manual failover.

```sql
-- Check members of a Group Replication group
SELECT MEMBER_HOST, MEMBER_STATE, MEMBER_ROLE
FROM performance_schema.replication_group_members;
```

| MEMBER_HOST | MEMBER_STATE | MEMBER_ROLE |
|---|---|---|
| db1 | ONLINE | PRIMARY |
| db2 | ONLINE | SECONDARY |
| db3 | ONLINE | SECONDARY |

## Common mistakes

- Treating a replica as a backup; mistakes replicate too.
- Writing to a replica by accident because `super_read_only` was not set.
- Using `STATEMENT` binlog format with non-deterministic functions, causing replicas to drift.
- Ignoring `Seconds_Behind_Source` until users complain about missing data.
- Running Group Replication with 2 nodes; losing one loses majority.
- Same `server_id` on source and replica, which breaks replication.

## Interview questions

**Q1. How does MySQL replication work?**
The source writes changes to the binary log; the replica's I/O thread copies events into its relay log; the SQL thread replays them on the replica.

**Q2. Difference between asynchronous and semi-synchronous replication?**
Async commits without waiting for any replica; semi-sync waits until at least one replica confirms it received the event, reducing data loss.

**Q3. What is replication lag and how do you reduce it?**
Delay before replicas show a change. Reduce with smaller transactions, parallel applier threads, better replica hardware and less load on replicas.

**Q4. What is the risk of master–master replication?**
Write conflicts and duplicate keys when both nodes update the same data; usually mitigated with offset auto-increment or writing to one node only.

**Q5. What is InnoDB Cluster?**
MySQL's high-availability solution combining Group Replication, MySQL Router and MySQL Shell with automatic primary election and failover.

**Q6. Is replication a replacement for backups?**
No. Deletes and corruption are replicated too; you still need backups and binlogs for point-in-time recovery.

## Quick recap

- Replication = copying changes from a source to replicas for availability, read scaling and backups.
- Flow: binlog on source -> I/O thread -> relay log -> SQL thread on replica.
- Async is fastest but can lose data; semi-sync waits for one replica; synchronous waits for agreement.
- Monitor `Seconds_Behind_Source` to track replication lag.
- Master–master allows writes on both sides but risks conflicts.
- InnoDB Cluster = Group Replication + Router + Shell, with automatic failover.
- Replication is not a backup.
