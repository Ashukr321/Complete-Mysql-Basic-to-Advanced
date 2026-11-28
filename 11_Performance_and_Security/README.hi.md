# Performance और Security

सीखिए MySQL queries को तेज़ कैसे बनाएँ और database को attacks, गलतियों और data loss से कैसे बचाएँ।

## आप क्या सीखेंगे

धीमा या असुरक्षित database एक production incident है जो होने का इंतज़ार कर रहा है। इस section में आप सीखेंगे धीमी queries ढूँढना और ठीक करना, SQL injection रोकना, हर user को सिर्फ़ उतना access देना जितना ज़रूरी है, और data का backup लेना ताकि हमेशा recover कर सकें। ये topics लगभग हर backend interview में आते हैं।

## Topics

| # | Topic | क्या cover करता है |
|---|---|---|
| 1 | [Query optimization](01-query-optimization.md) | EXPLAIN, indexing strategy, sargable WHERE, pagination, slow query log, N+1 |
| 2 | [SQL injection](02-sql-injection.md) | Injection attacks कैसे काम करते हैं और prepared statements उन्हें कैसे रोकते हैं |
| 3 | [Users and privileges](03-users-and-privileges.md) | DCL: CREATE USER, GRANT, REVOKE, roles, least privilege |
| 4 | [Database security and backup](04-database-security-and-backup.md) | Encryption, auditing, mysqldump, point-in-time recovery |

> **Tip:** Query optimization से पहले [Indexes](../08_Database_Objects/02-indexes.md) पढ़िए, और users and privileges से पहले [SQL command types](../02_SQL_Basics/02-sql-command-types.md)।
