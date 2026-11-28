# Seven-Day SQL and DBMS Revision Plan

A day-by-day plan to revise SQL and DBMS before an interview. Every question links to the note on this site that answers it.

## Why a fixed plan?

Think of revision like a gym routine. If you walk in and "do whatever", you train arms every day and skip legs. A written plan makes sure every muscle group gets a turn. This plan is built from the owner's own interview revision notes and covers fundamentals first, then SQL, then keys, normalization, transactions and finally distributed databases.

How to use it:

| Step | What to do |
|---|---|
| 1 | Read the question and try to answer it aloud in 1–2 minutes, without notes. |
| 2 | Open the linked note and compare. Mark the question green (knew it), yellow (partly), red (did not know). |
| 3 | Write every query you read in MySQL 8. Typing beats reading. |
| 4 | At the end of the day, re-attempt only the yellow and red questions. |
| 5 | Next morning, spend 15 minutes on the previous day's red questions before starting the new day. |

> **Tip:** Keep a one-page "red list" per day. On Day 7 that list is your personal syllabus.

Suggested daily time: 2–3 hours. If you have only one hour, do the questions marked in bold in each day first.

## Day 1 — SQL and DBMS basics

| # | Question | Read this note |
|---|---|---|
| 1 | **What is SQL?** | [What is SQL](../02_SQL_Basics/01-what-is-sql.md) |
| 2 | **Classification of SQL commands (DDL, DML, DCL, TCL, DQL)** | [SQL command types](../02_SQL_Basics/02-sql-command-types.md) |
| 3 | Classification of SQL data types | [Data types](../02_SQL_Basics/03-data-types.md) |
| 4 | **Classification of joins in SQL** | [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) |
| 5 | **What is a DBMS?** | [Data and database](../01_Database_Fundamentals/01-data-and-database.md) |
| 6 | Classification (types) of DBMS | [DBMS vs RDBMS](../01_Database_Fundamentals/03-dbms-vs-rdbms.md) |
| 7 | How to create, show, use and delete a database | [Database operations](../02_SQL_Basics/04-database-operations.md) |
| 8 | What is the use of the IF NOT EXISTS clause? | [Database operations](../02_SQL_Basics/04-database-operations.md) |
| 9 | **What are constraints in SQL and their benefits?** | [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| 10 | How to create, display and delete tables | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 11 | What are domain and tuple? | [Relational model](../01_Database_Fundamentals/07-relational-model.md) |
| 12 | Instance and schema in DBMS | [DBMS architecture](../01_Database_Fundamentals/04-dbms-architecture.md) |

Warm-up you should be able to type from memory by the end of Day 1:

```sql
CREATE DATABASE IF NOT EXISTS company;
USE company;
CREATE TABLE IF NOT EXISTS departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50) NOT NULL UNIQUE
);
SHOW TABLES;
```

| Tables_in_company |
|---|
| departments |

## Day 2 — Data models and the ER model

| # | Question | Read this note |
|---|---|---|
| 1 | **What is data abstraction and its three levels?** | [DBMS architecture](../01_Database_Fundamentals/04-dbms-architecture.md) |
| 2 | What are data models and their types? | [Data models](../01_Database_Fundamentals/05-data-models.md) |
| 3 | **What are entities, attributes and the entity–relationship model?** | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 4 | Types of attributes and associations in DBMS | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 5 | Simple, composite, single-valued, multi-valued and derived attributes | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 6 | Degree of a relationship in DBMS | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 7 | How to add a new column to a table | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 8 | **What is a trigger and what are its benefits?** | [Triggers](../08_Database_Objects/04-triggers.md) |
| 9 | What is a cursor and its types? | [Cursors](../08_Database_Objects/05-cursors.md) |

## Day 3 — ER notation, relational terms and basic DML

| # | Question | Read this note |
|---|---|---|
| 1 | Explain ER notation (symbols) | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 2 | **Tuple, domain, cardinality and degree of a table** | [Relational model](../01_Database_Fundamentals/07-relational-model.md) |
| 3 | What are referential constraints and their types (CASCADE, SET NULL...)? | [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) |
| 4 | How to update values in a table | [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) |
| 5 | How to delete rows from a table | [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) |
| 6 | **Explain the architecture of DBMS applications (1-tier, 2-tier, 3-tier)** | [DBMS architecture](../01_Database_Fundamentals/04-dbms-architecture.md) |
| 7 | **DBMS vs file system** | [DBMS vs file system](../01_Database_Fundamentals/02-dbms-vs-file-system.md) |
| 8 | Explain the WHERE clause | [WHERE and operators](../03_Querying_Data/02-where-and-operators.md) |
| 9 | Specialization in DBMS and its types | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 10 | Generalization in DBMS | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 11 | Aggregation (ER concept) vs aggregate functions (SQL) | [ER model](../01_Database_Fundamentals/06-er-model.md), [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) |

> **Note:** "Aggregation" in the ER model (treating a relationship as an entity) is not the same thing as SQL aggregate functions like SUM(). Interviewers like to mix them up on purpose.

## Day 4 — Keys, integrity and first joins

| # | Question | Read this note |
|---|---|---|
| 1 | **Foreign keys** | [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) |
| 2 | Integrity constraints (domain, entity, referential) | [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| 3 | **INNER JOIN with code** | [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) |
| 4 | **LEFT JOIN with code** | [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) |
| 5 | Aggregate functions: MIN(), MAX(), COUNT(), SUM(), AVG() | [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) |
| 6 | Draw an ER diagram for a company database | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 7 | Draw an ER diagram for a student management system | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 8 | **Super key, candidate key, alternate key** | [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md) |
| 9 | Surrogate keys with examples | [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md) |
| 10 | Referencing table vs referenced table | [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) |

Join you should be able to write blind:

```sql
SELECT e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id;
```

| name | dept_name |
|---|---|
| Asha | Engineering |
| Ravi | Sales |
| Neha | NULL |

## Day 5 — Relational algebra, functional dependency, DML details

| # | Question | Read this note |
|---|---|---|
| 1 | Relational operators: sigma (select), pi (project), rho (rename) | [Relational model](../01_Database_Fundamentals/07-relational-model.md) |
| 2 | **Explain the types of join** | [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) |
| 3 | **Functional dependency and its types (trivial, non-trivial)** | [Functional dependency](../09_Normalization/01-functional-dependency.md) |
| 4 | What are determinant and dependent? | [Functional dependency](../09_Normalization/01-functional-dependency.md) |
| 5 | Rules of FD (Armstrong's axioms) — "RAT": Reflexivity, Augmentation, Transitivity | [Functional dependency](../09_Normalization/01-functional-dependency.md) |
| 6 | **Normalization and its types** | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 7 | How to remove a row (tuple) from a table | [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) |
| 8 | **Difference between DELETE and TRUNCATE** | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 9 | What is the use of TRUNCATE? | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 10 | How to rename a table | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 11 | How to rename a database | [Database operations](../02_SQL_Basics/04-database-operations.md) |
| 12 | SELECT DISTINCT | [SELECT and DISTINCT](../03_Querying_Data/01-select-and-distinct.md) |
| 13 | COUNT() function | [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) |
| 14 | Use of the IN clause | [IN, BETWEEN, LIKE](../03_Querying_Data/03-in-between-like.md) |
| 15 | How NOT IN works (and its NULL trap) | [IN, BETWEEN, LIKE](../03_Querying_Data/03-in-between-like.md), [NULL handling](../03_Querying_Data/05-null-handling.md) |

> **Interview tip:** If the subquery inside NOT IN returns even one NULL, the whole query returns no rows. Mention this and you stand out.

## Day 6 — Normalization, transactions, indexing, scaling

| # | Question | Read this note |
|---|---|---|
| 1 | **Why do we need normalization?** | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 2 | Explain 1NF | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 3 | Partial dependency | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 4 | **What are ACID properties?** | [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md) |
| 5 | What is the shadow copy of a database? | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 6 | Explain the db-pointer (shadow copy scheme) | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 7 | **Transaction states in DBMS** | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 8 | How the transaction log works | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 9 | What is clustering or a replica set? | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 10 | **What is indexing? Dense vs sparse index** | [Indexes](../08_Database_Objects/02-indexes.md) |
| 11 | **Partitioning vs sharding** | [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md) |
| 12 | **Database scaling: vertical vs horizontal** | [Database scaling](../12_Scaling_and_Distributed_Databases/01-database-scaling.md) |
| 13 | **CAP theorem in distributed databases** | [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md) |

## Day 7 — Distributed, advanced SQL and mixed revision

The owner's original plan spreads this across days 7–11. If you have more time, split it the same way: replication (days 7–8), sync vs async (days 9–11), then the mixed list.

**Part A — distributed databases and concurrency**

| # | Question | Read this note |
|---|---|---|
| 1 | **Master–slave (source–replica) architecture** | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 2 | **How does replication happen in a database?** | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 3 | Asynchronous vs synchronous replication | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 4 | **Deadlock in DBMS** | [Deadlocks](../10_Transactions_and_Concurrency/05-deadlocks.md) |
| 5 | States of a transaction (repeat from Day 6) | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 6 | Consistent hashing | [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md) |
| 7 | What is a shard? | [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md) |
| 8 | What does partition tolerance mean? | [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md) |

**Part B — advanced SQL (very commonly asked)**

| # | Question | Read this note |
|---|---|---|
| 9 | Denormalization and when to use it | [Denormalization](../09_Normalization/03-denormalization.md) |
| 10 | **Self join and when to use it** | [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md) |
| 11 | **Subqueries and how they differ from joins** | [Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md) |
| 12 | **UNION vs UNION ALL** | [UNION, INTERSECT, EXCEPT](../06_Joins_and_Set_Operations/05-union-intersect-except.md) |
| 13 | **How does SQL injection work and how to prevent it?** | [SQL injection](../11_Performance_and_Security/02-sql-injection.md) |
| 14 | **GROUP BY vs HAVING** | [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) |
| 15 | Correlated subquery and when to use one | [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md) |
| 16 | **Stored procedure vs function** | [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md) |
| 17 | **How do you optimize SQL query performance?** | [Query optimization](../11_Performance_and_Security/01-query-optimization.md) |
| 18 | How do you handle NULL values? | [NULL handling](../03_Querying_Data/05-null-handling.md) |
| 19 | Purpose of the CASE statement | [CASE expression](../03_Querying_Data/06-case-expression.md) |
| 20 | **What is a view?** | [Views](../08_Database_Objects/01-views.md) |
| 21 | **What are CTEs and how to use them?** | [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md) |
| 22 | How do you perform paging in SQL? | [ORDER BY, LIMIT, OFFSET](../03_Querying_Data/04-order-by-limit-offset.md), [Query optimization](../11_Performance_and_Security/01-query-optimization.md) |
| 23 | Natural join and when to use it | [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md) |

**Part C — revise as much as possible**

| Activity | Where |
|---|---|
| Rapid-fire Q&A | [Interview questions](02-interview-questions.md) |
| Mnemonics (TCCARD, CARS, D3T...) | [Memory tricks](03-memory-tricks.md) |
| Timed mock test (write the queries) | [Practice queries](04-practice-queries.md) |
| Your red list from Days 1–6 | Your notebook |

## Common mistakes

- Only reading, never typing queries. On interview day your fingers will not know the syntax.
- Spending all seven days on SQL and skipping DBMS theory (ER model, normalization, transactions). Most interviews ask both.
- Memorising definitions without one example each. "A foreign key references a primary key" is weak; showing `employees.dept_id -> departments.dept_id` is strong.
- Skipping revision of earlier days. Without the 15-minute morning review, Day 1 is forgotten by Day 5.
- Treating Day 7 as optional. Replication, CAP, SQL injection and query optimization are favourite questions for backend roles.

## Interview questions

**Q: How should I answer a question I only half know?**
State the definition you are sure of, give a small example, and say honestly where your knowledge stops. Interviewers value clarity over bluffing.

**Q: How long should a verbal answer be?**
About 30–90 seconds: definition, one example, one gotcha or comparison. Stop and let the interviewer ask follow-ups.

**Q: Which topics are asked most for backend roles?**
Joins, GROUP BY/HAVING, keys, normalization, ACID and isolation levels, indexing, query optimization, SQL injection, and replication/sharding basics.

**Q: What if I get stuck writing a query live?**
Talk through the steps: which tables, which join, which filter, which grouping. Write the FROM and JOIN first, then SELECT last.

## Quick recap

- Seven days: basics, ER model, relational terms and DML, keys and joins, FD and normalization, transactions and scaling, distributed plus advanced SQL.
- Answer aloud first, then open the linked note and mark green, yellow or red.
- Type every query in MySQL 8; do not just read.
- Review yesterday's red questions every morning for 15 minutes.
- Finish with the interview questions, memory tricks and practice queries in this folder.

Slow progress is better than no progress.
