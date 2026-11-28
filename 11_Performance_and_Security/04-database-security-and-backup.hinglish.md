# Database Security aur Backup

MySQL database ko authentication, encryption, auditing aur network rules se protect karo, aur backups aur point-in-time recovery se recoverable rakho.

## Kya aur kyun

Ek jewellery shop socho. Security matlab lock, CCTV, guard aur safe. Backup matlab insurance: agar phir bhi aag lag jaaye to dobara khada kar sako. Dono **zaroori** hain — perfect lock flood me kaam nahi aata, aur insurance chor ko nahi rokta.

| Security kisse bachati hai | Backup kisse bachata hai |
|---|---|
| Hackers, data leaks, SQL injection | Galti se `DELETE` / `DROP TABLE` |
| Insiders jo woh data padhe jo unhe nahi padhna chahiye | Disk failure, corrupt data files |
| Network par password sniffing | Ransomware, kharab deployment, region outage |

## Part 1: Security best practices

### 1. Strong authentication

- Strong authentication plugin use karo. MySQL 8 ka default `caching_sha2_password` hai.
- `validate_password` component se password rules enforce karo.
- Anonymous users aur test database hatao (`mysql_secure_installation` yeh kar deta hai).
- Remote `root` login kabhi allow mat karo.

```sql
-- Password strength checks on karo
INSTALL COMPONENT 'file://component_validate_password';
SET GLOBAL validate_password.policy = 'STRONG';
SET GLOBAL validate_password.length = 12;

-- Anonymous ya remote root accounts dhoondo jo nahi hone chahiye
SELECT user, host, plugin FROM mysql.user
WHERE user = '' OR (user = 'root' AND host <> 'localhost');
```

| user | host | plugin |
|---|---|---|
| (empty set) | | |

Empty result hi chahiye. Users aur grants detail me: [users and privileges](03-users-and-privileges.md).

### 2. Encryption in transit (SSL/TLS)

TLS ke bina queries aur results plain text me travel karte hain — network par koi bhi padh sakta hai. MySQL 8 me TLS default on hota hai; aap ise per user ya poore server par force kar sakte ho.

```sql
-- Is account ko hamesha encrypted connection use karne par majboor karo
ALTER USER 'shop_app'@'10.0.0.%' REQUIRE SSL;

-- Check karo current session encrypted hai ya nahi
SHOW SESSION STATUS LIKE 'Ssl_cipher';
```

| Variable_name | Value |
|---|---|
| Ssl_cipher | TLS_AES_256_GCM_SHA384 |

Poore server ke liye: `my.cnf` me `require_secure_transport = ON` set karo.

### 3. Encryption at rest

Agar koi disk ya backup file chura le, tab bhi data padhne layak nahi hona chahiye.

- **InnoDB tablespace encryption**: keyring component chahiye, phir `ALTER TABLE ... ENCRYPTION = 'Y'`.
- Binary logs aur redo/undo logs bhi encrypt karo (`binlog_encryption = ON`).
- Backup files encrypt karo aur keys alag jagah rakho.
- Bahut sensitive columns (Aadhaar, card data) ko application level par bhi hash ya encrypt karo.

```sql
-- Keyring configure hone ke baad
ALTER TABLE customers ENCRYPTION = 'Y';
```

> **Note:** Aapki app ke users ke passwords app ko **hash** (bcrypt/argon2) karne chahiye, kabhi encrypted ya plain store nahi.

### 4. Auditing aur monitoring

Record rakho ki kisne kya kiya: logins, failed logins, GRANTs, DDL. Options: MySQL Enterprise Audit, Percona/MariaDB audit plugins, ya cloud audit logs. Unusual activity jaise bahut saare failed logins par alert lagao.

### 5. Patching

MySQL aur OS ko updated rakho; security fixes minor releases me aate hain. Release notes follow karo.

### 6. Network restrictions

- Port 3306 internet par expose mat karo. DB ko private subnet me rakho.
- Firewall / security group: sirf app servers aur bastion host allow karo.
- `bind-address` se sirf private interface par listen karo.
- Accounts ka host part restrict karo (`'shop_app'@'10.0.0.%'`).

