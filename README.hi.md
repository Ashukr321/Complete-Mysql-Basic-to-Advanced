# संपूर्ण MySQL: बेसिक से एडवांस तक

MySQL और DBMS की क्रमवार यात्रा: "database क्या होता है?" से लेकर indexing, transactions, scaling और interview की तैयारी तक, English, Hinglish और हिंदी में।

## इन नोट्स को कैसे पढ़ें

- सेक्शन को क्रम से पढ़ें। हर सेक्शन पिछले सेक्शन पर आधारित है।
- हर विषय एक असल ज़िंदगी के उदाहरण से शुरू होता है, फिर concept, फिर MySQL 8 की queries उनके output के साथ, आम गलतियाँ, interview के सवाल और एक छोटा सारांश।
- Queries को खुद MySQL Workbench या `mysql` CLI में टाइप करें। सिर्फ़ पढ़ना काफ़ी नहीं है।
- ऊपर की पट्टी में भाषा बदलने के विकल्प से किसी भी पेज को **English**, **Hinglish** या **हिंदी** में पढ़ें।

## सीखने का क्रम

| # | सेक्शन | आप क्या सीखेंगे |
|---|---|---|
| 1 | [Database Fundamentals](01_Database_Fundamentals/README.md) | Data, DBMS बनाम file system, RDBMS, architecture, data models, ER model, relational model |
| 2 | [SQL Basics](02_SQL_Basics/README.md) | SQL क्या है, command के प्रकार (DDL/DML/DCL/TCL), data types, database और tables, INSERT/UPDATE/DELETE |
| 3 | [Querying Data](03_Querying_Data/README.md) | SELECT, WHERE, IN/BETWEEN/LIKE, ORDER BY, LIMIT, NULL handling, CASE |
| 4 | [Constraints and Keys](04_Constraints_and_Keys/README.md) | NOT NULL, UNIQUE, CHECK, DEFAULT, primary/foreign keys, सभी प्रकार की keys |
| 5 | [Functions and Grouping](05_Functions_and_Grouping/README.md) | Aggregate functions, GROUP BY, HAVING, string/date/numeric functions |
| 6 | [Joins and Set Operations](06_Joins_and_Set_Operations/README.md) | INNER, OUTER, SELF, CROSS और NATURAL joins, UNION, INTERSECT, EXCEPT |
| 7 | [Subqueries and CTEs](07_Subqueries_and_CTEs/README.md) | Subqueries, correlated subqueries, CTEs, recursive CTEs, window functions |
| 8 | [Database Objects](08_Database_Objects/README.md) | Views, indexes, stored procedures, functions, triggers, cursors |
| 9 | [Normalization](09_Normalization/README.md) | Functional dependency, 1NF से BCNF, denormalization |
| 10 | [Transactions and Concurrency](10_Transactions_and_Concurrency/README.md) | ACID, COMMIT/ROLLBACK/SAVEPOINT, transaction states, isolation levels, deadlocks |
| 11 | [Performance and Security](11_Performance_and_Security/README.md) | EXPLAIN और query tuning, SQL injection, users और privileges, backups |
| 12 | [Scaling and Distributed Databases](12_Scaling_and_Distributed_Databases/README.md) | Scaling, replication, partitioning, sharding, CAP theorem |
| 13 | [Interview Revision](13_Interview_Revision/README.md) | 7 दिन का revision plan, interview के सवाल, याद रखने की tricks, practice queries |

## पूरा सिलेबस एक नक्शे पर

नीचे दिया गया interactive mind map इस कोर्स के हर SQL विषय को कवर करता है। Interview से पहले जल्दी दोहराने के लिए इसका इस्तेमाल करें।

> **Tip:** धीमी प्रगति, कोई प्रगति न होने से बेहतर है। रोज़ एक विषय, practice queries के साथ, काफ़ी है।

## इस repo में संदर्भ सामग्री

ये नोट्स repo के root में रखी PDFs और sheets से लिखे गए हैं: *MySQL Notes for Professionals*, *SQL complete notes*, *SQL Handwritten Notes*, *SQL keys*, *SQL* topic-wise guide, *sql dbms interview revision* plan, *sql topic must cover list* और *sql dbms Day revision* sheet।

इन नोट्स को दिखाने वाली वेबसाइट [`website/`](website/README.md) फ़ोल्डर में है।
