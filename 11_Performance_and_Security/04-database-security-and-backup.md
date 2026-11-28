# Database Security and Backup

Protect a MySQL database with authentication, encryption, auditing and network rules, and keep it recoverable with backups and point-in-time recovery.

## What and why

Think of a jewellery shop. Security is the lock, the CCTV, the guard and the safe. Backup is the insurance: if a fire still happens, you can rebuild. You need **both** — a perfect lock does not help if the shop floods, and insurance does not stop a thief.

| Security protects against | Backup protects against |
|---|---|
| Hackers, data leaks, SQL injection | Accidental `DELETE` / `DROP TABLE` |
| Insiders reading data they should not | Disk failure, corrupted data files |
| Sniffing passwords on the network | Ransomware, bad deployments, region outage |

## Part 1: Security best practices

### 1. Strong authentication

- Use a strong authentication plugin. MySQL 8 default is `caching_sha2_password`.
- Enforce password rules with the `validate_password` component.
- Remove anonymous users and the test database (`mysql_secure_installation` does this).
- Never allow remote `root` login.

```sql
-- Turn on password strength checks
INSTALL COMPONENT 'file://component_validate_password';
SET GLOBAL validate_password.policy = 'STRONG';
SET GLOBAL validate_password.length = 12;

-- Find anonymous or remote root accounts that should not exist
SELECT user, host, plugin FROM mysql.user
WHERE user = '' OR (user = 'root' AND host <> 'localhost');
```

| user | host | plugin |
|---|---|---|
| (empty set) | | |

An empty result is what you want. Users and grants in detail: [users and privileges](03-users-and-privileges.md).

### 2. Encryption in transit (SSL/TLS)

Without TLS, queries and results travel as plain text — anyone on the network can read them. MySQL 8 enables TLS by default; you can force it per user or server-wide.

```sql
-- Force this account to always use an encrypted connection
ALTER USER 'shop_app'@'10.0.0.%' REQUIRE SSL;

-- Check whether the current session is encrypted
SHOW SESSION STATUS LIKE 'Ssl_cipher';
```

| Variable_name | Value |
|---|---|
| Ssl_cipher | TLS_AES_256_GCM_SHA384 |

Server-wide: set `require_secure_transport = ON` in `my.cnf`.

### 3. Encryption at rest

If someone steals the disk or a backup file, data should still be unreadable.

- **InnoDB tablespace encryption**: needs a keyring component, then `ALTER TABLE ... ENCRYPTION = 'Y'`.
- Encrypt binary logs and redo/undo logs too (`binlog_encryption = ON`).
- Encrypt backup files and store keys separately.
- For very sensitive columns (Aadhaar, card data) also hash or encrypt at application level.

```sql
-- After a keyring is configured
ALTER TABLE customers ENCRYPTION = 'Y';
```

> **Note:** Passwords of your app's users should be **hashed** (bcrypt/argon2) by the app, never stored encrypted or plain.

### 4. Auditing and monitoring

Keep a record of who did what: logins, failed logins, GRANTs, DDL. Options: MySQL Enterprise Audit, Percona/MariaDB audit plugins, or cloud audit logs. Alert on unusual activity like many failed logins.

### 5. Patching

Keep MySQL and the OS updated; security fixes come in minor releases. Subscribe to release notes.

### 6. Network restrictions

- Do not expose port 3306 to the internet. Keep the DB in a private subnet.
- Firewall / security group: allow only app servers and a bastion host.
- Use `bind-address` to listen only on the private interface.
- Restrict the host part of accounts (`'shop_app'@'10.0.0.%'`).

### 7. Secrets management

- Never hard-code DB passwords in source code or commit them to Git.
- Use environment variables or a secret manager (AWS Secrets Manager, Vault).
- Rotate passwords; use separate credentials per environment.

### Security checklist

| Area | Do this |
|---|---|
| Authentication | Strong passwords, no anonymous/remote root |
| Authorization | Least privilege, roles |
| In transit | TLS required |
| At rest | Tablespace + binlog + backup encryption |
| App layer | Prepared statements against [SQL injection](02-sql-injection.md) |
| Audit | Log logins and privilege/DDL changes |
| Network | Private subnet, firewall, no public 3306 |
| Secrets | Secret manager, rotation |

## Part 2: Backup and recovery

### Backup types

| Type | What it is | Tool | Pros | Cons |
|---|---|---|---|---|
| Logical | SQL statements (`CREATE`, `INSERT`) | `mysqldump`, `mysqlpump`, MySQL Shell dump | Portable, readable, per table | Slow for big DBs, slow restore |
| Physical | Copy of raw data files | Percona XtraBackup, MySQL Enterprise Backup, disk snapshots | Fast backup and restore | Same MySQL version/OS, all-or-nothing |

| Type | What it is | Restore needs |
|---|---|---|
| Full | Everything, every time | Just the full backup |
| Incremental | Changes since the **last backup** (any type) | Full + every incremental in order |
| Differential | Changes since the **last full** | Full + latest differential |

> **Tip:** Hot backup = taken while the DB is running. With InnoDB, `mysqldump --single-transaction` gives a consistent hot logical backup without locking tables.

### mysqldump commands

These run in the shell (terminal), not inside the MySQL prompt.

```sql
-- Shell commands (run in terminal):

-- Back up one database (consistent, includes procedures, triggers, events)
-- mysqldump -u root -p --single-transaction --routines --triggers --events shop > shop_backup.sql

-- Back up only some tables
-- mysqldump -u root -p shop orders customers > shop_orders.sql

-- Structure only, no data
-- mysqldump -u root -p --no-data shop > shop_schema.sql

-- All databases, compressed
-- mysqldump -u root -p --all-databases --single-transaction | gzip > all_2026-11-28.sql.gz
```

