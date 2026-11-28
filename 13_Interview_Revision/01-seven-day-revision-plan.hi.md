# 7 दिन का SQL और DBMS revision प्लान

Interview से पहले SQL और DBMS revise करने का दिन-ब-दिन प्लान। हर सवाल उस note से जुड़ा है जो उसका जवाब देता है।

## तय प्लान क्यों?

Revision को gym routine की तरह सोचें। अगर gym जाकर "जो मन करे" करेंगे, तो रोज़ arms करेंगे और legs छूट जाएँगे। लिखा हुआ प्लान पक्का करता है कि हर हिस्से की बारी आए। यह प्लान owner के अपने interview revision notes से बना है: पहले fundamentals, फिर SQL, फिर keys, normalization, transactions और आख़िर में distributed databases।

कैसे इस्तेमाल करें:

| Step | क्या करना है |
|---|---|
| 1 | सवाल पढ़ें और बिना notes के 1–2 मिनट में बोलकर जवाब दें। |
| 2 | Linked note खोलें और तुलना करें। सवाल को green (आता था), yellow (थोड़ा आता था), red (नहीं आता था) mark करें। |
| 3 | जो भी query पढ़ें, MySQL 8 में type करें। Type करना पढ़ने से बेहतर है। |
| 4 | दिन के अंत में सिर्फ़ yellow और red सवाल दोबारा करें। |
| 5 | अगली सुबह नया दिन शुरू करने से पहले 15 मिनट पिछले दिन के red सवालों पर दें। |

> **Tip:** हर दिन की एक पेज की "red list" बनाएँ। Day 7 पर वही list आपका personal syllabus है।

रोज़ का सुझाया समय: 2–3 घंटे। अगर सिर्फ़ एक घंटा है, तो हर दिन के bold सवाल पहले करें।

