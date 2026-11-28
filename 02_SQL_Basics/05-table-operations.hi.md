# Table Operations

Tables बनाएँ, उनकी जाँच करें, ALTER से columns बदलें, नाम बदलें, copy करें और हटाएँ, और DROP vs TRUNCATE vs DELETE समझें।

## क्या और क्यों

Table स्कूल के attendance register जैसी है: column headings (Roll No, Name, Class) register छपते समय तय हो जाती हैं, और हर student एक row है। Table operations **register के बारे में** हैं: नया छापना, column जोड़ना, नाम बदलना, सारे पन्ने फाड़ना, या पूरा register फेंक देना। Rows भरना [INSERT, UPDATE, DELETE](06-insert-update-delete.md) में है।

सारे उदाहरण एक database के अंदर चलते हैं:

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

Column definition के हिस्से:

| हिस्सा | उदाहरण | अर्थ |
|---|---|---|
| Name | `salary` | Column का नाम |
| Data type | `DECIMAL(10,2)` | देखें [Data types](03-data-types.md) |
| Constraints | `NOT NULL`, `UNIQUE`, `PRIMARY KEY` | नियम, देखें [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| Default | `DEFAULT 30000` | Value न दी जाए तो यह इस्तेमाल होती है |
| Extra | `AUTO_INCREMENT` | अपने-आप numbering |

Scripts में "Table already exists" error से बचने के लिए `CREATE TABLE IF NOT EXISTS employees (...)` इस्तेमाल करें।

## SHOW TABLES

```sql
SHOW TABLES;
```

| Tables_in_company |
|---|
| departments |
| employees |

## DESCRIBE

`DESCRIBE` (या `DESC`, या `SHOW COLUMNS FROM`) structure दिखाता है।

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

`Key` values: `PRI` = primary key, `UNI` = unique, `MUL` = non-unique index (यहाँ foreign key के लिए बना)।

## SHOW CREATE TABLE

वह सटीक DDL दिखाता है जिससे MySQL table दोबारा बना सकता है, engine, charset और constraint names के साथ।

```sql
SHOW CREATE TABLE departments;
```

| Table | Create Table |
|---|---|
| departments | CREATE TABLE \`departments\` ( \`dept_id\` int NOT NULL, \`dept_name\` varchar(50) NOT NULL, PRIMARY KEY (\`dept_id\`), UNIQUE KEY \`dept_name\` (\`dept_name\`) ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci |

> **Tip:** अपने-आप बने foreign key names (जैसे `employees_ibfk_1`) drop करने से पहले `SHOW CREATE TABLE` से ढूँढें।

## ALTER TABLE

ALTER मौजूदा table को उसका data खोए बिना बदलता है।

| Clause | काम | Type बदल सकता है? | नाम बदल सकता है? |
|---|---|---|---|
| ADD COLUMN | नया column | - | - |
| MODIFY COLUMN | Type / constraints बदलें | हाँ | नहीं |
| CHANGE COLUMN | नाम और परिभाषा दोनों | हाँ | हाँ (type दोबारा लिखना पड़ता है) |
| RENAME COLUMN | सिर्फ नाम (MySQL 8) | नहीं | हाँ |
| DROP COLUMN | Column और उसका data हटाएँ | - | - |

```sql
-- ADD: नया column अंत में, या चुनी हुई जगह पर
ALTER TABLE employees ADD COLUMN email VARCHAR(100);
ALTER TABLE employees ADD COLUMN phone CHAR(10) AFTER name;
ALTER TABLE employees ADD COLUMN code INT FIRST;

-- MODIFY: type या constraint बदलें, नाम वही
ALTER TABLE employees MODIFY COLUMN email VARCHAR(150) NOT NULL;

-- CHANGE: नाम और type एक साथ
ALTER TABLE employees CHANGE COLUMN phone mobile VARCHAR(15);

-- RENAME COLUMN: सिर्फ नाम
ALTER TABLE employees RENAME COLUMN mobile TO contact_no;

-- DROP: column हटाएँ
ALTER TABLE employees DROP COLUMN code;
```

एक statement में कई बदलाव (तेज़, एक ही बार table rebuild):

```sql
ALTER TABLE employees
  ADD COLUMN city VARCHAR(50) DEFAULT 'Delhi',
  DROP COLUMN contact_no,
  MODIFY COLUMN name VARCHAR(120) NOT NULL;
```

अन्य आम ALTERs:

```sql
ALTER TABLE employees ADD CONSTRAINT chk_salary CHECK (salary > 0);
ALTER TABLE employees ALTER COLUMN salary SET DEFAULT 35000;
ALTER TABLE employees ADD INDEX idx_name (name);
ALTER TABLE employees AUTO_INCREMENT = 1000;
```

> **Note:** छोटे type में `MODIFY` (जैसे VARCHAR(150) से VARCHAR(10)) strict mode में fail होता है अगर मौजूदा data फिट न हो। पहले `SELECT MAX(CHAR_LENGTH(email)) FROM employees;` से जाँचें।

## RENAME TABLE

```sql
RENAME TABLE employees TO staff;
-- यही काम:
ALTER TABLE staff RENAME TO employees;
-- दो tables को atomically बदलें:
RENAME TABLE employees TO employees_old, employees_new TO employees;
```

Swap trick से नई बनी copy को बिना downtime के बदलते हैं।

## Tables copy करना

### CREATE TABLE ... AS SELECT (CTAS)

Query result से table बनाता है: columns और data, पर primary key, indexes, foreign keys या AUTO_INCREMENT **नहीं**।

```sql
CREATE TABLE high_earners AS
SELECT emp_id, name, salary FROM employees WHERE salary > 60000;

SELECT * FROM high_earners;
```

| emp_id | name | salary |
|---|---|---|
| 2 | Priya | 75000.00 |
| 3 | Rahul | 82000.00 |

Query से खाली structure copy: `CREATE TABLE emp_blank AS SELECT * FROM employees WHERE 1 = 0;`

### CREATE TABLE ... LIKE

पूरा structure indexes और AUTO_INCREMENT **के साथ** copy करता है, पर data नहीं।

```sql
CREATE TABLE employees_backup LIKE employees;
INSERT INTO employees_backup SELECT * FROM employees;
```

| तरीका | Data copy | Indexes / PK copy | Foreign keys copy |
|---|---|---|---|
| CREATE TABLE ... AS SELECT | हाँ | नहीं | नहीं |
| CREATE TABLE ... LIKE | नहीं | हाँ | नहीं |
| LIKE + INSERT ... SELECT | हाँ | हाँ | नहीं |

## Temporary tables

Temporary table सिर्फ आपके **session** (connection) तक रहती है। Disconnect होते ही अपने-आप drop हो जाती है, और दूसरे sessions उसे नहीं देख सकते, नाम एक जैसा हो तब भी।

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

| बिंदु | Temporary table |
|---|---|
| किसे दिखती है | सिर्फ उस session को जिसने बनाई |
| जीवनकाल | DROP या session खत्म होने तक |
| SHOW TABLES | सूची में नहीं आती |
| असली table जैसा नाम | उस session में असली table को छिपा देती है |
| उपयोग | Reports, batch jobs में बीच के results |

> **Tip:** हमेशा `DROP TEMPORARY TABLE` लिखें, सिर्फ `DROP TABLE` नहीं, ताकि गलती से असली table drop न हो।

एक query के लिए CTE अक्सर ज़्यादा साफ होता है; देखें [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md)।

## DROP vs TRUNCATE vs DELETE

Register वाला उदाहरण: DELETE चुनी हुई lines एक-एक करके मिटाता है; TRUNCATE सारे पन्ने फाड़ देता है पर cover रखता है; DROP पूरा register कूड़ेदान में फेंक देता है।

```sql
DELETE FROM employees WHERE dept_id = 3;  -- चुनी हुई rows
DELETE FROM employees;                    -- सारी rows, एक-एक करके
TRUNCATE TABLE employees;                 -- सारी rows, तुरंत
DROP TABLE employees;                     -- table गायब
DROP TABLE IF EXISTS employees;
```

| बिंदु | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| प्रकार | DML | DDL | DDL |
| क्या हटाता है | कुछ या सारी rows | सारी rows | Rows + structure + indexes + triggers |
| WHERE की अनुमति | हाँ | नहीं | नहीं |
| Rollback | हाँ (transaction में) | नहीं | नहीं |
| बड़ी tables पर speed | धीमा (row-by-row, logged) | बहुत तेज़ | बहुत तेज़ |
| AUTO_INCREMENT | गिनती चलती रहती है | शुरुआत पर reset | गायब |
| DELETE triggers चलते हैं | हाँ | नहीं | नहीं |
| दूसरी table से FK reference वाली table | अनुमति, अगर rows referenced नहीं | Fail | Fail (पहले child drop करें) |

> **Interview tip:** यह सबसे ज़्यादा पूछे जाने वाले SQL सवालों में से है। याद रखें: DELETE = DML, WHERE लगा सकते हैं, rollback हो सकता है, धीमा। TRUNCATE = DDL, सारी rows, id reset, तेज़। DROP = table ही हटा देता है।

## आम गलतियाँ

- पूरा type दोबारा लिखे बिना `CHANGE` इस्तेमाल करना (हर बार type चाहिए)।
- CTAS से primary key और AUTO_INCREMENT copy होने की उम्मीद करना।
- `TRUNCATE` चलाकर `ROLLBACK` की उम्मीद करना।
- Temporary table के नाम पर `DROP TABLE` लिखना जब उसी नाम की असली table भी हो।
- बड़ी table पर कई अलग ALTERs चलाना, एक संयुक्त ALTER की जगह।
- ऐसी parent table drop करना जिसे दूसरी tables foreign keys से refer करती हैं।

## Interview questions

**Q1. ALTER TABLE में MODIFY और CHANGE में अंतर?**
MODIFY परिभाषा बदलता है पर नाम वही रखता है। CHANGE एक साथ नाम और परिभाषा बदल सकता है और पूरा type माँगता है। MySQL 8 में सिर्फ नाम बदलने के लिए RENAME COLUMN भी है।

**Q2. DELETE vs TRUNCATE vs DROP?**
DELETE चुनी हुई rows हटाता है (DML, rollback संभव)। TRUNCATE सारी rows तेज़ी से हटाता है और AUTO_INCREMENT reset करता है (DDL)। DROP table का structure और data हटा देता है (DDL)।

**Q3. Table को data के साथ और बिना data के copy कैसे करते हैं?**
Structure के लिए `CREATE TABLE new LIKE old`; data के लिए `INSERT INTO new SELECT * FROM old` जोड़ें। CTAS data copy करता है पर keys नहीं।

**Q4. Temporary table क्या है?**
Session तक सीमित table जो session खत्म होते ही गायब हो जाती है और दूसरे sessions को नहीं दिखती।

**Q5. Table का structure कैसे देखते हैं?**
`DESCRIBE table`, `SHOW COLUMNS FROM table`, या पूरे DDL के लिए `SHOW CREATE TABLE table`।

## Quick recap

- `CREATE TABLE [IF NOT EXISTS]`, `SHOW TABLES`, `DESCRIBE`, `SHOW CREATE TABLE`।
- ALTER: ADD, MODIFY (type), CHANGE (नाम + type), RENAME COLUMN, DROP COLUMN।
- `RENAME TABLE a TO b` tables को atomically बदल सकता है।
- CTAS data copy करता है, keys नहीं; LIKE indexes के साथ structure copy करता है, data नहीं।
- Temporary tables हर session की अपनी होती हैं और अपने-आप drop होती हैं।
- DELETE (DML, WHERE, rollback) vs TRUNCATE (DDL, सारी rows, id reset) vs DROP (table गायब)।