### 7. Secrets management

- DB passwords kabhi source code me hard-code mat karo, na Git me commit karo.
- Environment variables ya secret manager (AWS Secrets Manager, Vault) use karo.
- Passwords rotate karo; har environment ke alag credentials rakho.

### Security checklist

| Area | Yeh karo |
|---|---|
| Authentication | Strong passwords, no anonymous/remote root |
| Authorization | Least privilege, roles |
| In transit | TLS required |
| At rest | Tablespace + binlog + backup encryption |
| App layer | [SQL injection](02-sql-injection.md) ke against prepared statements |
| Audit | Logins aur privilege/DDL changes log karo |
| Network | Private subnet, firewall, public 3306 nahi |
| Secrets | Secret manager, rotation |

## Part 2: Backup aur recovery

### Backup types

| Type | Kya hai | Tool | Fayde | Nuksaan |
|---|---|---|---|---|
| Logical | SQL statements (`CREATE`, `INSERT`) | `mysqldump`, `mysqlpump`, MySQL Shell dump | Portable, readable, per table | Bade DB ke liye slow, restore slow |
| Physical | Raw data files ki copy | Percona XtraBackup, MySQL Enterprise Backup, disk snapshots | Fast backup aur restore | Same MySQL version/OS, all-or-nothing |

| Type | Kya hai | Restore me kya chahiye |
|---|---|---|
| Full | Har baar sab kuch | Sirf full backup |
| Incremental | **Last backup** (kisi bhi type ka) ke baad ke changes | Full + har incremental order me |
| Differential | **Last full** ke baad ke changes | Full + latest differential |

> **Tip:** Hot backup = DB chalte hue liya gaya backup. InnoDB ke saath `mysqldump --single-transaction` tables lock kiye bina consistent hot logical backup deta hai.

### mysqldump commands

Yeh shell (terminal) me chalte hain, MySQL prompt ke andar nahi.

```sql
-- Shell commands (terminal me chalao):

-- Ek database ka backup (consistent, procedures, triggers, events ke saath)
-- mysqldump -u root -p --single-transaction --routines --triggers --events shop > shop_backup.sql

-- Sirf kuch tables ka backup
-- mysqldump -u root -p shop orders customers > shop_orders.sql

-- Sirf structure, data nahi
-- mysqldump -u root -p --no-data shop > shop_schema.sql

-- Saare databases, compressed
-- mysqldump -u root -p --all-databases --single-transaction | gzip > all_2026-11-28.sql.gz
```

### Restore

```sql
-- Shell: existing (ya khaali) database me restore karo
-- mysql -u root -p shop < shop_backup.sql

-- Ya mysql client ke andar se
CREATE DATABASE IF NOT EXISTS shop_restore;
USE shop_restore;
SOURCE /backups/shop_backup.sql;

SELECT COUNT(*) AS orders_restored FROM orders;
```

| orders_restored |
|---|
| 15230 |

> **Note:** Jo backup kabhi test nahi kiya, woh backup nahi hai. Regularly test server par restore karo aur row counts check karo.

### Binary logs se point-in-time recovery (PITR)

**Binary log (binlog)** har change (INSERT/UPDATE/DELETE/DDL) ko order me record karta hai. Full backup + binlogs = database ko **kisi bhi moment** tak rebuild kar sakte ho.

Kahani: raat 02:00 baje nightly backup hua. 15:42 par kisi ne `DROP TABLE orders;` chala diya.

```
02:00 full backup ---- binlog events ---- 15:41:59 last good ---- 15:42 DROP TABLE
         |  restore this  |   replay binlog up to here   |    skip this
```

```sql
-- 1. Check karo binlog on hai aur files dhoondo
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
-- 2. Galat statement ki exact position dhoondo
SHOW BINLOG EVENTS IN 'binlog.000042' LIMIT 5;

-- 3. Shell: 02:00 wala full backup restore karo
-- mysql -u root -p shop < shop_full_0200.sql

-- 4. Shell: backup time se DROP ke theek pehle tak changes replay karo
-- mysqlbinlog --start-datetime="2026-11-28 02:00:00" --stop-datetime="2026-11-28 15:41:59" binlog.000041 binlog.000042 | mysql -u root -p
```

