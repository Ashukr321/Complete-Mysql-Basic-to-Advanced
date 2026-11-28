# Top SQL aur DBMS interview questions

Sabse zyada poochhe jaane wale 36 SQL aur DBMS interview questions, short aur crisp answers ke saath, topic-wise grouped aur detailed notes se linked.

## Is page ko kaise use karein

Is page ko exam se pehle ki "last-night flashcards" samjho. Har answer 30-second wala version hai jo tum bol ke doge. Agar koi answer kamzor lage, to us group ka linked note kholo aur poora explanation padho.

Examples ye running dataset use karte hain:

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

**1. DBMS aur RDBMS mein kya difference hai?**
DBMS data ko kisi bhi form mein (files, hierarchies) store aur manage karta hai. RDBMS data ko keys ke saath related tables mein rakhta hai aur constraints se integrity enforce karta hai; MySQL ek RDBMS hai.

**2. SQL commands ke types kya hain?**
DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK, SAVEPOINT).

**3. DELETE vs TRUNCATE vs DROP?**

| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML | DDL | DDL |
| Kya hatata hai | Kuch ya saari rows | Saari rows | Poori table |
| WHERE allowed | Haan | Nahi | Nahi |
| Rollback (InnoDB) | Haan, transaction ke andar | Nahi (implicit commit) | Nahi (implicit commit) |
| AUTO_INCREMENT | Wahi rehta hai | Reset | Khatam |
| Triggers fire | Haan | Nahi | Nahi |

**4. CHAR vs VARCHAR?**
CHAR(n) fixed length hai aur spaces se pad karta hai; country code jaise fixed codes ke liye accha. VARCHAR(n) variable length hai aur sirf utna store karta hai jitna insert kiya plus ek length byte.

**5. SELECT ka logical order of execution kya hai?**
FROM / JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. Isliye SELECT ka column alias WHERE mein use nahi ho sakta.

## Keys aur constraints

Detailed notes: [Constraints](../04_Constraints_and_Keys/01-constraints.md), [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md), [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md).

**6. Primary key vs unique key?**
Dono unique hote hain. Table mein sirf ek primary key hoti hai aur woh NULL nahi ho sakti; unique keys kai ho sakti hain aur unique column mein NULL aa sakta hai (MySQL multiple NULLs allow karta hai).

**7. Foreign key kya hai?**
Ek column jo doosri table ki primary (ya unique) key ko reference karta hai, taaki child row aise parent ko point na kare jo exist hi nahi karta. Example: `employees.dept_id -> departments.dept_id`.

**8. Super, candidate, alternate aur composite keys?**
Super key: columns ka koi bhi set jo row ko uniquely identify kare. Candidate key: minimal super key. Chuni hui candidate key primary key hai; baaki alternate keys hain. Composite key do ya zyada columns use karti hai.

**9. ON DELETE CASCADE aur ON DELETE SET NULL kya karte hain?**
Parent row delete hone par CASCADE child rows bhi delete kar deta hai; SET NULL child ka foreign key column NULL kar deta hai. Default (RESTRICT) delete ko rok deta hai.

**10. Surrogate key kya hai?**
Ek artificial key jiska koi business meaning nahi, aksar `AUTO_INCREMENT` id, jo email jaisi natural key ki jagah use hoti hai jo badal sakti hai.

## Joins

Detailed notes: [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md), [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md), [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md), [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md), [UNION, INTERSECT, EXCEPT](../06_Joins_and_Set_Operations/05-union-intersect-except.md).

**11. Joins ke types?**
INNER, LEFT, RIGHT, FULL OUTER (MySQL mein native nahi; LEFT UNION RIGHT se emulate karo), CROSS, SELF aur NATURAL.

**12. INNER JOIN vs LEFT JOIN?**
INNER sirf matching rows deta hai. LEFT left table ki saari rows deta hai aur jahan right side match nahi, wahan NULL.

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

INNER JOIN mein Neha gayab ho jaati.

**13. Self join kya hai? Example do.**
Table ko khud se join karna, jaise har employee ka manager nikalna.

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
UNION duplicates hatata hai (extra sort/hash kaam). UNION ALL saari rows rakhta hai aur fast hai. Dono mein columns ki sankhya same aur types compatible hone chahiye.

