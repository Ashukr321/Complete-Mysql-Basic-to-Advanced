# SQL Command के प्रकार

SQL commands पाँच families में बँटे हैं: DDL, DML, DQL, DCL और TCL। Family पता हो तो समझ आता है कि command क्या बदलता है और undo हो सकता है या नहीं।

![Types of SQL commands](../types-of-tcl-commands.webp)

## क्या और क्यों

एक library चलाने के बारे में सोचिए:

| Library का काम | SQL family |
|---|---|
| Shelves बनाना, sections पर label लगाना, shelf हटाना | DDL (structure) |
| Shelves पर books जोड़ना, बदलना, हटाना | DML (data) |
| पाठक का catalogue में खोजना | DQL (पढ़ना) |
| सदस्य को library card देना या वापस लेना | DCL (permissions) |
| "इन entries का batch पक्का करो" या "पिछला batch undo करो" | TCL (transactions) |

Interviewers पूछते हैं "TRUNCATE DDL है या DML?" या "क्या DROP को rollback कर सकते हैं?" Family दोनों का जवाब देती है।

## Overview

| Family | पूरा नाम | किस पर काम | मुख्य commands | Auto-commit? |
|---|---|---|---|---|
| DDL | Data Definition Language | Structure (schema) | CREATE, ALTER, DROP, TRUNCATE, RENAME, COMMENT | हाँ, implicit commit |
| DML | Data Manipulation Language | Rows (data) | INSERT, UPDATE, DELETE, (MERGE, CALL) | नहीं, rollback हो सकता है |
| DQL | Data Query Language | Rows पढ़ना | SELECT | लागू नहीं |
| DCL | Data Control Language | Permissions | GRANT, REVOKE | हाँ, implicit commit |
| TCL | Transaction Control Language | Transactions | COMMIT, ROLLBACK, SAVEPOINT, SET autocommit | Commits नियंत्रित करता है |

## Owner की memory tricks

| Family | Mnemonic | अर्थ |
|---|---|---|
| DDL | **TCCARD** | TRUNCATE, COMMENT, CREATE, ALTER, RENAME, DROP |
| DML | **UMEDI CALL SE** | UPDATE, MERGE, EXPLAIN PLAN, DELETE, INSERT, CALL, SELECT |
| TCL | **CARS** | COMMIT, AUTOCOMMIT, ROLLBACK, SAVEPOINT |

> **Note:** DML वाला mnemonic Oracle-style वर्गीकरण से आता है, जहाँ SELECT और EXPLAIN PLAN को DML में रखा जाता है। ज़्यादातर MySQL material SELECT को अलग DQL में रखता है। MySQL में `MERGE` नहीं है (`INSERT ... ON DUPLICATE KEY UPDATE` इस्तेमाल करें) और `EXPLAIN PLAN` की जगह `EXPLAIN` है। Mnemonic याद रखें, पर interview में "SELECT DQL है" कहें, जब तक Oracle के बारे में न पूछा जाए।

और tricks [Memory tricks](../13_Interview_Revision/03-memory-tricks.md) में।

## DDL: Data Definition Language

DDL **structure** को define या बदलता है: databases, tables, columns, indexes, views।

```sql
-- CREATE: नया object बनाएँ
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50) NOT NULL
);

-- ALTER: मौजूदा object बदलें
ALTER TABLE departments ADD COLUMN location VARCHAR(50);

-- RENAME: नया नाम दें
RENAME TABLE departments TO dept;

-- COMMENT: विवरण जोड़ें
ALTER TABLE dept COMMENT = 'Company departments';

-- TRUNCATE: सारी rows हटाएँ, structure रखें
TRUNCATE TABLE dept;

-- DROP: object पूरी तरह हटाएँ
DROP TABLE dept;
```

| Command | असर |
|---|---|
| CREATE | नया database / table / view / index |
| ALTER | Columns और constraints जोड़ना, बदलना या हटाना |
| RENAME | Table का नाम बदलना |
| COMMENT | Table या column पर note रखना |
| TRUNCATE | Table को तेज़ी से खाली करना, AUTO_INCREMENT reset |
| DROP | Object और उसका data delete |

> **Interview tip:** MySQL में DDL statements **implicit commit** करते हैं। कोई खुला transaction पहले commit हो जाता है, और DDL खुद rollback नहीं होता।

## DML: Data Manipulation Language

DML tables के अंदर की **rows** बदलता है।

```sql
-- INSERT: rows जोड़ें
INSERT INTO departments VALUES (1, 'HR'), (2, 'IT');

-- UPDATE: rows बदलें
UPDATE departments SET dept_name = 'Tech' WHERE dept_id = 2;

-- DELETE: rows हटाएँ
DELETE FROM departments WHERE dept_id = 1;

-- CALL: stored procedure चलाएँ
CALL get_department(2);
```

इसके बाद `SELECT * FROM departments;` देता है:

| dept_id | dept_name |
|---|---|
| 2 | Tech |

MySQL का MERGE (upsert) वाला रूप:

```sql
INSERT INTO departments (dept_id, dept_name) VALUES (2, 'IT')
ON DUPLICATE KEY UPDATE dept_name = VALUES(dept_name);
```