> **Tip:** Exact precision ke liye datetime ki jagah `--stop-position` use karo, aur full backup `--source-data=2` (purana: `--master-data`) ke saath lo taaki woh record kare ki backup kis binlog position par khatam hua.

Binlogs hi [replication](../12_Scaling_and_Distributed_Databases/02-replication.md) ka base bhi hain.

### Backup strategy (3-2-1 rule)

- Data ki **3** copies, **2** alag media par, **1** off-site (dusra region / cloud).
- Example: weekly full physical backup, daily incremental, binlogs continuously stream, 30 din retention, monthly restore drill.

### mysqlimport aur LOAD DATA INFILE (bulk load)

CSV files ke liye yeh bahut saare INSERTs se kaafi fast hote hain.

```sql
-- CSV ko products table me load karo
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

- Server sirf `secure_file_priv` directory se padh sakta hai; `LOCAL` client se padhta hai par enable karna padta hai (`local_infile`) aur isme security risks hain.
- `mysqlimport` iska shell wrapper hai: `mysqlimport -u root -p --fields-terminated-by=, --ignore-lines=1 shop /var/lib/mysql-files/products.csv` (table name = file name).
- Ulta: `SELECT ... INTO OUTFILE '/var/lib/mysql-files/x.csv'` CSV me export karta hai.

## Common mistakes

- Backups lena par kabhi restore test na karna.
- Backups ko database wale hi server/disk par rakhna.
- Busy InnoDB DB par `--single-transaction` ke bina `mysqldump` chalana (locks ya inconsistent data).
- `--routines --triggers` bhool jaana, restore ke baad procedures gayab.
- Binary logging off hona ya binlogs bahut jaldi purge hona, jisse PITR impossible ho jaata hai.
- DB port internet par open; passwords Git me commit.
- Customer data wali unencrypted backup files.

## Interview questions

**Q1. Logical vs physical backup?**
Logical backup SQL statements store karta hai (portable, slow, jaise mysqldump). Physical backup data files copy karta hai (fast, version-dependent, jaise XtraBackup).

**Q2. Full vs incremental vs differential?**
Full sab kuch copy karta hai; incremental last backup ke baad ke changes; differential last full backup ke baad ke changes.

**Q3. Dopahar 3 baje galti se drop hui table kaise recover karoge?**
Last full backup restore karo, phir `mysqlbinlog` se binary logs ko DROP ke theek pehle tak replay karo (point-in-time recovery).

**Q4. Binary log kis kaam aata hai?**
Point-in-time recovery aur replication; yeh saare data-changing events order me record karta hai.

**Q5. Data in transit aur at rest kaise secure karte ho?**
In transit: TLS (`REQUIRE SSL`, `require_secure_transport`). At rest: keyring ke saath InnoDB tablespace, binlog aur backup encryption.

**Q6. mysqldump ke saath --single-transaction kyun?**
Yeh InnoDB tables ka consistent snapshot bina lock kiye leta hai, to backup ke dauraan app chalti rehti hai.

## Quick recap

- Security = authentication, least privilege, TLS in transit, encryption at rest, auditing, patching, private network, secret manager.
- Logical backups (mysqldump) portable hain; physical backups (XtraBackup, snapshots) fast hain.
- Full, incremental, differential me farq hai ki kaun sa changed data copy hota hai aur restore me kya chahiye.
- Backup ke liye `mysqldump --single-transaction --routines --triggers`; restore ke liye `mysql db < file.sql` ya `SOURCE`.
- Full backup + binary logs = `mysqlbinlog` se point-in-time recovery.
- 3-2-1 follow karo aur restores regularly test karo.
- `LOAD DATA INFILE` / `mysqlimport` CSV ko fast bulk-load karte hain.
