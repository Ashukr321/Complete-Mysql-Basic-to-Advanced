# Database Security और Backup

MySQL database को authentication, encryption, auditing और network नियमों से सुरक्षित करें, और backups व point-in-time recovery से recoverable रखें।

## क्या और क्यों

एक jewellery shop के बारे में सोचिए। Security यानी lock, CCTV, guard और safe। Backup यानी insurance: अगर फिर भी आग लग जाए तो दुकान दोबारा खड़ी कर सकें। दोनों **ज़रूरी** हैं — perfect lock बाढ़ में काम नहीं आता, और insurance चोर को नहीं रोकता।

| Security किससे बचाती है | Backup किससे बचाता है |
|---|---|
| Hackers, data leaks, SQL injection | गलती से `DELETE` / `DROP TABLE` |
| अंदर के लोग जो वह data पढ़ें जो उन्हें नहीं पढ़ना चाहिए | Disk failure, खराब data files |
| Network पर password की चोरी (sniffing) | Ransomware, खराब deployment, region outage |

## भाग 1: Security best practices

### 1. मज़बूत authentication

- मज़बूत authentication plugin इस्तेमाल करें। MySQL 8 का default `caching_sha2_password` है।
- `validate_password` component से password नियम लागू करें।
- Anonymous users और test database हटाएँ (`mysql_secure_installation` यह कर देता है)।
- Remote `root` login कभी allow न करें।

```sql
-- password strength checks चालू करें
INSTALL COMPONENT 'file://component_validate_password';
SET GLOBAL validate_password.policy = 'STRONG';
SET GLOBAL validate_password.length = 12;

-- ऐसे anonymous या remote root accounts खोजें जो नहीं होने चाहिए
SELECT user, host, plugin FROM mysql.user
WHERE user = '' OR (user = 'root' AND host <> 'localhost');
```

| user | host | plugin |
|---|---|---|
| (empty set) | | |

खाली result ही चाहिए। Users और grants विस्तार से: [users and privileges](03-users-and-privileges.md)।

### 2. Encryption in transit (SSL/TLS)

TLS के बिना queries और results plain text में जाते हैं — network पर कोई भी उन्हें पढ़ सकता है। MySQL 8 में TLS default रूप से चालू होता है; आप इसे हर user या पूरे server पर अनिवार्य कर सकते हैं।

```sql
-- इस account को हमेशा encrypted connection इस्तेमाल करने के लिए मजबूर करें
ALTER USER 'shop_app'@'10.0.0.%' REQUIRE SSL;

-- जाँचें कि मौजूदा session encrypted है या नहीं
SHOW SESSION STATUS LIKE 'Ssl_cipher';
```

| Variable_name | Value |
|---|---|
| Ssl_cipher | TLS_AES_256_GCM_SHA384 |

पूरे server के लिए: `my.cnf` में `require_secure_transport = ON` सेट करें।

### 3. Encryption at rest

अगर कोई disk या backup file चुरा ले, तब भी data पढ़ने लायक नहीं होना चाहिए।

- **InnoDB tablespace encryption**: keyring component चाहिए, फिर `ALTER TABLE ... ENCRYPTION = 'Y'`।
- Binary logs और redo/undo logs भी encrypt करें (`binlog_encryption = ON`)।
- Backup files encrypt करें और keys अलग जगह रखें।
- बहुत संवेदनशील columns (Aadhaar, card data) को application level पर भी hash या encrypt करें।

```sql
-- keyring configure होने के बाद
ALTER TABLE customers ENCRYPTION = 'Y';
```

> **Note:** आपकी app के users के passwords को app द्वारा **hash** (bcrypt/argon2) किया जाना चाहिए, कभी encrypted या plain रूप में store नहीं।

### 4. Auditing और monitoring

रिकॉर्ड रखें कि किसने क्या किया: logins, failed logins, GRANTs, DDL। विकल्प: MySQL Enterprise Audit, Percona/MariaDB audit plugins, या cloud audit logs। असामान्य गतिविधि, जैसे बहुत सारे failed logins, पर alert लगाएँ।

### 5. Patching

MySQL और OS को updated रखें; security fixes minor releases में आते हैं। Release notes पर नज़र रखें।

### 6. Network restrictions

- Port 3306 को internet पर expose न करें। DB को private subnet में रखें।
- Firewall / security group: सिर्फ़ app servers और bastion host को allow करें।
- `bind-address` से सिर्फ़ private interface पर listen करें।
- Accounts का host part सीमित करें (`'shop_app'@'10.0.0.%'`)।

