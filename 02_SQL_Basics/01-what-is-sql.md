# What is SQL

SQL is the standard language for asking a relational database to store, change and fetch data. MySQL is one database that understands SQL.

## What and why

Think of a huge school register kept in an office. You do not walk in and flip pages yourself. You hand the clerk a slip: "Give me the names of all Class 10 students who scored above 90." The clerk knows where everything is and brings back the answer.

- The **register** is the database.
- The **clerk** is the database engine (MySQL).
- The **slip** is your SQL query.

SQL (Structured Query Language, pronounced "S-Q-L" or "sequel") is the language of that slip. It is **declarative**: you say *what* you want, not *how* to find it. The engine decides the fastest way.

```sql
SELECT name, salary
FROM employees
WHERE salary > 60000;
```

| name | salary |
|---|---|
| Priya | 75000 |
| Rahul | 82000 |

You never told MySQL which file to open or which loop to run. That is the power of SQL.

## A short history

| Year | Event |
|---|---|
| 1970 | E. F. Codd (IBM) publishes the relational model |
| 1974 | IBM builds SEQUEL for its System R project |
| 1979 | Oracle ships the first commercial SQL database |
| 1986 | SQL becomes an ANSI standard (ISO in 1987) |
| 1995 | MySQL first released (MySQL AB, Sweden) |
| 2010 | Oracle acquires MySQL via Sun Microsystems |
| 2018 | MySQL 8.0 released with window functions, CTEs, JSON improvements |

> **Note:** The name was shortened from SEQUEL to SQL because of a trademark issue, which is why both pronunciations are common.

## SQL vs MySQL

This is the most common beginner confusion.

| Point | SQL | MySQL |
|---|---|---|
| What it is | A language | A software (RDBMS) |
| Owner | ANSI/ISO standard | Oracle Corporation (open source, GPL) |
| Job | Describes queries | Stores data and runs SQL queries |
| Alternatives | None, it is the standard | PostgreSQL, Oracle, SQL Server, SQLite |
| Analogy | English grammar | A person who speaks English |

Every RDBMS speaks SQL with its own accent (dialect). For example, MySQL uses `LIMIT 5`, SQL Server uses `TOP 5`.

> **Interview tip:** Say "SQL is the language, MySQL is a relational database management system that implements SQL." Short and correct.

## Installing MySQL 8 and Workbench (briefly)

1. Go to the official MySQL downloads page and get **MySQL Installer** (Windows) or the DMG (macOS). On Ubuntu: `sudo apt install mysql-server`.
2. Choose **Developer Default** (Server + Workbench + Shell).
3. Set a strong **root password** and keep port **3306**.
4. Open **MySQL Workbench**, create a connection to `localhost:3306`, log in as root.
5. Or use the command line:

```sql
-- in a terminal: mysql -u root -p
SELECT VERSION();
```

| VERSION() |
|---|
| 8.0.36 |

> **Tip:** Create a separate user for practice instead of using root every day. See [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md).

## How a query is processed

When you press Enter, MySQL does not just "run" the text. It goes through stages:

| Step | Stage | What happens |
|---|---|---|
| 1 | Connection | Client connects, user and password are checked |
| 2 | Parser | Text is split into tokens and the grammar is checked (syntax errors appear here) |
| 3 | Preprocessor | Checks that tables and columns exist and you have privileges |
| 4 | Optimizer | Picks the cheapest plan: which index, which join order |
| 5 | Execution engine | Runs the plan by calling the storage engine (InnoDB) |
| 6 | Result | Rows are sent back to the client |

You can peek at the optimizer's choice with `EXPLAIN`:

```sql
EXPLAIN SELECT * FROM employees WHERE emp_id = 3;
```

| id | select_type | table | type | key | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | employees | const | PRIMARY | 1 |

More on this in [Query optimization](../11_Performance_and_Security/01-query-optimization.md).

### Logical order of a SELECT

You write clauses in one order, MySQL evaluates them in another:

| Written order | Logical execution order |
|---|---|
| SELECT | 1. FROM / JOIN |
| FROM | 2. WHERE |
| WHERE | 3. GROUP BY |
| GROUP BY | 4. HAVING |
| HAVING | 5. SELECT |
| ORDER BY | 6. DISTINCT |
| LIMIT | 7. ORDER BY |
|  | 8. LIMIT |

> **Interview tip:** This order explains why you cannot use a SELECT alias inside WHERE: WHERE runs before SELECT.

## Syntax rules

- A statement ends with a semicolon `;` (required in the shell when running multiple statements).
- Keywords are not case sensitive: `select`, `SELECT`, `SeLeCt` all work. Convention: keywords in UPPERCASE.
- Whitespace and new lines do not matter, so split long queries across lines.
- Strings go in single quotes: `'Delhi'`. Double quotes also work in default MySQL mode, but single quotes are standard.
- Identifiers with spaces or reserved words go in backticks: `` `order` ``, `` `first name` ``.

```sql
select name from employees where dept_id = 2;
SELECT name
FROM   employees
WHERE  dept_id = 2;   -- same query, more readable
```

## Comments

```sql
-- single-line comment (note the space after --)
# also a single-line comment (MySQL only)
/* multi-line
   comment */
SELECT name /* inline comment */ FROM employees;
```

> **Note:** In MySQL, `--` must be followed by a space or tab. `--comment` without a space is not treated as a comment.

## Case sensitivity

| Thing | Case sensitive? |
|---|---|
| Keywords (SELECT, FROM) | No |
| Column names, aliases | No |
| Database and table names | Depends on OS: yes on Linux, no on Windows/macOS (controlled by `lower_case_table_names`) |
| String comparison (`'abc' = 'ABC'`) | No with default collation `utf8mb4_0900_ai_ci` (ci = case insensitive) |

```sql
SELECT 'abc' = 'ABC' AS same;
```

| same |
|---|
| 1 |

> **Tip:** Always write table names in lowercase. Code that works on your Windows laptop can break on a Linux server if you mix cases.

## Common mistakes

- Saying "I know MySQL language". MySQL is not a language; SQL is.
- Forgetting the semicolon in the shell and waiting for output that never comes (the prompt shows `->`).
- Writing `--comment` without a space.
- Using double quotes for strings; it breaks if `ANSI_QUOTES` mode is on.
- Using a SELECT alias in WHERE.
- Mixing case in table names and deploying to Linux.

## Interview questions

**Q1. What is SQL?**
A declarative, standard language used to create, query, change and control data in relational databases.

**Q2. Difference between SQL and MySQL?**
SQL is the language; MySQL is an open-source RDBMS that stores data and executes SQL.

**Q3. Is SQL case sensitive?**
Keywords are not. Table names depend on the OS. String comparisons depend on collation (case-insensitive by default in MySQL 8).

**Q4. What happens when you run a query?**
Parse, check objects and privileges, optimize into a plan, execute through the storage engine, return the result.

**Q5. In what order is a SELECT evaluated?**
FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT.

## Quick recap

- SQL = language, MySQL = RDBMS that runs SQL.
- SQL is declarative: describe the result, not the steps.
- Query flow: parser, preprocessor, optimizer, executor, result.
- Logical order starts with FROM, not SELECT.
- End statements with `;`, strings in single quotes, keywords uppercase by convention.
- Comments: `-- `, `#`, `/* */`.
- Table names can be case sensitive on Linux; keep them lowercase.
