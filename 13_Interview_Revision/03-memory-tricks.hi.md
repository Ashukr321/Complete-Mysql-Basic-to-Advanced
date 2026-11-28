# SQL मेमोरी ट्रिक्स और Mnemonics

SQL command groups, data types, query order, ACID और normal forms याद रखने की छोटी ट्रिक्स, साथ में SQL mind map का walkthrough।

## Mnemonics काम क्यों करते हैं

परीक्षा से पहले छात्र इंद्रधनुष के रंग "VIBGYOR" से याद करता है, सात अलग शब्दों से नहीं। इंटरव्यू में भी यही होता है: दबाव में लिस्ट भूल जाते हैं, लेकिन "TCCARD" जैसा मज़ेदार शब्द पूरी लिस्ट एक साथ वापस ले आता है।

इस पेज पर owner की अपनी ट्रिक्स हैं, कुछ classic ट्रिक्स हैं, और SQL mind map का guided tour है ताकि हर command का याददाश्त में एक "घर" हो।

## SQL mind map

![SQL mind map](../sql%20mind%20map.png)

Map को बीच (SQL) से बाहर की ओर पढ़ें। हर branch commands का एक परिवार है।

| Map की branch | उसमें क्या है | नोट्स |
|---|---|---|
| DQL (बाईं ओर) | ORDER BY, SELECT, GROUP BY, WHERE, ALIAS, JOIN, FUNCTIONS, WINDOW FUNCTIONS | डेटा *पढ़ने* के लिए सब कुछ |
| DML (ऊपर) | UPDATE, SELECT, DELETE, INSERT | rows बदलने वाले commands (SELECT को भी अक्सर यहाँ रखते हैं) |
| दूसरा "DML" box | GRANT, REVOKE | Map पर यह label गलत है: GRANT और REVOKE **DCL** हैं |
| DDL (नीचे) | CREATE TABLE, साथ में add / remove / modify columns | add / remove / modify असल में `ALTER TABLE` है |

### DQL branch, एक-एक leaf

| Leaf | ऐसे याद रखें | छोटा उदाहरण |
|---|---|---|
| SELECT | कौन से columns (`*` = सब) | `SELECT name, salary FROM employees;` |
| WHERE | rows filter करें: `<, >, <>, <=, >=, =`, `AND/OR/NOT`, `BETWEEN`, `LIKE`, `IN`, `ANY`, `ALL`, `EXISTS` | `WHERE salary BETWEEN 40000 AND 60000` |
| GROUP BY | buckets बनाएँ, buckets को HAVING से filter करें | `GROUP BY dept_id HAVING COUNT(*) > 2` |
| ORDER BY | sort करें, ASC (default) या DESC | `ORDER BY salary DESC` |
| ALIAS | AS से नया नाम दें | `SELECT salary * 12 AS yearly` |
| JOIN | tables जोड़ें (INNER, LEFT, RIGHT...) | `JOIN departments d ON e.dept_id = d.dept_id` |
| FUNCTIONS | AVG, MIN, SUM, MAX, COUNT | `SELECT AVG(salary) FROM employees;` |
| WINDOW FUNCTIONS | OVER, ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD, NTILE | `RANK() OVER (ORDER BY salary DESC)` |

> **Note:** Image में JOIN leaf पर "LEFT JOIN" तीन बार लिखा है; इसे INNER, LEFT, RIGHT (और FULL, जिसे MySQL UNION से emulate करता है) समझें। देखें [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md)।

### DDL branch

Map में CREATE TABLE है, फिर "add / remove / modify"। असली SQL में ये ऐसे लिखे जाते हैं:

```sql
CREATE TABLE students (id INT PRIMARY KEY, name VARCHAR(50));
ALTER TABLE students ADD COLUMN city VARCHAR(30);      -- जोड़ें
ALTER TABLE students MODIFY COLUMN name VARCHAR(100);  -- बदलें
ALTER TABLE students DROP COLUMN city;                 -- हटाएँ
```

## D3T: SQL command के चार परिवार

**D3T = D + D + D + T = DDL, DML, DCL, TCL।** तीन D और एक T।

