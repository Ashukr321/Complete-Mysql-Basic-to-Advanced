# Top SQL and DBMS Interview Questions

The 36 most asked SQL and DBMS interview questions with short, crisp answers, grouped by topic and linked to the detailed notes.

## How to use this page

Think of this page as the "last-night flashcards" before an exam. Each answer is the 30-second version you would say aloud. If an answer feels shaky, open the linked note for that group and read the full explanation.

Examples use the running dataset:

| emp_id | name | dept_id | salary | manager_id |
|---|---|---|---|---|
| 1 | Asha | 10 | 90000 | NULL |
| 2 | Ravi | 20 | 60000 | 1 |
| 3 | Neha | NULL | 55000 | 1 |
| 4 | Karan | 10 | 70000 | 1 |

| dept_id | dept_name |
|---|---|
| 10 | Engineering |
| 20 | Sales |
| 30 | HR |

## Basics

Detailed notes: [What is SQL](../02_SQL_Basics/01-what-is-sql.md), [SQL command types](../02_SQL_Basics/02-sql-command-types.md), [DBMS vs RDBMS](../01_Database_Fundamentals/03-dbms-vs-rdbms.md), [Table operations](../02_SQL_Basics/05-table-operations.md).

**1. What is the difference between DBMS and RDBMS?**
A DBMS stores and manages data in any form (files, hierarchies). An RDBMS stores data in related tables with keys and enforces integrity through constraints; MySQL is an RDBMS.

**2. What are the types of SQL commands?**
DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK, SAVEPOINT).

**3. DELETE vs TRUNCATE vs DROP?**

| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML | DDL | DDL |
| Removes | Some or all rows | All rows | Table itself |
| WHERE allowed | Yes | No | No |
| Rollback (InnoDB) | Yes, inside a transaction | No (implicit commit) | No (implicit commit) |
| AUTO_INCREMENT | Kept | Reset | Gone |
| Triggers fire | Yes | No | No |

**4. CHAR vs VARCHAR?**
CHAR(n) is fixed length and pads with spaces; good for fixed codes like country codes. VARCHAR(n) is variable length and stores only what you insert plus a length byte.

**5. What is the logical order of execution of a SELECT?**
FROM / JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. That is why a column alias from SELECT cannot be used in WHERE.

## Keys and constraints

Detailed notes: [Constraints](../04_Constraints_and_Keys/01-constraints.md), [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md), [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md).

**6. Primary key vs unique key?**
Both are unique. A table has only one primary key and it cannot be NULL; it can have many unique keys, and a unique column may hold NULLs (MySQL allows multiple NULLs).

**7. What is a foreign key?**
A column that references the primary (or unique) key of another table, so a child row cannot point to a parent that does not exist. Example: `employees.dept_id -> departments.dept_id`.

**8. Super, candidate, alternate and composite keys?**
Super key: any set of columns that uniquely identifies a row. Candidate key: a minimal super key. The chosen candidate key is the primary key; the rest are alternate keys. A composite key uses two or more columns.

**9. What do ON DELETE CASCADE and ON DELETE SET NULL do?**
When the parent row is deleted, CASCADE deletes the child rows too; SET NULL sets the child's foreign key column to NULL. The default (RESTRICT) blocks the delete.

**10. What is a surrogate key?**
An artificial key with no business meaning, usually `AUTO_INCREMENT` id, used instead of a natural key like email that may change.

## Joins

Detailed notes: [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md), [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md), [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md), [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md), [UNION, INTERSECT, EXCEPT](../06_Joins_and_Set_Operations/05-union-intersect-except.md).

**11. Types of joins?**
INNER, LEFT, RIGHT, FULL OUTER (not native in MySQL; emulate with LEFT UNION RIGHT), CROSS, SELF and NATURAL.

**12. INNER JOIN vs LEFT JOIN?**
INNER returns only matching rows. LEFT returns all rows of the left table and NULLs where the right side has no match.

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
| Karan | Engineering |

With INNER JOIN, Neha would disappear.

**13. What is a self join? Give an example.**
A table joined with itself, e.g. finding each employee's manager.

```sql
SELECT e.name AS employee, m.name AS manager
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id;
```

| employee | manager |
|---|---|
| Ravi | Asha |
| Neha | Asha |
| Karan | Asha |

**14. UNION vs UNION ALL?**
UNION removes duplicates (extra sort/hash work). UNION ALL keeps all rows and is faster. Both need the same number of columns with compatible types.

**15. Join vs subquery?**
A join combines columns from several tables in one result. A subquery computes a value or set used by the outer query. Joins are often faster and clearer; subqueries are handy for EXISTS or "compare with an aggregate".

## Queries and functions

Detailed notes: [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md), [NULL handling](../03_Querying_Data/05-null-handling.md), [Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md), [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md), [CTEs](../07_Subqueries_and_CTEs/03-common-table-expressions.md), [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md), [Views](../08_Database_Objects/01-views.md), [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md).

**16. WHERE vs HAVING?**
WHERE filters rows before grouping and cannot use aggregates. HAVING filters groups after GROUP BY and can use aggregates like `HAVING COUNT(*) > 1`.

**17. How do you find the second highest salary?**

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

| second_highest |
|---|
| 70000 |

**18. COUNT(*) vs COUNT(column)?**
COUNT(*) counts all rows. COUNT(column) counts only rows where that column is not NULL. `COUNT(dept_id)` on our table is 3, `COUNT(*)` is 4.

**19. How do you handle NULL?**
Use `IS NULL` / `IS NOT NULL` (never `= NULL`), and `IFNULL()` or `COALESCE()` to substitute values. Aggregates ignore NULLs except COUNT(*).