विवरण [INSERT, UPDATE, DELETE](06-insert-update-delete.md) में। Stored procedures [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md) में।

## DQL: Data Query Language

DQL सिर्फ **पढ़ता** है। इसका एक ही command है: SELECT।

```sql
SELECT dept_id, dept_name
FROM departments
WHERE dept_id > 0
ORDER BY dept_name;
```

| dept_id | dept_name |
|---|---|
| 2 | Tech |

`EXPLAIN` दिखाता है कि MySQL query कैसे चलाएगा, data बदले बिना:

```sql
EXPLAIN SELECT * FROM departments WHERE dept_id = 2;
```

| id | select_type | table | type | key | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | departments | const | PRIMARY | 1 |

SELECT पूरा [SELECT and DISTINCT](../03_Querying_Data/01-select-and-distinct.md) में है।

## DCL: Data Control Language

DCL **permissions** देता या हटाता है।

```sql
CREATE USER 'intern'@'localhost' IDENTIFIED BY 'Str0ng#Pass';

-- GRANT: permission दें
GRANT SELECT, INSERT ON company.employees TO 'intern'@'localhost';

-- REVOKE: permission वापस लें
REVOKE INSERT ON company.employees FROM 'intern'@'localhost';

SHOW GRANTS FOR 'intern'@'localhost';
```

| Grants for intern@localhost |
|---|
| GRANT USAGE ON \*.\* TO `intern`@`localhost` |
| GRANT SELECT ON `company`.`employees` TO `intern`@`localhost` |

और [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md) में।

## TCL: Transaction Control Language

TCL DML statements को एक transaction में समूहित करता है: या तो सब सफल, या कुछ नहीं। Classic उदाहरण: bank transfer।

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE acc_id = 1;
SAVEPOINT after_debit;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 2;
-- कुछ गलत लगा? सिर्फ savepoint तक वापस जाएँ
ROLLBACK TO after_debit;
-- या सब undo करें
ROLLBACK;
-- या स्थायी कर दें
COMMIT;
```

| Command | अर्थ |
|---|---|
| START TRANSACTION / BEGIN | Transaction खोलें |
| COMMIT | सारे बदलाव स्थायी रूप से save |
| ROLLBACK | शुरुआत से अब तक के सारे बदलाव undo |
| SAVEPOINT name | Transaction के अंदर एक बिंदु चिह्नित करें |
| ROLLBACK TO name | सिर्फ उस savepoint तक undo |
| SET autocommit = 0/1 | Auto-commit बंद/चालू (default 1 = चालू) |

```sql
SELECT @@autocommit;
```

| @@autocommit |
|---|
| 1 |

> **Note:** autocommit = 1 होने पर हर DML statement तुरंत commit हो जाता है, जब तक आप स्पष्ट रूप से transaction शुरू न करें।

गहराई से [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md) और [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md) में।

## क्या rollback हो सकता है?

| Statement | Family | Rollback संभव? |
|---|---|---|
| INSERT / UPDATE / DELETE | DML | हाँ, transaction के अंदर |
| SELECT | DQL | Rollback करने को कुछ नहीं |
| TRUNCATE | DDL | नहीं |
| DROP / CREATE / ALTER | DDL | नहीं |
| GRANT / REVOKE | DCL | नहीं |

## आम गलतियाँ

- TRUNCATE को DML कहना। यह DDL है, क्योंकि अंदर से table दोबारा बनाता है।
- उम्मीद करना कि `ROLLBACK` से `DROP TABLE` undo हो जाएगा।
- Transaction के बीच में `ALTER TABLE` चलाना और हैरान होना कि पहले के updates commit हो गए।
- मान लेना कि MySQL `MERGE` support करता है; नहीं करता।
- भूल जाना कि autocommit default चालू है, तो गलत UPDATE तुरंत save हो जाता है।

## Interview questions

**Q1. SQL commands के प्रकार क्या हैं?**
DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK, SAVEPOINT)।

**Q2. TRUNCATE DDL है या DML? क्यों?**
DDL। यह row-by-row delete नहीं करता, table storage को हटाकर दोबारा बनाता है, auto-commit करता है और AUTO_INCREMENT reset करता है।

**Q3. क्या MySQL में DDL rollback हो सकता है?**
नहीं। DDL अपने पहले और बाद में implicit commit करता है।

**Q4. DCL और TCL में अंतर?**
DCL नियंत्रित करता है कि कौन data access कर सकता है (GRANT/REVOKE)। TCL नियंत्रित करता है कि बदलाव कब स्थायी होंगे (COMMIT/ROLLBACK)।

**Q5. SAVEPOINT क्या है?**
Transaction के अंदर एक नामित marker, जिससे `ROLLBACK TO name` से उसका एक हिस्सा undo कर सकते हैं।

## Quick recap

- पाँच families: DDL structure, DML data, DQL पढ़ना, DCL permissions, TCL transactions।
- DDL = TCCARD, DML = UMEDI CALL SE, TCL = CARS।
- MySQL में SELECT को आम तौर पर DQL कहते हैं; MERGE मौजूद नहीं है।
- DDL और DCL auto-commit करते हैं; DML transaction के अंदर rollback हो सकता है।
- TRUNCATE DDL है।
- autocommit default चालू है।