### 7. Secrets management

- DB passwords को कभी source code में hard-code न करें, न Git में commit करें।
- Environment variables या secret manager (AWS Secrets Manager, Vault) इस्तेमाल करें।
- Passwords बदलते रहें (rotate); हर environment के अलग credentials रखें।

### Security checklist

| क्षेत्र | यह करें |
|---|---|
| Authentication | मज़बूत passwords, कोई anonymous/remote root नहीं |
| Authorization | Least privilege, roles |
| In transit | TLS अनिवार्य |
| At rest | Tablespace + binlog + backup encryption |
| App layer | [SQL injection](02-sql-injection.md) के ख़िलाफ़ prepared statements |
| Audit | Logins और privilege/DDL बदलाव log करें |
| Network | Private subnet, firewall, public 3306 नहीं |
| Secrets | Secret manager, rotation |

## भाग 2: Backup और recovery

### Backup के प्रकार

| प्रकार | क्या है | Tool | फ़ायदे | नुकसान |
|---|---|---|---|---|
| Logical | SQL statements (`CREATE`, `INSERT`) | `mysqldump`, `mysqlpump`, MySQL Shell dump | Portable, पढ़ने योग्य, per table | बड़े DB के लिए धीमा, restore धीमा |
| Physical | Raw data files की copy | Percona XtraBackup, MySQL Enterprise Backup, disk snapshots | तेज़ backup और restore | वही MySQL version/OS, सब या कुछ नहीं |

| प्रकार | क्या है | Restore में क्या चाहिए |
|---|---|---|
| Full | हर बार सब कुछ | सिर्फ़ full backup |
| Incremental | **पिछले backup** (किसी भी प्रकार का) के बाद के बदलाव | Full + हर incremental क्रम से |
| Differential | **पिछले full** के बाद के बदलाव | Full + सबसे नया differential |

> **Tip:** Hot backup = DB चलते हुए लिया गया backup। InnoDB के साथ `mysqldump --single-transaction` tables को lock किए बिना consistent hot logical backup देता है।

### mysqldump commands

ये shell (terminal) में चलते हैं, MySQL prompt के अंदर नहीं।

```sql
-- Shell commands (terminal में चलाएँ):

-- एक database का backup (consistent, procedures, triggers, events सहित)
-- mysqldump -u root -p --single-transaction --routines --triggers --events shop > shop_backup.sql

-- सिर्फ़ कुछ tables का backup
-- mysqldump -u root -p shop orders customers > shop_orders.sql

-- सिर्फ़ structure, data नहीं
-- mysqldump -u root -p --no-data shop > shop_schema.sql

-- सभी databases, compressed
-- mysqldump -u root -p --all-databases --single-transaction | gzip > all_2026-11-28.sql.gz
```

### Restore

```sql
-- Shell: मौजूदा (या खाली) database में restore करें
-- mysql -u root -p shop < shop_backup.sql

-- या mysql client के अंदर से
CREATE DATABASE IF NOT EXISTS shop_restore;
USE shop_restore;
SOURCE /backups/shop_backup.sql;

SELECT COUNT(*) AS orders_restored FROM orders;
```

| orders_restored |
|---|
| 15230 |

> **Note:** जो backup कभी test नहीं किया, वह backup नहीं है। नियमित रूप से test server पर restore करें और row counts जाँचें।

### Binary logs से point-in-time recovery (PITR)

**Binary log (binlog)** हर बदलाव (INSERT/UPDATE/DELETE/DDL) को क्रम से रिकॉर्ड करता है। Full backup + binlogs = database को **किसी भी पल** तक दोबारा बना सकते हैं।

कहानी: रात 02:00 बजे nightly backup हुआ। 15:42 पर किसी ने `DROP TABLE orders;` चला दिया।

```
02:00 full backup ---- binlog events ---- 15:41:59 last good ---- 15:42 DROP TABLE
         |  restore this  |   replay binlog up to here   |    skip this
```

```sql
-- 1. जाँचें कि binlog चालू है और files खोजें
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
-- 2. गलत statement की सटीक position खोजें
SHOW BINLOG EVENTS IN 'binlog.000042' LIMIT 5;

-- 3. Shell: 02:00 वाला full backup restore करें
-- mysql -u root -p shop < shop_full_0200.sql

-- 4. Shell: backup के समय से DROP के ठीक पहले तक के बदलाव replay करें
-- mysqlbinlog --start-datetime="2026-11-28 02:00:00" --stop-datetime="2026-11-28 15:41:59" binlog.000041 binlog.000042 | mysql -u root -p
```