**20. What is a correlated subquery?**
A subquery that refers to a column of the outer query, so it runs once per outer row. Example: employees earning more than their department's average.

**21. What is a CTE?**
A named temporary result defined with `WITH name AS (...)`, used to make complex queries readable. A recursive CTE can walk hierarchies like an org chart.

**22. RANK vs DENSE_RANK vs ROW_NUMBER?**
For salaries 90, 70, 70, 60: ROW_NUMBER gives 1,2,3,4; RANK gives 1,2,2,4 (gaps); DENSE_RANK gives 1,2,2,3 (no gaps).

**23. What is a view?**
A saved SELECT that behaves like a virtual table. Used for security (hide columns) and simplicity. It stores no data of its own.

**24. Stored procedure vs function?**
A function must return one value and can be used inside SELECT. A procedure is called with CALL, can return zero or many result sets via OUT parameters, and can run transactions.

## Indexing and performance

Detailed notes: [Indexes](../08_Database_Objects/02-indexes.md), [Query optimization](../11_Performance_and_Security/01-query-optimization.md), [SQL injection](../11_Performance_and_Security/02-sql-injection.md).

**25. What is an index and how does it work?**
A separate sorted structure (B+ tree in InnoDB) that lets MySQL find rows without scanning the whole table, like a book's index. It speeds up reads but slows writes and uses space.

**26. Clustered vs non-clustered index?**
In InnoDB the clustered index is the primary key: table rows are stored in its order, so only one exists. Secondary (non-clustered) indexes store the key plus the primary key and need a lookup back.

**27. How do you optimize a slow query?**
Run EXPLAIN, check for full scans (`type = ALL`), add the right (often composite) index, avoid `SELECT *`, keep WHERE sargable (no functions on indexed columns), and use keyset pagination instead of large OFFSETs.

**28. What is SQL injection and how do you prevent it?**
An attacker puts SQL into user input, e.g. `' OR '1'='1`, to change the query. Prevent it with prepared statements (parameterized queries), least-privilege DB users and input validation.

## Transactions and concurrency

Detailed notes: [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md), [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md), [Isolation levels](../10_Transactions_and_Concurrency/04-isolation-levels.md), [Deadlocks](../10_Transactions_and_Concurrency/05-deadlocks.md).

**29. What are ACID properties?**
Atomicity (all or nothing), Consistency (rules always hold), Isolation (concurrent transactions do not interfere), Durability (committed data survives crashes).

**30. What are the isolation levels and the default in MySQL?**
READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE. InnoDB's default is REPEATABLE READ.

**31. Dirty read, non-repeatable read, phantom read?**
Dirty: reading uncommitted data. Non-repeatable: the same row gives different values in one transaction. Phantom: re-running a range query returns new rows.

**32. What is a deadlock?**
Two transactions each hold a lock the other needs, so both wait forever. InnoDB detects it and rolls back one (the victim). Avoid it by locking rows in a consistent order and keeping transactions short.

## Normalization

Detailed notes: [Functional dependency](../09_Normalization/01-functional-dependency.md), [Normal forms](../09_Normalization/02-normal-forms.md), [Denormalization](../09_Normalization/03-denormalization.md).

**33. What is normalization? Explain 1NF, 2NF, 3NF, BCNF.**
Organizing tables to remove redundancy and update anomalies. 1NF: atomic values, no repeating groups. 2NF: 1NF and no partial dependency on part of a composite key. 3NF: 2NF and no transitive dependency. BCNF: every determinant is a candidate key.

**34. When would you denormalize?**
For read-heavy systems (reports, dashboards) where joins are too slow; you accept duplicated data and extra work to keep it in sync.

## Scaling and distributed databases

Detailed notes: [Database scaling](../12_Scaling_and_Distributed_Databases/01-database-scaling.md), [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md), [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md), [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md).

**35. Vertical vs horizontal scaling; partitioning vs sharding?**
Vertical: a bigger machine. Horizontal: more machines. Partitioning splits a table into parts inside one server; sharding splits data across several servers by a shard key.

**36. What is replication, and what does the CAP theorem say?**
Replication copies data from a source to replicas (via the binlog in MySQL) for read scaling and failover. CAP: during a network partition a distributed system must choose consistency or availability.

> **Interview tip:** For every answer, add one real example ("on Flipkart, orders are sharded by user_id"). Examples make short answers sound senior.

## Common mistakes

- Saying TRUNCATE can always be rolled back. In MySQL it causes an implicit commit.
- Writing `WHERE col = NULL`; it is never true. Use `IS NULL`.
- Saying "MySQL supports FULL OUTER JOIN". It does not; emulate it with UNION.
- Confusing RANK and DENSE_RANK gaps.
- Saying "indexes always make queries faster". They slow down INSERT/UPDATE and may be ignored for low-selectivity columns.

## Interview questions

**Q: An interviewer asks a question not on this list. What now?**
Map it to a group above (keys, joins, transactions...) and answer from the basics of that group: definition, example, trade-off.

**Q: Should I write SQL on paper or speak it?**
Both. Speak the plan first, then write clean SQL with aliases and indentation.

**Q: How deep should scaling answers go for a fresher?**
Definitions plus one example each: replica for reads, sharding by user_id, CAP choice during a partition.

## Quick recap

- 36 questions in 8 groups: basics, keys, joins, queries, indexing, transactions, normalization, scaling.
- Know DELETE vs TRUNCATE vs DROP and WHERE vs HAVING cold.
- Joins: draw the LEFT JOIN result with NULLs; know the self join for managers.
- Indexes speed reads, cost writes; EXPLAIN is your first tool.
- ACID, isolation levels and deadlocks are standard backend questions.
- Always back a definition with one small example.