## Day 1 — SQL और DBMS की बुनियाद

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | **SQL क्या है?** | [What is SQL](../02_SQL_Basics/01-what-is-sql.md) |
| 2 | **SQL commands का वर्गीकरण (DDL, DML, DCL, TCL, DQL)** | [SQL command types](../02_SQL_Basics/02-sql-command-types.md) |
| 3 | SQL data types का वर्गीकरण | [Data types](../02_SQL_Basics/03-data-types.md) |
| 4 | **SQL में joins का वर्गीकरण** | [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) |
| 5 | **DBMS क्या है?** | [Data and database](../01_Database_Fundamentals/01-data-and-database.md) |
| 6 | DBMS के प्रकार (वर्गीकरण) | [DBMS vs RDBMS](../01_Database_Fundamentals/03-dbms-vs-rdbms.md) |
| 7 | Database create, show, use और delete कैसे करें | [Database operations](../02_SQL_Basics/04-database-operations.md) |
| 8 | IF NOT EXISTS clause का उपयोग क्या है? | [Database operations](../02_SQL_Basics/04-database-operations.md) |
| 9 | **SQL में constraints क्या हैं और उनके फ़ायदे?** | [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| 10 | Tables create, display और delete कैसे करें | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 11 | Domain और tuple क्या हैं? | [Relational model](../01_Database_Fundamentals/07-relational-model.md) |
| 12 | DBMS में instance और schema | [DBMS architecture](../01_Database_Fundamentals/04-dbms-architecture.md) |

Day 1 के अंत तक यह warm-up याद से type कर पाना चाहिए:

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

## Day 2 — Data models और ER model

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | **Data abstraction क्या है और इसके तीन levels?** | [DBMS architecture](../01_Database_Fundamentals/04-dbms-architecture.md) |
| 2 | Data models क्या हैं और उनके प्रकार? | [Data models](../01_Database_Fundamentals/05-data-models.md) |
| 3 | **Entities, attributes और entity–relationship model क्या है?** | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 4 | DBMS में attributes और associations के प्रकार | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 5 | Simple, composite, single-valued, multi-valued और derived attributes | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 6 | DBMS में relationship की degree | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 7 | Table में नया column कैसे जोड़ें | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 8 | **Trigger क्या है और इसके फ़ायदे?** | [Triggers](../08_Database_Objects/04-triggers.md) |
| 9 | Cursor क्या है और इसके प्रकार? | [Cursors](../08_Database_Objects/05-cursors.md) |

## Day 3 — ER notation, relational शब्द और basic DML

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | ER notation (symbols) समझाइए | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 2 | **Table का tuple, domain, cardinality और degree** | [Relational model](../01_Database_Fundamentals/07-relational-model.md) |
| 3 | Referential constraints और उनके प्रकार (CASCADE, SET NULL...) | [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) |
| 4 | Table की values update कैसे करें | [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) |
| 5 | Table से rows delete कैसे करें | [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) |
| 6 | **DBMS applications का architecture (1-tier, 2-tier, 3-tier)** | [DBMS architecture](../01_Database_Fundamentals/04-dbms-architecture.md) |
| 7 | **DBMS vs file system** | [DBMS vs file system](../01_Database_Fundamentals/02-dbms-vs-file-system.md) |
| 8 | WHERE clause समझाइए | [WHERE and operators](../03_Querying_Data/02-where-and-operators.md) |
| 9 | DBMS में specialization और उसके प्रकार | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 10 | DBMS में generalization | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 11 | Aggregation (ER concept) बनाम aggregate functions (SQL) | [ER model](../01_Database_Fundamentals/06-er-model.md), [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) |

> **Note:** ER model का "aggregation" (relationship को एक entity की तरह मानना) और SQL के aggregate functions जैसे SUM() एक चीज़ नहीं हैं। Interviewers जानबूझकर दोनों को मिलाते हैं।

## Day 4 — Keys, integrity और पहले joins

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | **Foreign keys** | [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) |
| 2 | Integrity constraints (domain, entity, referential) | [Constraints](../04_Constraints_and_Keys/01-constraints.md) |
| 3 | **INNER JOIN code के साथ** | [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) |
| 4 | **LEFT JOIN code के साथ** | [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) |
| 5 | Aggregate functions: MIN(), MAX(), COUNT(), SUM(), AVG() | [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) |
| 6 | Company database का ER diagram बनाइए | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 7 | Student management system का ER diagram बनाइए | [ER model](../01_Database_Fundamentals/06-er-model.md) |
| 8 | **Super key, candidate key, alternate key** | [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md) |
| 9 | Surrogate keys उदाहरण के साथ | [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md) |
| 10 | Referencing table बनाम referenced table | [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) |

यह join आँख बंद करके लिख पाना चाहिए:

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

## Day 5 — Relational algebra, functional dependency, DML की बारीकियाँ

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | Relational operators: sigma (select), pi (project), rho (rename) | [Relational model](../01_Database_Fundamentals/07-relational-model.md) |
| 2 | **Join के प्रकार समझाइए** | [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) |
| 3 | **Functional dependency और उसके प्रकार (trivial, non-trivial)** | [Functional dependency](../09_Normalization/01-functional-dependency.md) |
| 4 | Determinant और dependent क्या हैं? | [Functional dependency](../09_Normalization/01-functional-dependency.md) |
| 5 | FD के नियम (Armstrong's axioms) — "RAT": Reflexivity, Augmentation, Transitivity | [Functional dependency](../09_Normalization/01-functional-dependency.md) |
| 6 | **Normalization और उसके प्रकार** | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 7 | Table से row (tuple) कैसे हटाएँ | [INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) |
| 8 | **DELETE और TRUNCATE में अंतर** | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 9 | TRUNCATE का उपयोग क्या है? | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 10 | Table rename कैसे करें | [Table operations](../02_SQL_Basics/05-table-operations.md) |
| 11 | Database rename कैसे करें | [Database operations](../02_SQL_Basics/04-database-operations.md) |
| 12 | SELECT DISTINCT | [SELECT and DISTINCT](../03_Querying_Data/01-select-and-distinct.md) |
| 13 | COUNT() function | [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) |
| 14 | IN clause का उपयोग | [IN, BETWEEN, LIKE](../03_Querying_Data/03-in-between-like.md) |
| 15 | NOT IN कैसे काम करता है (और उसका NULL trap) | [IN, BETWEEN, LIKE](../03_Querying_Data/03-in-between-like.md), [NULL handling](../03_Querying_Data/05-null-handling.md) |

> **Interview tip:** अगर NOT IN के अंदर वाली subquery एक भी NULL लौटाए, तो पूरी query शून्य rows देती है। यह बताएँगे तो अलग दिखेंगे।

## Day 6 — Normalization, transactions, indexing, scaling

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | **Normalization की ज़रूरत क्यों है?** | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 2 | 1NF समझाइए | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 3 | Partial dependency | [Normal forms](../09_Normalization/02-normal-forms.md) |
| 4 | **ACID properties क्या हैं?** | [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md) |
| 5 | Database की shadow copy क्या है? | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 6 | db-pointer समझाइए (shadow copy scheme) | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 7 | **DBMS में transaction states** | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 8 | Transaction log कैसे काम करता है | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 9 | Clustering या replica set क्या है? | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 10 | **Indexing क्या है? Dense बनाम sparse index** | [Indexes](../08_Database_Objects/02-indexes.md) |
| 11 | **Partitioning बनाम sharding** | [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md) |
| 12 | **Database scaling: vertical बनाम horizontal** | [Database scaling](../12_Scaling_and_Distributed_Databases/01-database-scaling.md) |
| 13 | **Distributed databases में CAP theorem** | [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md) |

## Day 7 — Distributed, advanced SQL और मिला-जुला revision

Owner के मूल प्लान में यह हिस्सा day 7–11 में फैला है। ज़्यादा समय हो तो वैसे ही बाँटें: replication (day 7–8), sync बनाम async (day 9–11), फिर मिली-जुली list।

**Part A — distributed databases और concurrency**

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 1 | **Master–slave (source–replica) architecture** | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 2 | **Database में replication कैसे होता है?** | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 3 | Asynchronous बनाम synchronous replication | [Replication](../12_Scaling_and_Distributed_Databases/02-replication.md) |
| 4 | **DBMS में deadlock** | [Deadlocks](../10_Transactions_and_Concurrency/05-deadlocks.md) |
| 5 | Transaction की states (Day 6 से दोहराएँ) | [Transaction states and log](../10_Transactions_and_Concurrency/03-transaction-states-and-log.md) |
| 6 | Consistent hashing | [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md) |
| 7 | Shard क्या होता है? | [Partitioning and sharding](../12_Scaling_and_Distributed_Databases/03-partitioning-and-sharding.md) |
| 8 | Partition tolerance का मतलब क्या है? | [CAP theorem](../12_Scaling_and_Distributed_Databases/04-cap-theorem.md) |

**Part B — advanced SQL (बहुत पूछे जाने वाले)**

| # | सवाल | यह note पढ़ें |
|---|---|---|
| 9 | Denormalization और इसे कब इस्तेमाल करें | [Denormalization](../09_Normalization/03-denormalization.md) |
| 10 | **Self join और इसे कब इस्तेमाल करें** | [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md) |
| 11 | **Subqueries क्या हैं और join से कैसे अलग हैं** | [Subqueries](../07_Subqueries_and_CTEs/01-subqueries.md) |
| 12 | **UNION बनाम UNION ALL** | [UNION, INTERSECT, EXCEPT](../06_Joins_and_Set_Operations/05-union-intersect-except.md) |
| 13 | **SQL injection कैसे काम करता है और इसे कैसे रोकें?** | [SQL injection](../11_Performance_and_Security/02-sql-injection.md) |
| 14 | **GROUP BY बनाम HAVING** | [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) |
| 15 | Correlated subquery और इसे कब इस्तेमाल करें | [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md) |
| 16 | **Stored procedure बनाम function** | [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md) |
| 17 | **SQL query performance कैसे optimize करते हैं?** | [Query optimization](../11_Performance_and_Security/01-query-optimization.md) |
| 18 | NULL values कैसे handle करते हैं? | [NULL handling](../03_Querying_Data/05-null-handling.md) |
| 19 | CASE statement का उद्देश्य | [CASE expression](../03_Querying_Data/06-case-expression.md) |
| 20 | **View क्या है?** | [Views](../08_Database_Objects/01-views.md) |
| 21 | **CTEs क्या हैं और कैसे इस्तेमाल करें?** | [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md) |
| 22 | SQL में paging कैसे करते हैं? | [ORDER BY, LIMIT, OFFSET](../03_Querying_Data/04-order-by-limit-offset.md), [Query optimization](../11_Performance_and_Security/01-query-optimization.md) |
| 23 | Natural join और इसे कब इस्तेमाल करें | [Self, cross, natural join](../06_Joins_and_Set_Operations/04-self-cross-natural-join.md) |

**Part C — जितना हो सके revise करें**

| गतिविधि | कहाँ |
|---|---|
| Rapid-fire सवाल-जवाब | [Interview questions](02-interview-questions.md) |
| Mnemonics (TCCARD, CARS, D3T...) | [Memory tricks](03-memory-tricks.md) |
| Timed mock test (queries लिखें) | [Practice queries](04-practice-queries.md) |
| Day 1–6 की आपकी red list | आपकी notebook |

## Common mistakes

- सिर्फ़ पढ़ना, queries कभी type न करना। Interview के दिन उँगलियों को syntax याद नहीं होगा।
- सातों दिन SQL पर लगा देना और DBMS theory (ER model, normalization, transactions) छोड़ देना। ज़्यादातर interviews दोनों पूछते हैं।
- बिना एक उदाहरण के definitions रटना। "Foreign key primary key को reference करती है" कमज़ोर है; `employees.dept_id -> departments.dept_id` दिखाना मज़बूत है।
- पुराने दिन revise न करना। 15 मिनट के morning review के बिना Day 5 तक Day 1 भूल जाएँगे।
- Day 7 को optional समझना। Replication, CAP, SQL injection और query optimization backend roles के पसंदीदा सवाल हैं।

## Interview questions

**Q: जो सवाल आधा आता हो, उसका जवाब कैसे दें?**
जो definition पक्की पता है वह बोलें, एक छोटा उदाहरण दें, और ईमानदारी से बताएँ कि जानकारी कहाँ तक है। Interviewers bluff से ज़्यादा स्पष्टता को महत्व देते हैं।

**Q: बोला हुआ जवाब कितना लंबा होना चाहिए?**
लगभग 30–90 सेकंड: definition, एक उदाहरण, एक gotcha या तुलना। फिर रुकें और interviewer को follow-up पूछने दें।

**Q: Backend roles के लिए सबसे ज़्यादा कौन से topics पूछे जाते हैं?**
Joins, GROUP BY/HAVING, keys, normalization, ACID और isolation levels, indexing, query optimization, SQL injection, और replication/sharding की बुनियाद।

**Q: Live query लिखते समय अटक जाऊँ तो?**
Steps बोलकर बताएँ: कौन सी tables, कौन सा join, कौन सा filter, कौन सी grouping। पहले FROM और JOIN लिखें, SELECT सबसे आख़िर में।

## Quick recap

- सात दिन: बुनियाद, ER model, relational शब्द और DML, keys और joins, FD और normalization, transactions और scaling, distributed के साथ advanced SQL।
- पहले बोलकर जवाब दें, फिर linked note खोलें और green, yellow या red mark करें।
- हर query MySQL 8 में type करें; सिर्फ़ पढ़ें नहीं।
- रोज़ सुबह 15 मिनट कल के red सवाल revise करें।
- अंत में इस folder के interview questions, memory tricks और practice queries करें।

Slow progress is better than no progress. (धीमी प्रगति, कोई प्रगति न होने से बेहतर है।)
