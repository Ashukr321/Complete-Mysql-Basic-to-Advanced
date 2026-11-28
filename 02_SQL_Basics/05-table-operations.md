# Table Operations

Create tables, inspect them, change their columns with ALTER, rename, copy and remove them, and understand DROP vs TRUNCATE vs DELETE.

## What and why

A table is like a school attendance register: the column headings (Roll No, Name, Class) are fixed when the register is printed, and each student is one row. Table operations are about the **register itself**: printing a new one, adding a column, renaming it, tearing out all pages, or throwing it away. Filling rows is covered in [INSERT, UPDATE, DELETE](06-insert-update-delete.md).

All examples run inside a database:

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

Anatomy of a column definition:

| Part | Example | Meaning |
|---|---|---|
| Name | `salary` | Column name |
| Data type | `DECIMAL(10,2)` | See [Data types](03-data-types.md) |
| Constraints | `NOT NULL`, `UNIQUE`, `PRIMARY KEY` | Rules, see [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| Default | `DEFAULT 30000` | Value used when none is given |
| Extra | `AUTO_INCREMENT` | Auto-numbering |

Use `CREATE TABLE IF NOT EXISTS employees (...)` in scripts to avoid "Table already exists" errors.

## SHOW TABLES

```sql
SHOW TABLES;
```

| Tables_in_company |
|---|
| departments |
| employees |

## DESCRIBE

`DESCRIBE` (or `DESC`, or `SHOW COLUMNS FROM`) shows the structure.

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

`Key` values: `PRI` = primary key, `UNI` = unique, `MUL` = non-unique index (here created for the foreign key).

## SHOW CREATE TABLE

Shows the exact DDL MySQL would use to recreate the table, including engine, charset and constraint names.

```sql
SHOW CREATE TABLE departments;
```

| Table | Create Table |
|---|---|
| departments | CREATE TABLE \`departments\` ( \`dept_id\` int NOT NULL, \`dept_name\` varchar(50) NOT NULL, PRIMARY KEY (\`dept_id\`), UNIQUE KEY \`dept_name\` (\`dept_name\`) ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci |

> **Tip:** Use `SHOW CREATE TABLE` to find auto-generated foreign key names (like `employees_ibfk_1`) before dropping them.

## ALTER TABLE

ALTER changes an existing table without losing its data.

| Clause | Purpose | Can change type? | Can rename? |
|---|---|---|---|
| ADD COLUMN | New column | - | - |
| MODIFY COLUMN | Change type / constraints | Yes | No |
| CHANGE COLUMN | Rename and redefine | Yes | Yes (must repeat type) |
| RENAME COLUMN | Only rename (MySQL 8) | No | Yes |
| DROP COLUMN | Remove column and its data | - | - |

```sql
-- ADD: new column at the end, or at a chosen position
ALTER TABLE employees ADD COLUMN email VARCHAR(100);
ALTER TABLE employees ADD COLUMN phone CHAR(10) AFTER name;
ALTER TABLE employees ADD COLUMN code INT FIRST;

-- MODIFY: change type or constraint, keep the name
ALTER TABLE employees MODIFY COLUMN email VARCHAR(150) NOT NULL;

-- CHANGE: rename and (re)define the type together
ALTER TABLE employees CHANGE COLUMN phone mobile VARCHAR(15);

-- RENAME COLUMN: rename only
ALTER TABLE employees RENAME COLUMN mobile TO contact_no;

-- DROP: remove the column
ALTER TABLE employees DROP COLUMN code;
```

Several changes in one statement (faster, one table rebuild):

```sql
ALTER TABLE employees
  ADD COLUMN city VARCHAR(50) DEFAULT 'Delhi',
  DROP COLUMN contact_no,
  MODIFY COLUMN name VARCHAR(120) NOT NULL;
```

Other common ALTERs:

```sql
ALTER TABLE employees ADD CONSTRAINT chk_salary CHECK (salary > 0);
ALTER TABLE employees ALTER COLUMN salary SET DEFAULT 35000;
ALTER TABLE employees ADD INDEX idx_name (name);
ALTER TABLE employees AUTO_INCREMENT = 1000;
```

> **Note:** `MODIFY` to a smaller type (e.g. VARCHAR(150) to VARCHAR(10)) fails in strict mode if existing data does not fit. Check with `SELECT MAX(CHAR_LENGTH(email)) FROM employees;` first.

## RENAME TABLE

```sql
RENAME TABLE employees TO staff;
-- same thing:
ALTER TABLE staff RENAME TO employees;
-- swap two tables atomically:
RENAME TABLE employees TO employees_old, employees_new TO employees;
```

The swap trick is used to replace a table with a rebuilt copy with no downtime.

## Copying tables

### CREATE TABLE ... AS SELECT (CTAS)

Creates a table from a query result: columns and data, but **not** the primary key, indexes, foreign keys or AUTO_INCREMENT.

```sql
CREATE TABLE high_earners AS
SELECT emp_id, name, salary FROM employees WHERE salary > 60000;

SELECT * FROM high_earners;
```

| emp_id | name | salary |
|---|---|---|
| 2 | Priya | 75000.00 |
| 3 | Rahul | 82000.00 |

Empty copy of structure from a query: `CREATE TABLE emp_blank AS SELECT * FROM employees WHERE 1 = 0;`

### CREATE TABLE ... LIKE

Copies the full structure **with** indexes and AUTO_INCREMENT, but no data.

```sql
CREATE TABLE employees_backup LIKE employees;
INSERT INTO employees_backup SELECT * FROM employees;
```

| Method | Copies data | Copies indexes / PK | Copies foreign keys |
|---|---|---|---|
| CREATE TABLE ... AS SELECT | Yes | No | No |
| CREATE TABLE ... LIKE | No | Yes | No |
| LIKE + INSERT ... SELECT | Yes | Yes | No |

## Temporary tables

A temporary table lives only for your **session** (connection). It is dropped automatically when you disconnect, and other sessions cannot see it, even with the same name.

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
| Visible to | Only the session that created it |
| Lifetime | Until DROP or session ends |
| SHOW TABLES | Not listed |
| Same name as a real table | Hides the real table in that session |
| Use | Intermediate results in reports, batch jobs |

> **Tip:** Always write `DROP TEMPORARY TABLE`, not just `DROP TABLE`, so you can never drop the real table by mistake.

For one query, a CTE is often cleaner; see [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md).

## DROP vs TRUNCATE vs DELETE

Analogy with the register: DELETE erases chosen lines one by one; TRUNCATE tears out all pages but keeps the cover; DROP throws the whole register in the bin.

```sql
DELETE FROM employees WHERE dept_id = 3;  -- chosen rows
DELETE FROM employees;                    -- all rows, one by one
TRUNCATE TABLE employees;                 -- all rows, instant
DROP TABLE employees;                     -- table gone
DROP TABLE IF EXISTS employees;
```

| Point | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML | DDL | DDL |
| Removes | Some or all rows | All rows | Rows + structure + indexes + triggers |
| WHERE allowed | Yes | No | No |
| Rollback | Yes (in a transaction) | No | No |
| Speed on big tables | Slow (row by row, logged) | Very fast | Very fast |
| AUTO_INCREMENT | Keeps counting | Reset to start | Gone |
| Fires DELETE triggers | Yes | No | No |
| Table with FK reference from another table | Allowed if rows not referenced | Fails | Fails (drop child first) |

> **Interview tip:** This is one of the most asked SQL questions. Remember: DELETE = DML, can WHERE, can rollback, slow. TRUNCATE = DDL, all rows, resets id, fast. DROP = removes the table itself.

## Common mistakes

- Using `CHANGE` without repeating the full type (it requires the type every time).
- Expecting CTAS to copy the primary key and AUTO_INCREMENT.
- Running `TRUNCATE` and hoping to `ROLLBACK`.
- Writing `DROP TABLE` for a temporary table name that also exists as a real table.
- Running many separate ALTERs on a huge table instead of one combined ALTER.
- Dropping a parent table that other tables reference with foreign keys.

## Interview questions

**Q1. Difference between MODIFY and CHANGE in ALTER TABLE?**
MODIFY changes the definition but keeps the name. CHANGE can rename and redefine at once and needs the full type. MySQL 8 also has RENAME COLUMN for rename only.

**Q2. DELETE vs TRUNCATE vs DROP?**
DELETE removes chosen rows (DML, rollback possible). TRUNCATE removes all rows fast and resets AUTO_INCREMENT (DDL). DROP removes the table structure and data (DDL).

**Q3. How do you copy a table with and without data?**
`CREATE TABLE new LIKE old` for structure; add `INSERT INTO new SELECT * FROM old` for data. CTAS copies data but not keys.

**Q4. What is a temporary table?**
A session-scoped table that disappears when the session ends and is invisible to other sessions.

**Q5. How do you see a table's structure?**
`DESCRIBE table`, `SHOW COLUMNS FROM table`, or `SHOW CREATE TABLE table` for the full DDL.

## Quick recap

- `CREATE TABLE [IF NOT EXISTS]`, `SHOW TABLES`, `DESCRIBE`, `SHOW CREATE TABLE`.
- ALTER: ADD, MODIFY (type), CHANGE (rename + type), RENAME COLUMN, DROP COLUMN.
- `RENAME TABLE a TO b` can swap tables atomically.
- CTAS copies data, not keys; LIKE copies structure with indexes, no data.
- Temporary tables are per-session and auto-dropped.
- DELETE (DML, WHERE, rollback) vs TRUNCATE (DDL, all rows, reset id) vs DROP (table gone).
