# SQL Command Types

SQL commands paanch families mein bate hain: DDL, DML, DQL, DCL aur TCL. Family pata ho to samajh aata hai command kya badalta hai aur undo ho sakta hai ya nahi.

![Types of SQL commands](../types-of-tcl-commands.webp)

## Kya aur kyun

Ek library chalane ke baare mein socho:

| Library ka kaam | SQL family |
|---|---|
| Shelves banana, sections par label lagana, shelf hatana | DDL (structure) |
| Shelves par books add, edit, remove karna | DML (data) |
| Reader ka catalogue mein search karna | DQL (padhna) |
| Member ko library card dena ya wapas lena | DCL (permissions) |
| "Yeh entries ka batch final karo" ya "pichla batch undo karo" | TCL (transactions) |

Interviewers poochte hain "TRUNCATE DDL hai ya DML?" ya "DROP ko rollback kar sakte ho?" Family dono ka jawab deti hai.

## Overview

| Family | Full form | Kis par kaam | Main commands | Auto-commit? |
|---|---|---|---|---|
| DDL | Data Definition Language | Structure (schema) | CREATE, ALTER, DROP, TRUNCATE, RENAME, COMMENT | Haan, implicit commit |
| DML | Data Manipulation Language | Rows (data) | INSERT, UPDATE, DELETE, (MERGE, CALL) | Nahi, rollback ho sakta hai |
| DQL | Data Query Language | Rows padhna | SELECT | Lagu nahi |
| DCL | Data Control Language | Permissions | GRANT, REVOKE | Haan, implicit commit |
| TCL | Transaction Control Language | Transactions | COMMIT, ROLLBACK, SAVEPOINT, SET autocommit | Commits control karta hai |

## Owner ke memory tricks

| Family | Mnemonic | Matlab |
|---|---|---|
| DDL | **TCCARD** | TRUNCATE, COMMENT, CREATE, ALTER, RENAME, DROP |
| DML | **UMEDI CALL SE** | UPDATE, MERGE, EXPLAIN PLAN, DELETE, INSERT, CALL, SELECT |
| TCL | **CARS** | COMMIT, AUTOCOMMIT, ROLLBACK, SAVEPOINT |

> **Note:** DML wala mnemonic Oracle-style classification se aata hai, jahan SELECT aur EXPLAIN PLAN ko DML mein rakha jaata hai. Zyada tar MySQL material SELECT ko alag DQL mein rakhta hai. MySQL mein `MERGE` nahi hai (`INSERT ... ON DUPLICATE KEY UPDATE` use karo) aur `EXPLAIN PLAN` ki jagah `EXPLAIN` hai. Mnemonic yaad rakho, par interview mein "SELECT DQL hai" bolo jab tak Oracle ke baare mein na poocha jaaye.

Aur tricks [Memory tricks](../13_Interview_Revision/03-memory-tricks.md) mein.

## DDL: Data Definition Language

DDL **structure** define ya change karta hai: databases, tables, columns, indexes, views.

```sql
-- CREATE: naya object banao
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50) NOT NULL
);

-- ALTER: existing object badlo
ALTER TABLE departments ADD COLUMN location VARCHAR(50);

-- RENAME: naya naam do
RENAME TABLE departments TO dept;

-- COMMENT: description jodo
ALTER TABLE dept COMMENT = 'Company departments';

-- TRUNCATE: saari rows hatao, structure rakho
TRUNCATE TABLE dept;

-- DROP: object poori tarah hatao
DROP TABLE dept;
```

| Command | Effect |
|---|---|
| CREATE | Naya database / table / view / index |
| ALTER | Columns aur constraints add, change ya drop |
| RENAME | Table ka naam badlo |
| COMMENT | Table ya column par note store karo |
| TRUNCATE | Table ko fast khaali karo, AUTO_INCREMENT reset |
| DROP | Object aur uska data delete |

> **Interview tip:** MySQL mein DDL statements **implicit commit** karte hain. Koi open transaction pehle commit ho jaata hai, aur DDL khud rollback nahi hota.

## DML: Data Manipulation Language

DML tables ke andar ki **rows** badalta hai.

```sql
-- INSERT: rows add karo
INSERT INTO departments VALUES (1, 'HR'), (2, 'IT');

-- UPDATE: rows badlo
UPDATE departments SET dept_name = 'Tech' WHERE dept_id = 2;

-- DELETE: rows hatao
DELETE FROM departments WHERE dept_id = 1;

-- CALL: stored procedure chalao
CALL get_department(2);
```

Iske baad `SELECT * FROM departments;` deta hai:

| dept_id | dept_name |
|---|---|
| 2 | Tech |

MySQL ka MERGE (upsert) wala version:

```sql
INSERT INTO departments (dept_id, dept_name) VALUES (2, 'IT')
ON DUPLICATE KEY UPDATE dept_name = VALUES(dept_name);
```