| अक्षर | परिवार | काम | Commands |
|---|---|---|---|
| D | DDL | structure define करना | CREATE, ALTER, DROP, TRUNCATE, RENAME, COMMENT |
| D | DML | डेटा बदलना | INSERT, UPDATE, DELETE (SELECT भी अक्सर यहाँ) |
| D | DCL | access control | GRANT, REVOKE |
| T | TCL | transactions control | COMMIT, ROLLBACK, SAVEPOINT |

कई किताबें पाँचवाँ परिवार **DQL** (SELECT) भी जोड़ती हैं। पूरी जानकारी: [SQL command types](../02_SQL_Basics/02-sql-command-types.md)।

## TCCARD: DDL commands

| अक्षर | Command | एक लाइन में |
|---|---|---|
| T | TRUNCATE | सारी rows हटाएँ, table रखें |
| C | COMMENT | table/column पर comment लगाएँ |
| C | CREATE | नया object बनाएँ |
| A | ALTER | मौजूदा object बदलें |
| R | RENAME | table का नाम बदलें |
| D | DROP | object पूरी तरह delete करें |

```sql
CREATE TABLE demo (id INT);
ALTER TABLE demo ADD name VARCHAR(20) COMMENT 'person name';
RENAME TABLE demo TO demo2;
TRUNCATE TABLE demo2;
DROP TABLE demo2;
```

## UMEDI CALL SE: DML commands

इसे वाक्य की तरह बोलें: "U-medi, call se"।

| अक्षर | Command |
|---|---|
| U | UPDATE |
| M | MERGE |
| E | EXPLAIN PLAN |
| D | DELETE |
| I | INSERT |
| CALL | CALL |
| SE | SELECT |

> **Note:** MERGE, COMMENT (अलग statement के रूप में) और EXPLAIN PLAN Oracle-style हैं। MySQL में MERGE नहीं है (`INSERT ... ON DUPLICATE KEY UPDATE` इस्तेमाल करें), `EXPLAIN PLAN` की जगह सिर्फ `EXPLAIN` है, और comment CREATE/ALTER के अंदर `COMMENT` clause से लगता है। CALL MySQL में stored procedure चलाने के लिए काम करता है।

```sql
-- MERGE की जगह MySQL का upsert
INSERT INTO products (product_id, name, price)
VALUES (1, 'Pen', 15)
ON DUPLICATE KEY UPDATE price = VALUES(price);
```

## CARS: TCL commands

| अक्षर | Command | मतलब |
|---|---|---|
| C | COMMIT | बदलाव स्थायी रूप से save करें |
| A | AUTOCOMMIT | हर statement अपने आप commit होता है |
| R | ROLLBACK | uncommitted बदलाव undo करें |
| S | SAVEPOINT | checkpoint जहाँ तक rollback कर सकते हैं |

> **Note:** MySQL में AUTOCOMMIT एक session setting है, statement नहीं: `SET autocommit = 0;` से बंद होता है। देखें [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md)।

```sql
SET autocommit = 0;
START TRANSACTION;
UPDATE employees SET salary = salary + 1000 WHERE emp_id = 1;
SAVEPOINT after_raise;
DELETE FROM employees WHERE emp_id = 7;
ROLLBACK TO after_raise;   -- delete undo हो गया, raise बचा रहा
COMMIT;
```

## nb2cd: data type परिवार

**nb2cd = n, b, b, c, d।**

| अक्षर | परिवार | MySQL उदाहरण |
|---|---|---|
| n | Numeric | INT, BIGINT, DECIMAL(10,2), FLOAT |
| b | Boolean | BOOLEAN (TINYINT(1) के रूप में store) |
| b | Binary | BINARY, VARBINARY, BLOB |
| c | Character | CHAR, VARCHAR, TEXT |
| d | Date | DATE, TIME, DATETIME, TIMESTAMP, YEAR |

विस्तार: [Data types](../02_SQL_Basics/03-data-types.md)।

## Query execution order: "Fat Wolves Gobble Hot Soup On Lazy days"

हम `SELECT ... FROM ... WHERE ...` *लिखते* हैं, लेकिन MySQL इसे इस क्रम में *चलाता* है:

| Step | Clause | Mnemonic शब्द |
|---|---|---|
| 1 | FROM / JOIN | Fat |
| 2 | WHERE | Wolves |
| 3 | GROUP BY | Gobble |
| 4 | HAVING | Hot |
| 5 | SELECT (और window functions) | Soup |
| 6 | ORDER BY | On |
| 7 | LIMIT | Lazy days |

> **Interview tip:** इसी वजह से SELECT का alias WHERE में इस्तेमाल नहीं कर सकते (WHERE पहले चलता है), लेकिन MySQL इसे ORDER BY में इस्तेमाल करने देता है।

## ACID: "A Clean Inbox Daily"

| अक्षर | Property | बैंक-ट्रांसफर उदाहरण |
|---|---|---|
| A | Atomicity | debit और credit दोनों होंगे या कोई नहीं |
| C | Consistency | कुल पैसा सही रहे, नियम लागू रहें |
| I | Isolation | दो transfers एक-दूसरे का अधूरा काम नहीं देखते |
| D | Durability | COMMIT के बाद बिजली जाने पर भी undo नहीं होगा |

और: [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md)।

## Normal forms: "the key, the whole key, and nothing but the key"

| वाक्यांश | Normal form | नियम |
|---|---|---|
| (atomic values) | 1NF | repeating groups नहीं, हर cell में एक value |
| the key | 1NF | हर row एक key से पहचानी जाए |
| the whole key | 2NF | composite key के हिस्से पर partial dependency नहीं |
| nothing but the key | 3NF | transitive dependency नहीं (non-key -> non-key) |
| "so help me Codd" | BCNF | हर determinant एक candidate key हो |

और: [Normal forms](../09_Normalization/02-normal-forms.md)।

## बोनस quick tricks

| Trick | मतलब |
|---|---|
| "DELETE पेंसिल का रबर है, TRUNCATE पन्ने फाड़ना है, DROP पूरी कॉपी जलाना है" | DELETE vs TRUNCATE vs DROP |
| "WHERE rows filter करता है, HAVING groups" | WHERE vs HAVING |
| "UNION जुड़वाँ हटा देता है, UNION ALL रखता है" | UNION vs UNION ALL |
| "RANK skip करता है, DENSE_RANK नहीं" | 1,1,3 vs 1,1,2 |
| "LEFT, बाईं ओर का सब रखता है" | LEFT JOIN सारी left rows देता है |

## Common mistakes

- Mnemonics को MySQL syntax समझ लेना: MERGE और EXPLAIN PLAN MySQL में नहीं हैं।
- `AUTOCOMMIT;` को command की तरह लिखना; सही है `SET autocommit = 0/1`।
- Mind map के label की वजह से GRANT/REVOKE को DML में रखना; ये DCL हैं।
- सोचना कि SELECT पहले चलता है क्योंकि वह पहले लिखा जाता है।
- TRUNCATE को DML कहना; यह DDL है (implicit commit, MySQL में rollback नहीं होता)।

## Interview questions

**Q1. SQL command categories बताइए।**
DDL, DML, DCL, TCL (D3T), और अक्सर SELECT के लिए DQL।

**Q2. TRUNCATE DDL है या DML?**
DDL। यह table reset करता है, implicit commit करता है और AUTO_INCREMENT reset करता है।

**Q3. SELECT का logical execution order क्या है?**
FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT।

**Q4. क्या MySQL MERGE support करता है?**
नहीं। `INSERT ... ON DUPLICATE KEY UPDATE` या `REPLACE` इस्तेमाल करें।

**Q5. 2NF vs 3NF कैसे याद रखें?**
2NF: पूरी key पर निर्भर रहें। 3NF: key के अलावा किसी पर निर्भर न रहें।

## Quick recap

- D3T = DDL, DML, DCL, TCL।
- TCCARD = TRUNCATE, COMMENT, CREATE, ALTER, RENAME, DROP।
- UMEDI CALL SE = UPDATE, MERGE, EXPLAIN PLAN, DELETE, INSERT, CALL, SELECT (MERGE/EXPLAIN PLAN Oracle-style हैं)।
- CARS = COMMIT, AUTOCOMMIT, ROLLBACK, SAVEPOINT (MySQL में autocommit एक setting है)।
- nb2cd = Numeric, Boolean, Binary, Character, Date।
- Execution order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT।
- Normal forms: the key, the whole key, nothing but the key।