**15. Join vs subquery?**
Join kai tables ke columns ek result mein combine karta hai. Subquery ek value ya set compute karti hai jo outer query use karti hai. Joins aksar fast aur clear hote hain; subqueries EXISTS ya "aggregate se compare" ke liye handy hain.

## Queries aur functions

Detailed notes: [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md), [NULL handling](../03_Querying_Data/05-null-handling.md), [Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md), [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md), [CTEs](../07_Subqueries_and_CTEs/03-common-table-expressions.md), [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md), [Views](../08_Database_Objects/01-views.md), [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md).

**16. WHERE vs HAVING?**
WHERE grouping se pehle rows filter karta hai aur aggregates use nahi kar sakta. HAVING GROUP BY ke baad groups filter karta hai aur `HAVING COUNT(*) > 1` jaise aggregates use kar sakta hai.

**17. Second highest salary kaise nikaalte ho?**

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

| second_highest |
|---|
| 70000 |

**18. COUNT(*) vs COUNT(column)?**
COUNT(*) saari rows ginta hai. COUNT(column) sirf woh rows ginta hai jahan column NULL nahi hai. Hamari table pe `COUNT(dept_id)` 3 hai, `COUNT(*)` 4.

**19. NULL kaise handle karte ho?**
`IS NULL` / `IS NOT NULL` use karo (kabhi `= NULL` nahi), aur value substitute karne ke liye `IFNULL()` ya `COALESCE()`. COUNT(*) ke alawa aggregates NULLs ignore karte hain.

**20. Correlated subquery kya hai?**
Aisi subquery jo outer query ka column refer karti hai, isliye har outer row ke liye ek baar chalti hai. Example: woh employees jo apne department ke average se zyada kamaate hain.

**21. CTE kya hai?**
`WITH name AS (...)` se define kiya gaya named temporary result, jo complex queries ko readable banata hai. Recursive CTE org chart jaisi hierarchy walk kar sakta hai.

**22. RANK vs DENSE_RANK vs ROW_NUMBER?**
Salaries 90, 70, 70, 60 ke liye: ROW_NUMBER 1,2,3,4 deta hai; RANK 1,2,2,4 (gaps ke saath); DENSE_RANK 1,2,2,3 (bina gaps).

**23. View kya hai?**
Ek saved SELECT jo virtual table ki tarah behave karta hai. Security (columns chhupane) aur simplicity ke liye use hota hai. Iska apna koi data store nahi hota.

**24. Stored procedure vs function?**
Function ko ek value return karni hi padti hai aur SELECT ke andar use ho sakta hai. Procedure CALL se chalta hai, OUT parameters se zero ya kai values / result sets de sakta hai, aur transactions chala sakta hai.

## Indexing aur performance

Detailed notes: [Indexes](../08_Database_Objects/02-indexes.md), [Query optimization](../11_Performance_and_Security/01-query-optimization.md), [SQL injection](../11_Performance_and_Security/02-sql-injection.md).

**25. Index kya hai aur kaise kaam karta hai?**
Ek alag sorted structure (InnoDB mein B+ tree) jo MySQL ko poori table scan kiye bina rows dhoondhne deta hai, book ke index ki tarah. Reads fast karta hai par writes slow karta hai aur space leta hai.

**26. Clustered vs non-clustered index?**
InnoDB mein clustered index primary key hi hai: table ki rows usi order mein store hoti hain, isliye sirf ek hota hai. Secondary (non-clustered) indexes key plus primary key store karte hain aur wapas lookup karna padta hai.

**27. Slow query kaise optimize karte ho?**
EXPLAIN chalao, full scans (`type = ALL`) dekho, sahi (aksar composite) index lagao, `SELECT *` avoid karo, WHERE ko sargable rakho (indexed columns pe functions nahi), aur bade OFFSET ki jagah keyset pagination use karo.

**28. SQL injection kya hai aur kaise rokte ho?**
Attacker user input mein SQL daal deta hai, jaise `' OR '1'='1`, taaki query badal jaaye. Prepared statements (parameterized queries), least-privilege DB users aur input validation se roko.

## Transactions aur concurrency

Detailed notes: [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md), [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md), [Isolation levels](../10_Transactions_and_Concurrency/04-isolation-levels.md), [Deadlocks](../10_Transactions_and_Concurrency/05-deadlocks.md).

