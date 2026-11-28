# SQL Memory Tricks aur Mnemonics

SQL command groups, data types, query order, ACID aur normal forms yaad rakhne ke short tricks, saath me SQL mind map ka walkthrough.

## Mnemonics kaam kyun karte hain

Exam se pehle student rainbow ke colours "VIBGYOR" se yaad karta hai, saat alag words se nahi. Interview me bhi yahi hota hai: pressure me lists bhool jaate hain, lekin "TCCARD" jaisa funny word poori list ek saath wapas le aata hai.

Is page par owner ke apne tricks hain, kuch classic tricks hain, aur SQL mind map ka guided tour hai taaki har command ka memory me ek "ghar" ho.

## SQL mind map

![SQL mind map](../sql%20mind%20map.png)

Map ko centre (SQL) se bahar ki taraf padho. Har branch commands ki ek family hai.

| Map ki branch | Usme kya hai | Notes |
|---|---|---|
| DQL (left side) | ORDER BY, SELECT, GROUP BY, WHERE, ALIAS, JOIN, FUNCTIONS, WINDOW FUNCTIONS | Data *padhne* ke liye sab kuch |
| DML (upar) | UPDATE, SELECT, DELETE, INSERT | Rows badalne wale commands (SELECT ko bhi aksar yahan rakhte hain) |
| Doosra "DML" box | GRANT, REVOKE | Map par ye label galat hai: GRANT aur REVOKE **DCL** hain |
| DDL (neeche) | CREATE TABLE, plus add / remove / modify columns | add / remove / modify asal me `ALTER TABLE` hai |

### DQL branch, ek-ek leaf

| Leaf | Aise yaad rakho | Chhota example |
|---|---|---|
| SELECT | kaunse columns (`*` = sab) | `SELECT name, salary FROM employees;` |
| WHERE | rows filter karo: `<, >, <>, <=, >=, =`, `AND/OR/NOT`, `BETWEEN`, `LIKE`, `IN`, `ANY`, `ALL`, `EXISTS` | `WHERE salary BETWEEN 40000 AND 60000` |
| GROUP BY | buckets banao, buckets ko HAVING se filter karo | `GROUP BY dept_id HAVING COUNT(*) > 2` |
| ORDER BY | sort karo, ASC (default) ya DESC | `ORDER BY salary DESC` |
| ALIAS | AS se naya naam do | `SELECT salary * 12 AS yearly` |
| JOIN | tables combine karo (INNER, LEFT, RIGHT...) | `JOIN departments d ON e.dept_id = d.dept_id` |
| FUNCTIONS | AVG, MIN, SUM, MAX, COUNT | `SELECT AVG(salary) FROM employees;` |
| WINDOW FUNCTIONS | OVER, ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD, NTILE | `RANK() OVER (ORDER BY salary DESC)` |

> **Note:** Image me JOIN leaf par "LEFT JOIN" teen baar likha hai; isse INNER, LEFT, RIGHT (aur FULL, jise MySQL UNION se emulate karta hai) samjho. Dekho [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md).

### DDL branch

Map me CREATE TABLE hai, phir "add / remove / modify". Real SQL me ye aise likhe jaate hain:

```sql
CREATE TABLE students (id INT PRIMARY KEY, name VARCHAR(50));
ALTER TABLE students ADD COLUMN city VARCHAR(30);      -- add karo
ALTER TABLE students MODIFY COLUMN name VARCHAR(100);  -- modify karo
ALTER TABLE students DROP COLUMN city;                 -- remove karo
```

## D3T: SQL command ki chaar families

**D3T = D + D + D + T = DDL, DML, DCL, TCL.** Teen D aur ek T.

| Letter | Family | Kaam | Commands |
|---|---|---|---|
| D | DDL | structure define karna | CREATE, ALTER, DROP, TRUNCATE, RENAME, COMMENT |
| D | DML | data badalna | INSERT, UPDATE, DELETE (SELECT bhi aksar yahan) |
| D | DCL | access control | GRANT, REVOKE |
| T | TCL | transactions control | COMMIT, ROLLBACK, SAVEPOINT |

