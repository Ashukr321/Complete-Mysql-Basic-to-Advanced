# Table Operations

Tables banao, unhe inspect karo, ALTER se columns badlo, rename, copy aur remove karo, aur DROP vs TRUNCATE vs DELETE samjho.

## Kya aur kyun

Table school ke attendance register jaisi hai: column headings (Roll No, Name, Class) register print hote waqt fix ho jaati hain, aur har student ek row hai. Table operations **register ke baare mein** hain: naya print karna, column jodna, naam badalna, saare pages phaadna, ya poora register phenk dena. Rows bharna [INSERT, UPDATE, DELETE](06-insert-update-delete.md) mein hai.

Saare examples ek database ke andar chalte hain:

```sql
CREATE DATABASE IF NOT EXISTS company;
USE company;
```

## CREATE TABLE

```sql
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE employees (
  emp_id     INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  dept_id    INT,
  salary     DECIMAL(10,2) DEFAULT 30000,
  manager_id INT,
  hire_date  DATE,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
```

Column definition ke hisse:

| Hissa | Example | Matlab |
|---|---|---|
| Name | `salary` | Column ka naam |
| Data type | `DECIMAL(10,2)` | Dekho [Data types](03-data-types.md) |
| Constraints | `NOT NULL`, `UNIQUE`, `PRIMARY KEY` | Rules, dekho [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| Default | `DEFAULT 30000` | Value na di jaaye to yeh use hoti hai |
| Extra | `AUTO_INCREMENT` | Auto-numbering |

Scripts mein "Table already exists" error se bachne ke liye `CREATE TABLE IF NOT EXISTS employees (...)` use karo.

## SHOW TABLES

```sql
SHOW TABLES;
```

| Tables_in_company |
|---|
| departments |
| employees |

## DESCRIBE

`DESCRIBE` (ya `DESC`, ya `SHOW COLUMNS FROM`) structure dikhata hai.

```sql
DESCRIBE employees;
```

| Field | Type | Null | Key | Default | Extra |
|---|---|---|---|---|---|
| emp_id | int | NO | PRI | NULL | auto_increment |
| name | varchar(100) | NO |  | NULL |  |
| dept_id | int | YES | MUL | NULL |  |
| salary | decimal(10,2) | YES |  | 30000.00 |  |
| manager_id | int | YES |  | NULL |  |
| hire_date | date | YES |  | NULL |  |

`Key` values: `PRI` = primary key, `UNI` = unique, `MUL` = non-unique index (yahan foreign key ke liye bana).

## SHOW CREATE TABLE

Woh exact DDL dikhata hai jisse MySQL table dobara bana sakta hai, engine, charset aur constraint names ke saath.

```sql
SHOW CREATE TABLE departments;
```

| Table | Create Table |
|---|---|
| departments | CREATE TABLE \`departments\` ( \`dept_id\` int NOT NULL, \`dept_name\` varchar(50) NOT NULL, PRIMARY KEY (\`dept_id\`), UNIQUE KEY \`dept_name\` (\`dept_name\`) ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci |

> **Tip:** Auto-generated foreign key names (jaise `employees_ibfk_1`) drop karne se pehle `SHOW CREATE TABLE` se dhoondho.

## ALTER TABLE

ALTER existing table ko uska data khoye bina badalta hai.

| Clause | Kaam | Type badal sakta hai? | Rename kar sakta hai? |
|---|---|---|---|
| ADD COLUMN | Naya column | - | - |
| MODIFY COLUMN | Type / constraints badlo | Haan | Nahi |
| CHANGE COLUMN | Rename aur redefine | Haan | Haan (type dobara likhna padta hai) |
| RENAME COLUMN | Sirf rename (MySQL 8) | Nahi | Haan |
| DROP COLUMN | Column aur uska data hatao | - | - |

```sql
-- ADD: naya column end mein, ya chosen position par
ALTER TABLE employees ADD COLUMN email VARCHAR(100);
ALTER TABLE employees ADD COLUMN phone CHAR(10) AFTER name;
ALTER TABLE employees ADD COLUMN code INT FIRST;

-- MODIFY: type ya constraint badlo, naam wahi
ALTER TABLE employees MODIFY COLUMN email VARCHAR(150) NOT NULL;

-- CHANGE: rename aur type ek saath
ALTER TABLE employees CHANGE COLUMN phone mobile VARCHAR(15);

-- RENAME COLUMN: sirf rename
ALTER TABLE employees RENAME COLUMN mobile TO contact_no;

-- DROP: column hatao
ALTER TABLE employees DROP COLUMN code;
```

Ek statement mein kai changes (fast, ek hi baar table rebuild):

```sql
ALTER TABLE employees
  ADD COLUMN city VARCHAR(50) DEFAULT 'Delhi',
  DROP COLUMN contact_no,
  MODIFY COLUMN name VARCHAR(120) NOT NULL;
```

Doosre common ALTERs:

```sql
ALTER TABLE employees ADD CONSTRAINT chk_salary CHECK (salary > 0);
ALTER TABLE employees ALTER COLUMN salary SET DEFAULT 35000;
ALTER TABLE employees ADD INDEX idx_name (name);
ALTER TABLE employees AUTO_INCREMENT = 1000;
```

> **Note:** Chhote type mein `MODIFY` (jaise VARCHAR(150) se VARCHAR(10)) strict mode mein fail hota hai agar existing data fit na ho. Pehle `SELECT MAX(CHAR_LENGTH(email)) FROM employees;` se check karo.

## RENAME TABLE

```sql
RENAME TABLE employees TO staff;
-- yahi kaam:
ALTER TABLE staff RENAME TO employees;
-- do tables atomically swap karo:
RENAME TABLE employees TO employees_old, employees_new TO employees;
```

Swap trick se rebuilt copy ko bina downtime ke replace karte hain.

## Tables copy karna

### CREATE TABLE ... AS SELECT (CTAS)

Query result se table banata hai: columns aur data, par primary key, indexes, foreign keys ya AUTO_INCREMENT **nahi**.

```sql
CREATE TABLE high_earners AS
SELECT emp_id, name, salary FROM employees WHERE salary > 60000;

SELECT * FROM high_earners;
```

| emp_id | name | salary |
|---|---|---|
| 2 | Priya | 75000.00 |
| 3 | Rahul | 82000.00 |

Query se khaali structure copy: `CREATE TABLE emp_blank AS SELECT * FROM employees WHERE 1 = 0;`

### CREATE TABLE ... LIKE

Poora structure indexes aur AUTO_INCREMENT **ke saath** copy karta hai, par data nahi.

```sql
CREATE TABLE employees_backup LIKE employees;
INSERT INTO employees_backup SELECT * FROM employees;
```

| Method | Data copy | Indexes / PK copy | Foreign keys copy |
|---|---|---|---|
| CREATE TABLE ... AS SELECT | Haan | Nahi | Nahi |
| CREATE TABLE ... LIKE | Nahi | Haan | Nahi |
| LIKE + INSERT ... SELECT | Haan | Haan | Nahi |

## Temporary tables

Temporary table sirf aapke **session** (connection) tak rehti hai. Disconnect hote hi apne aap drop ho jaati hai, aur doosre sessions use nahi dekh sakte, same naam ho tab bhi.

```sql
CREATE TEMPORARY TABLE temp_dept_salary AS
SELECT dept_id, SUM(salary) AS total_salary
FROM employees
GROUP BY dept_id;

SELECT * FROM temp_dept_salary;
```

| dept_id | total_salary |
|---|---|
| 1 | 95000.00 |
| 2 | 157000.00 |

```sql
DROP TEMPORARY TABLE IF EXISTS temp_dept_salary;
```

| Point | Temporary table |
|---|---|
| Kise dikhti hai | Sirf us session ko jisne banayi |
| Lifetime | DROP ya session khatam hone tak |
| SHOW TABLES | List nahi hoti |
| Real table jaisa naam | Us session mein real table ko chhupa deti hai |
| Use | Reports, batch jobs mein intermediate results |

> **Tip:** Hamesha `DROP TEMPORARY TABLE` likho, sirf `DROP TABLE` nahi, taaki galti se real table drop na ho.

Ek query ke liye CTE aksar zyada clean hota hai; dekho [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md).

## DROP vs TRUNCATE vs DELETE

Register wali analogy: DELETE chuni hui lines ek ek karke mitata hai; TRUNCATE saare pages phaad deta hai par cover rakhta hai; DROP poora register dustbin mein phenk deta hai.

```sql
DELETE FROM employees WHERE dept_id = 3;  -- chuni hui rows
DELETE FROM employees;                    -- saari rows, ek ek karke
TRUNCATE TABLE employees;                 -- saari rows, turant
DROP TABLE employees;                     -- table gayab
DROP TABLE IF EXISTS employees;
```

| Point | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML | DDL | DDL |
| Kya hatata hai | Kuch ya saari rows | Saari rows | Rows + structure + indexes + triggers |
| WHERE allowed | Haan | Nahi | Nahi |
| Rollback | Haan (transaction mein) | Nahi | Nahi |
| Badi tables par speed | Slow (row by row, logged) | Bahut fast | Bahut fast |
| AUTO_INCREMENT | Ginti chalti rehti hai | Start par reset | Gayab |
| DELETE triggers fire | Haan | Nahi | Nahi |
| Doosri table se FK reference wali table | Allowed agar rows referenced nahi | Fail | Fail (pehle child drop karo) |

> **Interview tip:** Yeh sabse zyada poochhe jaane wale SQL sawalon mein se hai. Yaad rakho: DELETE = DML, WHERE laga sakte, rollback ho sakta, slow. TRUNCATE = DDL, saari rows, id reset, fast. DROP = table hi hata deta hai.

## Common mistakes

- Poora type dobara likhe bina `CHANGE` use karna (har baar type chahiye).
- CTAS se primary key aur AUTO_INCREMENT copy hone ki umeed karna.
- `TRUNCATE` chalakar `ROLLBACK` ki umeed karna.
- Temporary table ke naam par `DROP TABLE` likhna jab same naam ki real table bhi ho.
- Badi table par kai alag ALTERs chalana ek combined ALTER ki jagah.
- Aisi parent table drop karna jise doosri tables foreign keys se refer karti hain.

## Interview questions

**Q1. ALTER TABLE mein MODIFY aur CHANGE mein fark?**
MODIFY definition badalta hai par naam wahi rakhta hai. CHANGE ek saath rename aur redefine kar sakta hai aur poora type maangta hai. MySQL 8 mein sirf rename ke liye RENAME COLUMN bhi hai.

**Q2. DELETE vs TRUNCATE vs DROP?**
DELETE chuni hui rows hatata hai (DML, rollback possible). TRUNCATE saari rows fast hatata hai aur AUTO_INCREMENT reset karta hai (DDL). DROP table ka structure aur data hata deta hai (DDL).

**Q3. Table ko data ke saath aur bina data ke copy kaise karte ho?**
Structure ke liye `CREATE TABLE new LIKE old`; data ke liye `INSERT INTO new SELECT * FROM old` jodo. CTAS data copy karta hai par keys nahi.

**Q4. Temporary table kya hai?**
Session-scoped table jo session khatam hote hi gayab ho jaati hai aur doosre sessions ko nahi dikhti.

**Q5. Table ka structure kaise dekhte ho?**
`DESCRIBE table`, `SHOW COLUMNS FROM table`, ya poore DDL ke liye `SHOW CREATE TABLE table`.

## Quick recap

- `CREATE TABLE [IF NOT EXISTS]`, `SHOW TABLES`, `DESCRIBE`, `SHOW CREATE TABLE`.
- ALTER: ADD, MODIFY (type), CHANGE (rename + type), RENAME COLUMN, DROP COLUMN.
- `RENAME TABLE a TO b` tables ko atomically swap kar sakta hai.
- CTAS data copy karta hai, keys nahi; LIKE indexes ke saath structure copy karta hai, data nahi.
- Temporary tables per-session hain aur apne aap drop hoti hain.
- DELETE (DML, WHERE, rollback) vs TRUNCATE (DDL, saari rows, id reset) vs DROP (table gayab).
