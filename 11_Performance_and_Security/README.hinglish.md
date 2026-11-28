# Performance aur Security

Seekho MySQL queries ko fast kaise banayein aur database ko attacks, galtiyon aur data loss se kaise bachayein.

## Aap kya seekhoge

Slow ya insecure database ek production incident hai jo hone ka intezaar kar raha hai. Is section mein aap seekhoge slow queries dhundhna aur fix karna, SQL injection rokna, har user ko sirf utna access dena jitna zaroori hai, aur data ka backup lena taaki hamesha recover kar sako. Yeh topics lagbhag har backend interview mein aate hain.

## Topics

| # | Topic | Kya cover karta hai |
|---|---|---|
| 1 | [Query optimization](01-query-optimization.md) | EXPLAIN, indexing strategy, sargable WHERE, pagination, slow query log, N+1 |
| 2 | [SQL injection](02-sql-injection.md) | Injection attacks kaise kaam karte hain aur prepared statements unhe kaise rokte hain |
| 3 | [Users and privileges](03-users-and-privileges.md) | DCL: CREATE USER, GRANT, REVOKE, roles, least privilege |
| 4 | [Database security and backup](04-database-security-and-backup.md) | Encryption, auditing, mysqldump, point-in-time recovery |

> **Tip:** Query optimization se pehle [Indexes](../08_Database_Objects/02-indexes.md) padho, aur users and privileges se pehle [SQL command types](../02_SQL_Basics/02-sql-command-types.md).