Kai books paanchvi family **DQL** (SELECT) bhi jodti hain. Poori detail: [SQL command types](../02_SQL_Basics/02-sql-command-types.md).

## TCCARD: DDL commands

| Letter | Command | Ek line me |
|---|---|---|
| T | TRUNCATE | saari rows hatao, table rakho |
| C | COMMENT | table/column par comment lagao |
| C | CREATE | naya object banao |
| A | ALTER | existing object badlo |
| R | RENAME | table ka naam badlo |
| D | DROP | object poora delete karo |

```sql
CREATE TABLE demo (id INT);
ALTER TABLE demo ADD name VARCHAR(20) COMMENT 'person name';
RENAME TABLE demo TO demo2;
TRUNCATE TABLE demo2;
DROP TABLE demo2;
```

## UMEDI CALL SE: DML commands

Ise sentence ki tarah bolo: "U-medi, call se".

| Letters | Command |
|---|---|
| U | UPDATE |
| M | MERGE |
| E | EXPLAIN PLAN |
| D | DELETE |
| I | INSERT |
| CALL | CALL |
| SE | SELECT |

> **Note:** MERGE, COMMENT (alag statement ke roop me) aur EXPLAIN PLAN Oracle-style hain. MySQL me MERGE nahi hai (`INSERT ... ON DUPLICATE KEY UPDATE` use karo), `EXPLAIN PLAN` ki jagah simple `EXPLAIN` hai, aur comment CREATE/ALTER ke andar `COMMENT` clause se lagta hai. CALL MySQL me stored procedure chalane ke liye kaam karta hai.

```sql
-- MERGE ki jagah MySQL ka upsert
INSERT INTO products (product_id, name, price)
VALUES (1, 'Pen', 15)
ON DUPLICATE KEY UPDATE price = VALUES(price);
```

## CARS: TCL commands

| Letter | Command | Matlab |
|---|---|---|
| C | COMMIT | changes permanently save karo |
| A | AUTOCOMMIT | har statement khud commit hota hai |
| R | ROLLBACK | uncommitted changes undo karo |
| S | SAVEPOINT | checkpoint jahan tak rollback kar sakte ho |

> **Note:** MySQL me AUTOCOMMIT ek session setting hai, statement nahi: `SET autocommit = 0;` se off hota hai. Dekho [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md).

```sql
SET autocommit = 0;
START TRANSACTION;
UPDATE employees SET salary = salary + 1000 WHERE emp_id = 1;
SAVEPOINT after_raise;
DELETE FROM employees WHERE emp_id = 7;
ROLLBACK TO after_raise;   -- delete undo ho gaya, raise bacha raha
COMMIT;
```

## nb2cd: data type families

**nb2cd = n, b, b, c, d.**

| Letter | Family | MySQL examples |
|---|---|---|
| n | Numeric | INT, BIGINT, DECIMAL(10,2), FLOAT |
| b | Boolean | BOOLEAN (TINYINT(1) ke roop me store) |
| b | Binary | BINARY, VARBINARY, BLOB |
| c | Character | CHAR, VARCHAR, TEXT |
| d | Date | DATE, TIME, DATETIME, TIMESTAMP, YEAR |

Detail: [Data types](../02_SQL_Basics/03-data-types.md).

## Query execution order: "Fat Wolves Gobble Hot Soup On Lazy days"

Hum `SELECT ... FROM ... WHERE ...` *likhte* hain, lekin MySQL ise is order me *chalata* hai:

| Step | Clause | Mnemonic word |
|---|---|---|
| 1 | FROM / JOIN | Fat |
| 2 | WHERE | Wolves |
| 3 | GROUP BY | Gobble |
| 4 | HAVING | Hot |
| 5 | SELECT (aur window functions) | Soup |
| 6 | ORDER BY | On |
| 7 | LIMIT | Lazy days |

