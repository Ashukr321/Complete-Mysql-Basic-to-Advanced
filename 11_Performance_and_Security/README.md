# Performance and Security

Learn how to make MySQL queries fast and keep your database safe from attacks, mistakes and data loss.

## What you will learn

A database that is slow or insecure is a production incident waiting to happen. This section teaches you to find and fix slow queries, stop SQL injection, give every user only the access they need, and back up data so you can always recover. These topics come up in almost every backend interview.

## Topics

| # | Topic | What it covers |
|---|---|---|
| 1 | [Query optimization](01-query-optimization.md) | EXPLAIN, indexing strategy, sargable WHERE, pagination, slow query log, N+1 |
| 2 | [SQL injection](02-sql-injection.md) | How injection attacks work and how prepared statements stop them |
| 3 | [Users and privileges](03-users-and-privileges.md) | DCL: CREATE USER, GRANT, REVOKE, roles, least privilege |
| 4 | [Database security and backup](04-database-security-and-backup.md) | Encryption, auditing, mysqldump, point-in-time recovery |

> **Tip:** Read [Indexes](../08_Database_Objects/02-indexes.md) before query optimization, and [SQL command types](../02_SQL_Basics/02-sql-command-types.md) before users and privileges.
