# Top SQL और DBMS interview सवाल

सबसे ज़्यादा पूछे जाने वाले 36 SQL और DBMS interview सवाल, छोटे और सटीक जवाबों के साथ, topic के हिसाब से बँटे और विस्तृत notes से जुड़े।

## इस पेज का इस्तेमाल कैसे करें

इस पेज को exam से पहले की "आख़िरी रात के flashcards" समझें। हर जवाब 30 सेकंड वाला रूप है जो आप बोलकर देंगे। अगर कोई जवाब कमज़ोर लगे, तो उस group का linked note खोलें और पूरी व्याख्या पढ़ें।

उदाहरण यह running dataset इस्तेमाल करते हैं:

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

## बुनियादी सवाल

विस्तृत notes: [What is SQL](../02_SQL_Basics/01-what-is-sql.md), [SQL command types](../02_SQL_Basics/02-sql-command-types.md), [DBMS vs RDBMS](../01_Database_Fundamentals/03-dbms-vs-rdbms.md), [Table operations](../02_SQL_Basics/05-table-operations.md).

**1. DBMS और RDBMS में क्या अंतर है?**
DBMS data को किसी भी रूप में (files, hierarchies) store और manage करता है। RDBMS data को keys के साथ जुड़ी tables में रखता है और constraints से integrity लागू करता है; MySQL एक RDBMS है।

**2. SQL commands के प्रकार क्या हैं?**
DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK, SAVEPOINT)।

**3. DELETE बनाम TRUNCATE बनाम DROP?**

| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| प्रकार | DML | DDL | DDL |
| क्या हटाता है | कुछ या सभी rows | सभी rows | पूरी table |
| WHERE allowed | हाँ | नहीं | नहीं |
| Rollback (InnoDB) | हाँ, transaction के अंदर | नहीं (implicit commit) | नहीं (implicit commit) |
| AUTO_INCREMENT | वही रहता है | Reset | ख़त्म |
| Triggers चलते हैं | हाँ | नहीं | नहीं |

**4. CHAR बनाम VARCHAR?**
CHAR(n) fixed length है और spaces से भरता है; country code जैसे fixed codes के लिए अच्छा। VARCHAR(n) variable length है और सिर्फ़ उतना store करता है जितना insert किया, साथ में एक length byte।

**5. SELECT का logical order of execution क्या है?**
FROM / JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT। इसीलिए SELECT का column alias WHERE में इस्तेमाल नहीं हो सकता।

## Keys और constraints

विस्तृत notes: [Constraints](../04_Constraints_and_Keys/01-constraints.md), [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md), [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md).

**6. Primary key बनाम unique key?**
दोनों unique होते हैं। Table में सिर्फ़ एक primary key होती है और वह NULL नहीं हो सकती; unique keys कई हो सकती हैं और unique column में NULL आ सकता है (MySQL कई NULLs की अनुमति देता है)।

**7. Foreign key क्या है?**
एक column जो दूसरी table की primary (या unique) key को reference करता है, ताकि child row ऐसे parent की ओर इशारा न करे जो मौजूद ही नहीं। उदाहरण: `employees.dept_id -> departments.dept_id`।

**8. Super, candidate, alternate और composite keys?**
Super key: columns का कोई भी set जो row को uniquely पहचाने। Candidate key: न्यूनतम super key। चुनी गई candidate key primary key है; बाकी alternate keys हैं। Composite key दो या अधिक columns इस्तेमाल करती है।

**9. ON DELETE CASCADE और ON DELETE SET NULL क्या करते हैं?**
Parent row delete होने पर CASCADE child rows भी delete कर देता है; SET NULL child के foreign key column को NULL कर देता है। Default (RESTRICT) delete को रोक देता है।

**10. Surrogate key क्या है?**
एक कृत्रिम key जिसका कोई business अर्थ नहीं, अक्सर `AUTO_INCREMENT` id, जो email जैसी natural key की जगह इस्तेमाल होती है जो बदल सकती है।

## Joins

विस्तृत notes: [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md), [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md), [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md), [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md), [UNION, INTERSECT, EXCEPT](../06_Joins_and_Set_Operations/05-union-intersect-except.md).

**11. Joins के प्रकार?**
INNER, LEFT, RIGHT, FULL OUTER (MySQL में native नहीं; LEFT UNION RIGHT से emulate करें), CROSS, SELF और NATURAL।

**12. INNER JOIN बनाम LEFT JOIN?**
INNER सिर्फ़ matching rows देता है। LEFT, left table की सभी rows देता है और जहाँ right side में match नहीं, वहाँ NULL।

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

INNER JOIN में Neha ग़ायब हो जाती।

**13. Self join क्या है? उदाहरण दें।**
Table को ख़ुद से join करना, जैसे हर employee का manager निकालना।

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

**14. UNION बनाम UNION ALL?**
UNION duplicates हटाता है (अतिरिक्त sort/hash काम)। UNION ALL सभी rows रखता है और तेज़ है। दोनों में columns की संख्या समान और types compatible होने चाहिए।

