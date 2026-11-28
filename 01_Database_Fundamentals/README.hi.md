# डेटाबेस फंडामेंटल्स

हर SQL सीखने वाले के लिए पहली theory: data और database क्या है, DBMS files से बेहतर क्यों है, यह कैसे बना है, और ER व relational model से data कैसे model करते हैं।

## आप क्या सीखेंगे

पहली query लिखने से पहले यह समझना ज़रूरी है कि database असल में क्या है और कैसे व्यवस्थित होता है। इस section में वे DBMS concepts हैं जो interviewer शुरुआती दस मिनट में पूछते हैं: DBMS vs file system, DBMS vs RDBMS, three-schema architecture, data independence, ER diagram और relational algebra।

## यह क्यों ज़रूरी है

SQL सिर्फ़ एक भाषा है जिससे relational database से बात की जाती है। अगर entity, relationship, key और relation समझ आ गए, तो आगे के सारे SQL topics (joins, constraints, normalization) जादू नहीं, स्वाभाविक लगेंगे।

## क्रम से topics

| # | Topic | एक लाइन |
|---|---|---|
| 1 | [Data और database](01-data-and-database.md) | Data vs information, database क्या है, databases के प्रकार |
| 2 | [DBMS vs file system](02-dbms-vs-file-system.md) | Flat files की समस्याएँ और DBMS उन्हें कैसे हल करता है |
| 3 | [DBMS vs RDBMS](03-dbms-vs-rdbms.md) | DBMS का वर्गीकरण और DBMS vs RDBMS का अंतर |
| 4 | [DBMS architecture](04-dbms-architecture.md) | 1/2/3-tier architecture, abstraction के तीन levels, data independence |
| 5 | [Data models](05-data-models.md) | Hierarchical, network, relational, ER और object-oriented models |
| 6 | [ER model](06-er-model.md) | Entity, attribute, relationship, cardinality और ER से tables |
| 7 | [Relational model](07-relational-model.md) | Relation, tuple, domain और relational algebra SQL के साथ |

> **Tip:** इन्हें क्रम से पढ़ें। हर topic पिछले topic के शब्दों का उपयोग करता है।

अगला section: [SQL Basics](../02_SQL_Basics/01-what-is-sql.md)।
