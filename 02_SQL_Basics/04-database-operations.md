# Database Operations

Learn to create, list, select, drop and rename databases in MySQL 8, and set the character set and collation that decide how text is stored and compared.

## What and why

A database (also called a **schema** in MySQL) is a container for related tables, like a cupboard for one project. A school keeps one cupboard for "Admissions", another for "Exams". In MySQL you might have `school`, `flipkart_clone` and `company` as separate databases on the same server.

| Real world | MySQL |
|---|---|
| Office building | MySQL server |
| Cupboard | Database / schema |
| File in the cupboard | Table |
| Line in the file | Row |

> **Note:** In MySQL, `DATABASE` and `SCHEMA` are synonyms. `CREATE SCHEMA company;` is the same as `CREATE DATABASE company;`.

## CREATE DATABASE

```sql
CREATE DATABASE company;
```

| Result |
|---|
| Query OK, 1 row affected |

Running it again fails:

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

No error, just a warning. This is what you use in setup scripts that may run many times.

Naming rules:

- Up to 64 characters; letters, digits, `_` and `$` are safe.
- Use lowercase with underscores: `school_db`, not `School DB`.
- Avoid reserved words; if you must, wrap in backticks: `` `order` ``.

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

The four system databases come with MySQL. Never drop them.

| System database | Holds |
|---|---|
| mysql | Users, privileges, server settings |
| information_schema | Read-only metadata about all objects |
| performance_schema | Performance and wait statistics |
| sys | Friendly views over performance_schema |

Filter with LIKE:

```sql
SHOW DATABASES LIKE 'comp%';
```

| Database (comp%) |
|---|
| company |

## USE and SELECT DATABASE()

`USE` sets the default database so you can write `employees` instead of `company.employees`.

```sql
USE company;
SELECT DATABASE();
```

| DATABASE() |
|---|
| company |

Before any `USE`, `SELECT DATABASE();` returns `NULL`. You can still reach any database with the `db.table` form:

```sql
SELECT COUNT(*) FROM company.employees;
```

> **Tip:** If you get "ERROR 1046 (3D000): No database selected", you forgot `USE dbname;`.

## DROP DATABASE

Deletes the database **and every table, view and routine inside it**. There is no undo.

```sql
DROP DATABASE company;
DROP DATABASE IF EXISTS company;   -- no error if it is already gone
```

| Result |
|---|
| Query OK, 3 rows affected |

"3 rows affected" means 3 tables were dropped.

> **Note:** DROP DATABASE is DDL: it auto-commits and cannot be rolled back. Take a backup first (`mysqldump company > company.sql`). See [Database security and backup](../11_Performance_and_Security/04-database-security-and-backup.md).

## Renaming a database

MySQL has **no** `RENAME DATABASE` command. It existed briefly in 5.1 and was removed because it could lose data. Workarounds:

### Option 1: move tables with RENAME TABLE (fast)

```sql
CREATE DATABASE company_new;
RENAME TABLE company.employees   TO company_new.employees,
             company.departments TO company_new.departments;
DROP DATABASE company;
```

RENAME TABLE across databases only changes metadata, so it is instant even for large tables.

> **Note:** Views, stored procedures, events and grants do not move with RENAME TABLE, and tables that have triggers cannot be moved this way. Recreate them in the new database.

### Option 2: dump and restore (safe, slower)

```sql
-- in a terminal, not inside mysql:
-- mysqldump -u root -p --routines --triggers company > company.sql
-- mysql -u root -p -e "CREATE DATABASE company_new"
-- mysql -u root -p company_new < company.sql
DROP DATABASE company;   -- only after checking company_new
```

| Method | Speed | Moves views/routines/triggers | Best for |
|---|---|---|---|
| RENAME TABLE | Instant | No | Big tables, plain schemas |
| mysqldump + restore | Slow on big data | Yes | Small/medium databases, full copy |

## Character set and collation basics

- **Character set**: which characters can be stored and how they become bytes (`utf8mb4` supports all of Unicode, including Hindi and emojis).
- **Collation**: rules for comparing and sorting those characters (case sensitive or not, accent sensitive or not).

Analogy: the character set is the alphabet a register accepts; the collation is the rule for arranging names in alphabetical order.

MySQL 8 defaults: character set `utf8mb4`, collation `utf8mb4_0900_ai_ci`.

| Collation suffix | Meaning |
|---|---|
| `_ai` | accent insensitive (`e` = `é`) |
| `_as` | accent sensitive |
| `_ci` | case insensitive (`a` = `A`) |
| `_cs` | case sensitive |
| `_bin` | compare raw bytes |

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

Change it later (affects only new tables):

```sql
ALTER DATABASE shop CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs;
```

Effect of collation on comparison:

```sql
SELECT 'Ravi' = 'ravi' COLLATE utf8mb4_0900_ai_ci AS ci_result,
       'Ravi' = 'ravi' COLLATE utf8mb4_0900_as_cs AS cs_result;
```

| ci_result | cs_result |
|---|---|
| 1 | 0 |

> **Interview tip:** MySQL's old `utf8` is really `utf8mb3`: max 3 bytes per character, so it cannot store emojis. Always use `utf8mb4`.

## Common mistakes

- Expecting `RENAME DATABASE` to work.
- Dropping a database without a backup, or dropping the wrong one because `USE` was not checked.
- Forgetting `USE` and getting "No database selected".
- Using the old `utf8` and then failing to save an emoji in a review.
- Using spaces or capitals in database names, which break on Linux or need backticks everywhere.

## Interview questions

**Q1. Difference between a database and a schema in MySQL?**
None. They are synonyms in MySQL (unlike Oracle or PostgreSQL).

**Q2. How do you rename a database in MySQL?**
There is no RENAME DATABASE. Create a new database and move tables with RENAME TABLE, or dump and restore with mysqldump, then drop the old one.

**Q3. What does IF NOT EXISTS do?**
Skips creation with a warning instead of an error if the object already exists, making scripts safe to rerun.

**Q4. What is a collation?**
A set of rules for comparing and sorting strings in a character set, such as case or accent sensitivity.

**Q5. utf8 vs utf8mb4?**
utf8 (utf8mb3) stores up to 3 bytes per character and misses emojis and some symbols; utf8mb4 stores full Unicode and is the MySQL 8 default.

## Quick recap

- DATABASE = SCHEMA in MySQL.
- `CREATE DATABASE IF NOT EXISTS`, `DROP DATABASE IF EXISTS` for safe scripts.
- `SHOW DATABASES`, `USE db`, `SELECT DATABASE()`.
- Never drop mysql, information_schema, performance_schema, sys.
- No RENAME DATABASE: move tables with RENAME TABLE or dump and restore.
- Use utf8mb4 with a suitable collation; `_ci` ignores case, `_cs` respects it.