**15. Join बनाम subquery?**
Join कई tables के columns को एक result में जोड़ता है। Subquery एक value या set निकालती है जिसे outer query इस्तेमाल करती है। Joins अक्सर तेज़ और साफ़ होते हैं; subqueries EXISTS या "aggregate से तुलना" के लिए उपयोगी हैं।

## Queries और functions

विस्तृत notes: [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md), [NULL handling](../03_Querying_Data/05-null-handling.md), [Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md), [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md), [CTEs](../07_Subqueries_and_CTEs/03-common-table-expressions.md), [Window functions](../07_Subqueries_and_CTEs/04-window-functions.md), [Views](../08_Database_Objects/01-views.md), [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md).

**16. WHERE बनाम HAVING?**
WHERE grouping से पहले rows filter करता है और aggregates इस्तेमाल नहीं कर सकता। HAVING, GROUP BY के बाद groups filter करता है और `HAVING COUNT(*) > 1` जैसे aggregates इस्तेमाल कर सकता है।

**17. दूसरी सबसे ज़्यादा salary कैसे निकालते हैं?**

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

| second_highest |
|---|
| 70000 |

**18. COUNT(*) बनाम COUNT(column)?**
COUNT(*) सभी rows गिनता है। COUNT(column) सिर्फ़ वे rows गिनता है जहाँ column NULL नहीं है। हमारी table पर `COUNT(dept_id)` 3 है, `COUNT(*)` 4।

**19. NULL कैसे handle करते हैं?**
`IS NULL` / `IS NOT NULL` इस्तेमाल करें (कभी `= NULL` नहीं), और value बदलने के लिए `IFNULL()` या `COALESCE()`। COUNT(*) के अलावा aggregates NULLs को नज़रअंदाज़ करते हैं।

**20. Correlated subquery क्या है?**
ऐसी subquery जो outer query के column को refer करती है, इसलिए हर outer row के लिए एक बार चलती है। उदाहरण: वे employees जो अपने department के average से ज़्यादा कमाते हैं।

**21. CTE क्या है?**
`WITH name AS (...)` से बनाया गया नामित अस्थायी result, जो जटिल queries को पढ़ने योग्य बनाता है। Recursive CTE org chart जैसी hierarchy पर चल सकता है।

**22. RANK बनाम DENSE_RANK बनाम ROW_NUMBER?**
Salaries 90, 70, 70, 60 के लिए: ROW_NUMBER 1,2,3,4 देता है; RANK 1,2,2,4 (gaps के साथ); DENSE_RANK 1,2,2,3 (बिना gaps)।

**23. View क्या है?**
एक saved SELECT जो virtual table की तरह व्यवहार करता है। Security (columns छिपाने) और सरलता के लिए इस्तेमाल होता है। इसका अपना कोई data store नहीं होता।

**24. Stored procedure बनाम function?**
Function को एक value लौटानी ही पड़ती है और यह SELECT के अंदर इस्तेमाल हो सकता है। Procedure, CALL से चलता है, OUT parameters से शून्य या कई values / result sets दे सकता है, और transactions चला सकता है।

## Indexing और performance

विस्तृत notes: [Indexes](../08_Database_Objects/02-indexes.md), [Query optimization](../11_Performance_and_Security/01-query-optimization.md), [SQL injection](../11_Performance_and_Security/02-sql-injection.md).

**25. Index क्या है और कैसे काम करता है?**
एक अलग sorted structure (InnoDB में B+ tree) जो MySQL को पूरी table scan किए बिना rows ढूँढने देता है, किताब के index की तरह। यह reads तेज़ करता है पर writes धीमे करता है और जगह लेता है।

**26. Clustered बनाम non-clustered index?**
InnoDB में clustered index ही primary key है: table की rows उसी क्रम में store होती हैं, इसलिए सिर्फ़ एक होता है। Secondary (non-clustered) indexes key के साथ primary key store करते हैं और वापस lookup करना पड़ता है।

**27. Slow query कैसे optimize करते हैं?**
EXPLAIN चलाएँ, full scans (`type = ALL`) देखें, सही (अक्सर composite) index लगाएँ, `SELECT *` से बचें, WHERE को sargable रखें (indexed columns पर functions नहीं), और बड़े OFFSET की जगह keyset pagination इस्तेमाल करें।

**28. SQL injection क्या है और इसे कैसे रोकते हैं?**
Attacker user input में SQL डाल देता है, जैसे `' OR '1'='1`, ताकि query बदल जाए। Prepared statements (parameterized queries), least-privilege DB users और input validation से रोकें।

## Transactions और concurrency

विस्तृत notes: [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md), [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md), [Isolation levels](../10_Transactions_and_Concurrency/04-isolation-levels.md), [Deadlocks](../10_Transactions_and_Concurrency/05-deadlocks.md).