Details [INSERT, UPDATE, DELETE](06-insert-update-delete.md) mein. Stored procedures [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md) mein.

## DQL: Data Query Language

DQL sirf **padhta** hai. Iska ek hi command hai: SELECT.

```sql
SELECT dept_id, dept_name
FROM departments
WHERE dept_id > 0
ORDER BY dept_name;
```

| dept_id | dept_name |
|---|---|
| 2 | Tech |

`EXPLAIN` dikhata hai MySQL query kaise chalayega, data badle bina:

```sql
EXPLAIN SELECT * FROM departments WHERE dept_id = 2;
```

| id | select_type | table | type | key | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | departments | const | PRIMARY | 1 |

SELECT poora [SELECT and DISTINCT](../03_Querying_Data/01-select-and-distinct.md) mein hai.

## DCL: Data Control Language

DCL **permissions** deta ya hatata hai.

```sql
CREATE USER 'intern'@'localhost' IDENTIFIED BY 'Str0ng#Pass';

-- GRANT: permission do
GRANT SELECT, INSERT ON company.employees TO 'intern'@'localhost';

-- REVOKE: permission wapas lo
REVOKE INSERT ON company.employees FROM 'intern'@'localhost';

SHOW GRANTS FOR 'intern'@'localhost';
```

| Grants for intern@localhost |
|---|
| GRANT USAGE ON \*.\* TO `intern`@`localhost` |
| GRANT SELECT ON `company`.`employees` TO `intern`@`localhost` |

Aur [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md) mein.

## TCL: Transaction Control Language

TCL DML statements ko ek transaction mein group karta hai: ya sab success, ya kuch nahi. Classic example: bank transfer.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE acc_id = 1;
SAVEPOINT after_debit;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 2;
-- kuch galat laga? sirf savepoint tak wapas jao
ROLLBACK TO after_debit;
-- ya sab undo karo
ROLLBACK;
-- ya permanent kar do
COMMIT;
```

| Command | Matlab |
|---|---|
| START TRANSACTION / BEGIN | Transaction kholo |
| COMMIT | Saare changes permanently save |
| ROLLBACK | Start se ab tak ke saare changes undo |
| SAVEPOINT name | Transaction ke andar ek point mark karo |
| ROLLBACK TO name | Sirf us savepoint tak undo |
| SET autocommit = 0/1 | Auto-commit off/on (default 1 = on) |

```sql
SELECT @@autocommit;
```

| @@autocommit |
|---|
| 1 |

> **Note:** autocommit = 1 ho to har DML statement turant commit ho jaata hai, jab tak aap explicitly transaction start na karo.

Deep dive [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md) aur [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md) mein.

## Kya rollback ho sakta hai?

| Statement | Family | Rollback possible? |
|---|---|---|
| INSERT / UPDATE / DELETE | DML | Haan, transaction ke andar |
| SELECT | DQL | Rollback karne ko kuch nahi |
| TRUNCATE | DDL | Nahi |
| DROP / CREATE / ALTER | DDL | Nahi |
| GRANT / REVOKE | DCL | Nahi |

## Common mistakes

- TRUNCATE ko DML bolna. Yeh DDL hai, kyunki andar se table recreate karta hai.
- Umeed karna ki `ROLLBACK` se `DROP TABLE` undo ho jayega.
- Transaction ke beech mein `ALTER TABLE` chalana aur hairan hona ki pehle ke updates commit ho gaye.
- Maan lena ki MySQL `MERGE` support karta hai; nahi karta.
- Bhool jaana ki autocommit default ON hai, to galat UPDATE turant save ho jaata hai.

## Interview questions

**Q1. SQL commands ke types kya hain?**
DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK, SAVEPOINT).

**Q2. TRUNCATE DDL hai ya DML? Kyun?**
DDL. Yeh row by row delete nahi karta, table storage ko deallocate karke recreate karta hai, auto-commit karta hai aur AUTO_INCREMENT reset karta hai.

**Q3. Kya MySQL mein DDL rollback ho sakta hai?**
Nahi. DDL apne pehle aur baad mein implicit commit karta hai.

**Q4. DCL aur TCL mein fark?**
DCL control karta hai kaun data access kar sakta hai (GRANT/REVOKE). TCL control karta hai changes kab permanent honge (COMMIT/ROLLBACK).

**Q5. SAVEPOINT kya hai?**
Transaction ke andar ek named marker, jisse `ROLLBACK TO name` se uska ek hissa undo kar sakte ho.

## Quick recap

- Paanch families: DDL structure, DML data, DQL read, DCL permissions, TCL transactions.
- DDL = TCCARD, DML = UMEDI CALL SE, TCL = CARS.
- MySQL mein SELECT ko aam taur par DQL kehte hain; MERGE exist nahi karta.
- DDL aur DCL auto-commit karte hain; DML transaction ke andar rollback ho sakta hai.
- TRUNCATE DDL hai.
- autocommit default ON hai.