> **Interview tip:** Isi wajah se SELECT ka alias WHERE me use nahi kar sakte (WHERE pehle chalta hai), lekin MySQL ORDER BY me use karne deta hai.

## ACID: "A Clean Inbox Daily"

| Letter | Property | Bank-transfer example |
|---|---|---|
| A | Atomicity | debit aur credit dono honge ya koi nahi |
| C | Consistency | total paisa valid rahe, rules follow hon |
| I | Isolation | do transfers ek doosre ka adhoora kaam nahi dekhte |
| D | Durability | COMMIT ke baad power cut bhi undo nahi kar sakta |

Aur: [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md).

## Normal forms: "the key, the whole key, and nothing but the key"

| Phrase | Normal form | Rule |
|---|---|---|
| (atomic values) | 1NF | repeating groups nahi, har cell me ek value |
| the key | 1NF | har row ek key se identify ho |
| the whole key | 2NF | composite key ke hisse par partial dependency nahi |
| nothing but the key | 3NF | transitive dependency nahi (non-key -> non-key) |
| "so help me Codd" | BCNF | har determinant ek candidate key ho |

Aur: [Normal forms](../09_Normalization/02-normal-forms.md).

## Bonus quick tricks

| Trick | Matlab |
|---|---|
| "DELETE pencil ka rubber hai, TRUNCATE pages phaadna hai, DROP poori notebook jalana hai" | DELETE vs TRUNCATE vs DROP |
| "WHERE rows filter karta hai, HAVING groups" | WHERE vs HAVING |
| "UNION judwa hata deta hai, UNION ALL rakhta hai" | UNION vs UNION ALL |
| "RANK skip karta hai, DENSE_RANK nahi" | 1,1,3 vs 1,1,2 |
| "LEFT, left wala sab rakhta hai" | LEFT JOIN saari left rows deta hai |

## Common mistakes

- Mnemonics ko MySQL syntax samajh lena: MERGE aur EXPLAIN PLAN MySQL me nahi hain.
- `AUTOCOMMIT;` ko command ki tarah likhna; sahi hai `SET autocommit = 0/1`.
- Mind map ke label ki wajah se GRANT/REVOKE ko DML me rakhna; ye DCL hain.
- Sochna ki SELECT pehle chalta hai kyunki pehle likha jaata hai.
- TRUNCATE ko DML bolna; ye DDL hai (implicit commit, MySQL me rollback nahi hota).

## Interview questions

**Q1. SQL command categories batao.**
DDL, DML, DCL, TCL (D3T), aur aksar SELECT ke liye DQL.

**Q2. TRUNCATE DDL hai ya DML?**
DDL. Ye table reset karta hai, implicit commit karta hai aur AUTO_INCREMENT reset karta hai.

**Q3. SELECT ka logical execution order kya hai?**
FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.

**Q4. Kya MySQL MERGE support karta hai?**
Nahi. `INSERT ... ON DUPLICATE KEY UPDATE` ya `REPLACE` use karo.

**Q5. 2NF vs 3NF kaise yaad rakhoge?**
2NF: poori key par depend karo. 3NF: key ke alawa kisi par depend mat karo.

## Quick recap

- D3T = DDL, DML, DCL, TCL.
- TCCARD = TRUNCATE, COMMENT, CREATE, ALTER, RENAME, DROP.
- UMEDI CALL SE = UPDATE, MERGE, EXPLAIN PLAN, DELETE, INSERT, CALL, SELECT (MERGE/EXPLAIN PLAN Oracle-style hain).
- CARS = COMMIT, AUTOCOMMIT, ROLLBACK, SAVEPOINT (MySQL me autocommit ek setting hai).
- nb2cd = Numeric, Boolean, Binary, Character, Date.
- Execution order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.
- Normal forms: the key, the whole key, nothing but the key.
