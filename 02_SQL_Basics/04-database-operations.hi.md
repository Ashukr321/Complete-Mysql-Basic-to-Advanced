# Database Operations

MySQL 8 में databases बनाना, सूची देखना, चुनना, हटाना और नाम बदलना सीखें, और character set व collation set करना जो तय करते हैं कि text कैसे store और compare होगा।

## क्या और क्यों

Database (MySQL में इसे **schema** भी कहते हैं) संबंधित tables का एक container है, जैसे एक project के लिए एक अलमारी। स्कूल एक अलमारी "Admissions" के लिए रखता है, दूसरी "Exams" के लिए। MySQL में एक ही server पर `school`, `flipkart_clone` और `company` अलग-अलग databases हो सकते हैं।

| असली दुनिया | MySQL |
|---|---|
| Office building | MySQL server |
| अलमारी | Database / schema |
| अलमारी में file | Table |
| File की एक line | Row |

> **Note:** MySQL में `DATABASE` और `SCHEMA` पर्यायवाची हैं। `CREATE SCHEMA company;` और `CREATE DATABASE company;` एक ही चीज़ है।

## CREATE DATABASE

```sql
CREATE DATABASE company;
```

| Result |
|---|
| Query OK, 1 row affected |

दोबारा चलाने पर fail होता है:

```sql
CREATE DATABASE company;
```

| Result |
|---|
| ERROR 1007 (HY000): Can't create database 'company'; database exists |

### IF NOT EXISTS

```sql
CREATE DATABASE IF NOT EXISTS company;
```

| Result |
|---|
| Query OK, 1 row affected, 1 warning |

Error नहीं, सिर्फ warning। Setup scripts जो कई बार चल सकती हैं उनमें यही इस्तेमाल करते हैं।

नाम रखने के नियम:

- 64 characters तक; अक्षर, अंक, `_` और `$` सुरक्षित हैं।
- Lowercase और underscores इस्तेमाल करें: `school_db`, `School DB` नहीं।
- Reserved words से बचें; ज़रूरी हो तो backticks में: `` `order` ``।

## SHOW DATABASES

```sql
SHOW DATABASES;
```

| Database |
|---|
| company |
| information_schema |
| mysql |
| performance_schema |
| sys |

चार system databases MySQL के साथ आते हैं। इन्हें कभी drop न करें।

| System database | क्या रखता है |
|---|---|
| mysql | Users, privileges, server settings |
| information_schema | सारे objects का read-only metadata |
| performance_schema | Performance और wait आँकड़े |
| sys | performance_schema पर आसान views |

LIKE से filter:

```sql
SHOW DATABASES LIKE 'comp%';
```

| Database (comp%) |
|---|
| company |

## USE और SELECT DATABASE()

`USE` default database set करता है ताकि `company.employees` की जगह सिर्फ `employees` लिख सकें।

```sql
USE company;
SELECT DATABASE();
```

| DATABASE() |
|---|
| company |

किसी `USE` से पहले `SELECT DATABASE();` `NULL` लौटाता है। `db.table` रूप से फिर भी किसी भी database तक पहुँच सकते हैं:

```sql
SELECT COUNT(*) FROM company.employees;
```

> **Tip:** अगर "ERROR 1046 (3D000): No database selected" आए, तो आप `USE dbname;` भूल गए।

## DROP DATABASE

Database **और उसके अंदर की हर table, view और routine** delete कर देता है। कोई undo नहीं।

```sql
DROP DATABASE company;
DROP DATABASE IF EXISTS company;   -- पहले से गायब हो तो error नहीं
```

| Result |
|---|
| Query OK, 3 rows affected |

"3 rows affected" यानी 3 tables drop हुईं।

> **Note:** DROP DATABASE DDL है: auto-commit होता है और rollback नहीं हो सकता। पहले backup लें (`mysqldump company > company.sql`)। देखें [Database security and backup](../11_Performance_and_Security/04-database-security-and-backup.md)।

## Database का नाम बदलना

MySQL में `RENAME DATABASE` command **नहीं** है। यह 5.1 में थोड़े समय था और हटा दिया गया क्योंकि data खो सकता था। उपाय:

### विकल्प 1: RENAME TABLE से tables move करें (तेज़)

```sql
CREATE DATABASE company_new;
RENAME TABLE company.employees   TO company_new.employees,
             company.departments TO company_new.departments;
DROP DATABASE company;
```

Databases के बीच RENAME TABLE सिर्फ metadata बदलता है, इसलिए बड़ी tables के लिए भी तुरंत होता है।

> **Note:** Views, stored procedures, events और grants RENAME TABLE के साथ move नहीं होते, और जिन tables पर triggers हैं उन्हें इस तरह move नहीं कर सकते। उन्हें नए database में दोबारा बनाएँ।