**29. ACID properties क्या हैं?**
Atomicity (सब या कुछ नहीं), Consistency (नियम हमेशा लागू रहें), Isolation (एक साथ चल रहे transactions एक-दूसरे में दख़ल न दें), Durability (committed data crash के बाद भी बचा रहे)।

**30. Isolation levels कौन से हैं और MySQL का default क्या है?**
READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE। InnoDB का default REPEATABLE READ है।

**31. Dirty read, non-repeatable read, phantom read?**
Dirty: uncommitted data पढ़ना। Non-repeatable: एक ही transaction में वही row अलग values दे। Phantom: range query दोबारा चलाने पर नई rows आ जाएँ।

**32. Deadlock क्या है?**
दो transactions में से हर एक के पास वह lock है जो दूसरे को चाहिए, तो दोनों हमेशा इंतज़ार करते रहते हैं। InnoDB इसे पकड़कर एक को (victim) rollback कर देता है। Rows को एक तय क्रम में lock करके और transactions छोटे रखकर बचें।

## Normalization

विस्तृत notes: [Functional dependency](../09_Normalization/01-functional-dependency.md), [Normal forms](../09_Normalization/02-normal-forms.md), [Denormalization](../09_Normalization/03-denormalization.md).

**33. Normalization क्या है? 1NF, 2NF, 3NF, BCNF समझाइए।**
Tables को इस तरह व्यवस्थित करना कि redundancy और update anomalies हट जाएँ। 1NF: atomic values, कोई repeating group नहीं। 2NF: 1NF के साथ composite key के हिस्से पर partial dependency नहीं। 3NF: 2NF के साथ transitive dependency नहीं। BCNF: हर determinant एक candidate key हो।

**34. Denormalize कब करेंगे?**
Read-heavy systems (reports, dashboards) में जहाँ joins बहुत धीमे हैं; आप duplicate data और उसे sync रखने का अतिरिक्त काम स्वीकार करते हैं।

## Scaling और distributed databases

विस्तृत notes: [Database scaling](../12_Scaling_and_Distributed_Databases/01-database-scaling.md), [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md), [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md), [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md).

**35. Vertical बनाम horizontal scaling; partitioning बनाम sharding?**
Vertical: बड़ी machine। Horizontal: ज़्यादा machines। Partitioning एक server के अंदर table को हिस्सों में बाँटता है; sharding data को shard key के आधार पर कई servers में बाँटता है।

**36. Replication क्या है, और CAP theorem क्या कहता है?**
Replication data को source से replicas पर copy करता है (MySQL में binlog के ज़रिए), read scaling और failover के लिए। CAP: network partition के समय distributed system को consistency या availability में से एक चुनना पड़ता है।

> **Interview tip:** हर जवाब में एक असली उदाहरण जोड़ें ("Flipkart पर orders user_id से sharded हैं")। उदाहरण छोटे जवाबों को senior जैसा बना देते हैं।

## Common mistakes

- यह कहना कि TRUNCATE हमेशा rollback हो सकता है। MySQL में यह implicit commit करता है।
- `WHERE col = NULL` लिखना; यह कभी true नहीं होता। `IS NULL` इस्तेमाल करें।
- यह कहना "MySQL FULL OUTER JOIN support करता है"। नहीं करता; UNION से emulate करें।
- RANK और DENSE_RANK के gaps में उलझना।
- यह कहना "indexes हमेशा queries तेज़ करते हैं"। ये INSERT/UPDATE धीमे करते हैं और low-selectivity columns पर नज़रअंदाज़ भी हो सकते हैं।

## Interview questions

**Q: Interviewer ऐसा सवाल पूछे जो इस list में नहीं है, तो?**
उसे ऊपर के किसी group (keys, joins, transactions...) से जोड़ें और उस group की बुनियाद से जवाब दें: definition, उदाहरण, trade-off।

**Q: SQL काग़ज़ पर लिखूँ या बोलकर बताऊँ?**
दोनों। पहले plan बोलें, फिर aliases और indentation के साथ साफ़ SQL लिखें।

**Q: Fresher के लिए scaling के जवाब कितने गहरे होने चाहिए?**
Definitions के साथ हर एक का एक उदाहरण: reads के लिए replica, user_id से sharding, partition के समय CAP का चुनाव।

## Quick recap

- 8 groups में 36 सवाल: basics, keys, joins, queries, indexing, transactions, normalization, scaling।
- DELETE बनाम TRUNCATE बनाम DROP और WHERE बनाम HAVING एकदम पक्का याद रखें।
- Joins: LEFT JOIN का result NULLs के साथ बनाकर दिखाएँ; managers के लिए self join आना चाहिए।
- Indexes reads तेज़ करते हैं, writes की लागत बढ़ाते हैं; EXPLAIN आपका पहला tool है।
- ACID, isolation levels और deadlocks standard backend सवाल हैं।
- हर definition के साथ एक छोटा उदाहरण ज़रूर दें।
