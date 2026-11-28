# SQL Basics

MySQL 8 पर असली SQL लिखना शुरू करें: command types, data types, और databases व tables बनाना, बदलना और भरना।

## आप क्या सीखेंगे

यह section theory को practice में बदलता है। Database fundamentals के बाद अब आप सीधे MySQL से बात करेंगे। आप सीखेंगे कि SQL commands किन families में बँटी हैं, हर column के लिए सही data type कैसे चुनें, और databases व tables कैसे बनाएँ और उनमें data कैसे डालें।

## यह क्यों ज़रूरी है

हर backend job में ये commands रोज़ इस्तेमाल होते हैं, और interviewers को यहाँ के classic traps बहुत पसंद हैं: CHAR vs VARCHAR, DATETIME vs TIMESTAMP, DELETE vs TRUNCATE vs DROP। ये पक्के हो गए तो बाकी SQL बहुत आसान लगेगा।

## Topics क्रम से

| # | Topic | एक line |
|---|---|---|
| 1 | [SQL क्या है](01-what-is-sql.md) | SQL क्या है, SQL vs MySQL, MySQL 8 install, query कैसे process होती है, syntax rules |
| 2 | [SQL command types](02-sql-command-types.md) | DDL, DML, DQL, DCL, TCL हर command के साथ और owner के mnemonics |
| 3 | [Data types](03-data-types.md) | Numeric, string, binary, date/time, BOOLEAN, JSON और सही चुनाव |
| 4 | [Database operations](04-database-operations.md) | CREATE, SHOW, USE, DROP database, rename का workaround, charset और collation |
| 5 | [Table operations](05-table-operations.md) | CREATE, DESCRIBE, ALTER, RENAME, DROP vs TRUNCATE vs DELETE, temporary tables |
| 6 | [INSERT, UPDATE, DELETE](06-insert-update-delete.md) | Rows को सुरक्षित तरीके से add, change और remove करना |

> **Tip:** MySQL 8 shell या Workbench खुला रखें और हर query खुद type करें। SQL पढ़ना और लिखना एक चीज़ नहीं है।