> **Tip:** सटीकता के लिए datetime की जगह `--stop-position` इस्तेमाल करें, और full backup `--source-data=2` (पुराना: `--master-data`) के साथ लें ताकि वह रिकॉर्ड करे कि backup किस binlog position पर खत्म हुआ।

Binlogs ही [replication](../12_Scaling_and_Distributed_Databases/02-replication.md) का आधार भी हैं।

### Backup strategy (3-2-1 नियम)

- Data की **3** copies, **2** अलग media पर, **1** off-site (दूसरा region / cloud)।
- उदाहरण: साप्ताहिक full physical backup, रोज़ incremental, binlogs लगातार stream, 30 दिन retention, हर महीने restore drill।

### mysqlimport और LOAD DATA INFILE (bulk load)

CSV files के लिए ये बहुत सारे INSERTs से कहीं ज़्यादा तेज़ होते हैं।

```sql
-- CSV को products table में load करें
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

- Server सिर्फ़ `secure_file_priv` directory से पढ़ सकता है; `LOCAL` client से पढ़ता है, लेकिन इसे enable करना पड़ता है (`local_infile`) और इसमें security जोखिम हैं।
- `mysqlimport` इसका shell wrapper है: `mysqlimport -u root -p --fields-terminated-by=, --ignore-lines=1 shop /var/lib/mysql-files/products.csv` (table name = file name)।
- उल्टा: `SELECT ... INTO OUTFILE '/var/lib/mysql-files/x.csv'` CSV में export करता है।

## Common mistakes

- Backups लेना लेकिन कभी restore test न करना।
- Backups को database वाले ही server/disk पर रखना।
- व्यस्त InnoDB DB पर `--single-transaction` के बिना `mysqldump` चलाना (locks या inconsistent data)।
- `--routines --triggers` भूल जाना, जिससे restore के बाद procedures गायब।
- Binary logging बंद होना या binlogs बहुत जल्दी purge होना, जिससे PITR असंभव हो जाए।
- DB port internet पर खुला; passwords Git में commit।
- Customer data वाली unencrypted backup files।

## Interview questions

**Q1. Logical बनाम physical backup?**
Logical backup SQL statements store करता है (portable, धीमा, जैसे mysqldump)। Physical backup data files copy करता है (तेज़, version पर निर्भर, जैसे XtraBackup)।

**Q2. Full बनाम incremental बनाम differential?**
Full सब कुछ copy करता है; incremental पिछले backup के बाद के बदलाव; differential पिछले full backup के बाद के बदलाव।

**Q3. दोपहर 3 बजे गलती से drop हुई table कैसे recover करेंगे?**
पिछला full backup restore करें, फिर `mysqlbinlog` से binary logs को DROP के ठीक पहले तक replay करें (point-in-time recovery)।

**Q4. Binary log किस काम आता है?**
Point-in-time recovery और replication; यह सभी data बदलने वाले events को क्रम से रिकॉर्ड करता है।

**Q5. Data in transit और at rest को कैसे सुरक्षित करते हैं?**
In transit: TLS (`REQUIRE SSL`, `require_secure_transport`)। At rest: keyring के साथ InnoDB tablespace, binlog और backup encryption।

**Q6. mysqldump के साथ --single-transaction क्यों?**
यह InnoDB tables का consistent snapshot बिना lock किए लेता है, इसलिए backup के दौरान app चलती रहती है।

## Quick recap

- Security = authentication, least privilege, TLS in transit, encryption at rest, auditing, patching, private network, secret manager।
- Logical backups (mysqldump) portable हैं; physical backups (XtraBackup, snapshots) तेज़ हैं।
- Full, incremental, differential में अंतर है कि कौन सा बदला हुआ data copy होता है और restore में क्या चाहिए।
- Backup के लिए `mysqldump --single-transaction --routines --triggers`; restore के लिए `mysql db < file.sql` या `SOURCE`।
- Full backup + binary logs = `mysqlbinlog` से point-in-time recovery।
- 3-2-1 नियम अपनाएँ और restores नियमित रूप से test करें।
- `LOAD DATA INFILE` / `mysqlimport` CSV को तेज़ी से bulk-load करते हैं।