**29. ACID properties kya hain?**
Atomicity (sab ya kuch nahi), Consistency (rules hamesha hold karein), Isolation (concurrent transactions ek doosre mein dakhal na dein), Durability (committed data crash ke baad bhi bacha rahe).

**30. Isolation levels kaunse hain aur MySQL ka default kya hai?**
READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE. InnoDB ka default REPEATABLE READ hai.

**31. Dirty read, non-repeatable read, phantom read?**
Dirty: uncommitted data padhna. Non-repeatable: ek hi transaction mein same row alag values de. Phantom: range query dobara chalane pe nayi rows aa jaayein.

**32. Deadlock kya hai?**
Do transactions mein se har ek ke paas woh lock hai jo doosre ko chahiye, to dono hamesha wait karte rehte hain. InnoDB ise detect karke ek ko (victim) rollback kar deta hai. Rows ko consistent order mein lock karke aur transactions chhote rakh ke bacho.

## Normalization

Detailed notes: [Functional dependency](../09_Normalization/01-functional-dependency.md), [Normal forms](../09_Normalization/02-normal-forms.md), [Denormalization](../09_Normalization/03-denormalization.md).

**33. Normalization kya hai? 1NF, 2NF, 3NF, BCNF explain karo.**
Tables ko is tarah organize karna ki redundancy aur update anomalies hat jaayein. 1NF: atomic values, koi repeating group nahi. 2NF: 1NF plus composite key ke hisse pe partial dependency nahi. 3NF: 2NF plus transitive dependency nahi. BCNF: har determinant candidate key ho.

**34. Denormalize kab karoge?**
Read-heavy systems (reports, dashboards) mein jahan joins bahut slow hain; tum duplicate data aur use sync rakhne ka extra kaam accept karte ho.

## Scaling aur distributed databases

Detailed notes: [Database scaling](../12_Scaling_and_Distributed_Databases/01-database-scaling.md), [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md), [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md), [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md).

**35. Vertical vs horizontal scaling; partitioning vs sharding?**
Vertical: badi machine. Horizontal: zyada machines. Partitioning ek server ke andar table ko hisson mein baant-ta hai; sharding data ko shard key ke basis pe kai servers mein baant-ta hai.

**36. Replication kya hai, aur CAP theorem kya kehta hai?**
Replication data ko source se replicas pe copy karta hai (MySQL mein binlog ke through), read scaling aur failover ke liye. CAP: network partition ke time distributed system ko consistency ya availability mein se ek chunna padta hai.

> **Interview tip:** Har answer mein ek real example jodo ("Flipkart pe orders user_id se sharded hain"). Examples short answers ko senior jaisa bana dete hain.

## Common mistakes

- Kehna ki TRUNCATE hamesha rollback ho sakta hai. MySQL mein ye implicit commit karta hai.
- `WHERE col = NULL` likhna; ye kabhi true nahi hota. `IS NULL` use karo.
- Kehna "MySQL FULL OUTER JOIN support karta hai". Nahi karta; UNION se emulate karo.
- RANK aur DENSE_RANK ke gaps mein confuse hona.
- Kehna "indexes hamesha queries fast karte hain". Ye INSERT/UPDATE slow karte hain aur low-selectivity columns pe ignore bhi ho sakte hain.

## Interview questions

**Q: Interviewer aisa question pooche jo is list mein nahi hai, to?**
Use upar ke kisi group (keys, joins, transactions...) se map karo aur us group ke basics se answer do: definition, example, trade-off.

**Q: SQL paper pe likhun ya bol ke bataun?**
Dono. Pehle plan bolo, phir aliases aur indentation ke saath clean SQL likho.

**Q: Fresher ke liye scaling answers kitne deep hone chahiye?**
Definitions plus har ek ka ek example: reads ke liye replica, user_id se sharding, partition ke time CAP choice.

## Quick recap

- 8 groups mein 36 questions: basics, keys, joins, queries, indexing, transactions, normalization, scaling.
- DELETE vs TRUNCATE vs DROP aur WHERE vs HAVING ekdum pakka yaad rakho.
- Joins: LEFT JOIN ka result NULLs ke saath bana ke dikhao; managers ke liye self join aana chahiye.
- Indexes reads fast karte hain, writes ka cost badhate hain; EXPLAIN tumhara pehla tool hai.
- ACID, isolation levels aur deadlocks standard backend questions hain.
- Har definition ke saath ek chhota example zaroor do.