### विकल्प 2: dump और restore (सुरक्षित, धीमा)

```sql
-- terminal में, mysql के अंदर नहीं:
-- mysqldump -u root -p --routines --triggers company > company.sql
-- mysql -u root -p -e "CREATE DATABASE company_new"
-- mysql -u root -p company_new < company.sql
DROP DATABASE company;   -- company_new जाँचने के बाद ही
```

| तरीका | Speed | Views/routines/triggers move? | किसके लिए |
|---|---|---|---|
| RENAME TABLE | तुरंत | नहीं | बड़ी tables, सरल schemas |
| mysqldump + restore | बड़े data पर धीमा | हाँ | छोटे/मध्यम databases, पूरी copy |

## Character set और collation की मूल बातें

- **Character set**: कौन-से characters store हो सकते हैं और वे bytes में कैसे बदलते हैं (`utf8mb4` पूरा Unicode support करता है, हिंदी और emojis भी)।
- **Collation**: उन characters की तुलना और sorting के नियम (case sensitive या नहीं, accent sensitive या नहीं)।

उदाहरण: character set वह वर्णमाला है जो register स्वीकार करता है; collation नामों को वर्णक्रम में लगाने का नियम है।

MySQL 8 defaults: character set `utf8mb4`, collation `utf8mb4_0900_ai_ci`।

| Collation suffix | अर्थ |
|---|---|
| `_ai` | accent insensitive (`e` = `é`) |
| `_as` | accent sensitive |
| `_ci` | case insensitive (`a` = `A`) |
| `_cs` | case sensitive |
| `_bin` | कच्चे bytes की तुलना |

```sql
CREATE DATABASE shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

SELECT DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
FROM information_schema.SCHEMATA
WHERE SCHEMA_NAME = 'shop';
```

| DEFAULT_CHARACTER_SET_NAME | DEFAULT_COLLATION_NAME |
|---|---|
| utf8mb4 | utf8mb4_0900_ai_ci |

बाद में बदलना (सिर्फ नई tables पर असर):

```sql
ALTER DATABASE shop CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs;
```

तुलना पर collation का असर:

```sql
SELECT 'Ravi' = 'ravi' COLLATE utf8mb4_0900_ai_ci AS ci_result,
       'Ravi' = 'ravi' COLLATE utf8mb4_0900_as_cs AS cs_result;
```

| ci_result | cs_result |
|---|---|
| 1 | 0 |

> **Interview tip:** MySQL का पुराना `utf8` असल में `utf8mb3` है: हर character अधिकतम 3 bytes, इसलिए emojis store नहीं कर सकता। हमेशा `utf8mb4` इस्तेमाल करें।

## आम गलतियाँ

- `RENAME DATABASE` के चलने की उम्मीद करना।
- बिना backup के database drop करना, या `USE` जाँचे बिना गलत database drop कर देना।
- `USE` भूलना और "No database selected" मिलना।
- पुराना `utf8` इस्तेमाल करना और फिर review में emoji save न होना।
- Database names में spaces या capitals, जो Linux पर टूटते हैं या हर जगह backticks माँगते हैं।

## Interview questions

**Q1. MySQL में database और schema में क्या अंतर है?**
कोई अंतर नहीं। MySQL में दोनों पर्यायवाची हैं (Oracle या PostgreSQL की तरह नहीं)।

**Q2. MySQL में database का नाम कैसे बदलते हैं?**
RENAME DATABASE नहीं है। नया database बनाएँ और RENAME TABLE से tables move करें, या mysqldump से dump और restore करें, फिर पुराना drop करें।

**Q3. IF NOT EXISTS क्या करता है?**
अगर object पहले से है तो error की जगह warning के साथ creation छोड़ देता है, जिससे scripts दोबारा चलाना सुरक्षित होता है।

**Q4. Collation क्या है?**
एक character set में strings की तुलना और sorting के नियमों का समूह, जैसे case या accent sensitivity।

**Q5. utf8 vs utf8mb4?**
utf8 (utf8mb3) हर character अधिकतम 3 bytes store करता है और emojis व कुछ symbols छोड़ देता है; utf8mb4 पूरा Unicode store करता है और MySQL 8 का default है।

## Quick recap

- MySQL में DATABASE = SCHEMA।
- सुरक्षित scripts के लिए `CREATE DATABASE IF NOT EXISTS`, `DROP DATABASE IF EXISTS`।
- `SHOW DATABASES`, `USE db`, `SELECT DATABASE()`।
- mysql, information_schema, performance_schema, sys कभी drop न करें।
- RENAME DATABASE नहीं है: RENAME TABLE से tables move करें या dump और restore।
- utf8mb4 के साथ सही collation; `_ci` case अनदेखा करता है, `_cs` मानता है।