### Restore

```sql
-- Shell: restore into an existing (possibly empty) database
-- mysql -u root -p shop < shop_backup.sql

-- Or from inside the mysql client
CREATE DATABASE IF NOT EXISTS shop_restore;
USE shop_restore;
SOURCE /backups/shop_backup.sql;

SELECT COUNT(*) AS orders_restored FROM orders;
```

| orders_restored |
|---|
| 15230 |

> **Note:** A backup you never tested is not a backup. Regularly restore to a test server and check row counts.

### Point-in-time recovery (PITR) with binary logs

The **binary log (binlog)** records every change (INSERT/UPDATE/DELETE/DDL) in order. Full backup + binlogs = you can rebuild the database to **any moment**.

Story: nightly backup at 02:00. At 15:42 someone runs `DROP TABLE orders;`.

```
02:00 full backup ---- binlog events ---- 15:41:59 last good ---- 15:42 DROP TABLE
         |  restore this  |   replay binlog up to here   |    skip this
```

```sql
-- 1. Check binlog is on and find the files
SHOW VARIABLES LIKE 'log_bin';
SHOW BINARY LOGS;
```

| Variable_name | Value |
|---|---|
| log_bin | ON |

| Log_name | File_size | Encrypted |
|---|---|---|
| binlog.000041 | 52428800 | No |
| binlog.000042 | 18350112 | No |

```sql
-- 2. Find the exact position of the bad statement
SHOW BINLOG EVENTS IN 'binlog.000042' LIMIT 5;

-- 3. Shell: restore the 02:00 full backup
-- mysql -u root -p shop < shop_full_0200.sql

-- 4. Shell: replay changes from the backup time up to just before the DROP
-- mysqlbinlog --start-datetime="2026-11-28 02:00:00" --stop-datetime="2026-11-28 15:41:59" binlog.000041 binlog.000042 | mysql -u root -p
```

> **Tip:** Use `--stop-position` instead of a datetime for exact precision, and take the full backup with `--source-data=2` (older: `--master-data`) so it records the binlog position where it ended.

Binlogs are also the base of [replication](../12_Scaling_and_Distributed_Databases/02-replication.md).

### Backup strategy (3-2-1 rule)

- **3** copies of data, on **2** different media, **1** off-site (other region / cloud).
- Example: weekly full physical backup, daily incremental, binlogs streamed continuously, retention 30 days, monthly restore drill.

### mysqlimport and LOAD DATA INFILE (bulk load)

For CSV files, these are much faster than many INSERTs.

```sql
-- Load a CSV into the products table
LOAD DATA INFILE '/var/lib/mysql-files/products.csv'
INTO TABLE products
FIELDS TERMINATED BY ',' ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(product_id, name, price);
```

| Result |
|---|
| Query OK, 500 rows affected. Records: 500 Deleted: 0 Skipped: 0 Warnings: 0 |

- The server can read only from the `secure_file_priv` directory; `LOCAL` reads from the client but must be enabled (`local_infile`) and has security risks.
- `mysqlimport` is the shell wrapper: `mysqlimport -u root -p --fields-terminated-by=, --ignore-lines=1 shop /var/lib/mysql-files/products.csv` (table name = file name).
- Reverse: `SELECT ... INTO OUTFILE '/var/lib/mysql-files/x.csv'` exports to CSV.

## Common mistakes

- Taking backups but never testing a restore.
- Keeping backups on the same server/disk as the database.
- Running `mysqldump` without `--single-transaction` on a busy InnoDB DB (locks or inconsistent data).
- Forgetting `--routines --triggers` so procedures disappear after restore.
- Binary logging off or binlogs purged too early, so PITR is impossible.
- DB port open to the internet; passwords committed to Git.
- Unencrypted backup files containing customer data.

## Interview questions

**Q1. Logical vs physical backup?**
Logical backup stores SQL statements (portable, slow, e.g. mysqldump). Physical backup copies data files (fast, version-dependent, e.g. XtraBackup).

**Q2. Full vs incremental vs differential?**
Full copies everything; incremental copies changes since the last backup; differential copies changes since the last full backup.

**Q3. How do you recover a table dropped by mistake at 3 PM?**
Restore the last full backup, then replay binary logs with `mysqlbinlog` up to just before the DROP (point-in-time recovery).

**Q4. What is the binary log used for?**
Point-in-time recovery and replication; it records all data-changing events in order.

**Q5. How do you secure data in transit and at rest?**
In transit: TLS (`REQUIRE SSL`, `require_secure_transport`). At rest: InnoDB tablespace, binlog and backup encryption with a keyring.

**Q6. Why use --single-transaction with mysqldump?**
It takes a consistent snapshot of InnoDB tables without locking them, so the app keeps working during the backup.

## Quick recap

- Security = authentication, least privilege, TLS in transit, encryption at rest, auditing, patching, private network, secret manager.
- Logical backups (mysqldump) are portable; physical backups (XtraBackup, snapshots) are fast.
- Full, incremental, differential differ in what changed-data they copy and what restore needs.
- `mysqldump --single-transaction --routines --triggers` to back up; `mysql db < file.sql` or `SOURCE` to restore.
- Full backup + binary logs = point-in-time recovery with `mysqlbinlog`.
- Follow 3-2-1 and test restores regularly.
- `LOAD DATA INFILE` / `mysqlimport` bulk-load CSV fast.
