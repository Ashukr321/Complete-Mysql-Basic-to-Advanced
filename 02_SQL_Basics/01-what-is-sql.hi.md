# SQL क्या है

SQL एक standard भाषा है जिससे relational database को data store, बदलने और निकालने के लिए कहा जाता है। MySQL एक database है जो SQL समझता है।

## क्या और क्यों

सोचिए स्कूल ऑफिस में एक बहुत बड़ा register रखा है। आप खुद अंदर जाकर पन्ने नहीं पलटते। आप clerk को एक पर्ची देते हैं: "Class 10 के उन सब students के नाम दो जिनके 90 से ज़्यादा marks हैं।" Clerk को पता है सब कहाँ रखा है और वह जवाब ले आता है।

- **Register** database है।
- **Clerk** database engine (MySQL) है।
- **पर्ची** आपकी SQL query है।

SQL (Structured Query Language, बोलते हैं "S-Q-L" या "sequel") उसी पर्ची की भाषा है। यह **declarative** है: आप बताते हैं *क्या* चाहिए, *कैसे* ढूँढना है यह नहीं। सबसे तेज़ तरीका engine खुद तय करता है।

```sql
SELECT name, salary
FROM employees
WHERE salary > 60000;
```

| name | salary |
|---|---|
| Priya | 75000 |
| Rahul | 82000 |

आपने MySQL को नहीं बताया कि कौन-सी file खोलनी है या कौन-सा loop चलाना है। यही SQL की ताकत है।

## छोटा-सा इतिहास

| वर्ष | घटना |
|---|---|
| 1970 | E. F. Codd (IBM) ने relational model प्रकाशित किया |
| 1974 | IBM ने System R project के लिए SEQUEL बनाया |
| 1979 | Oracle ने पहला commercial SQL database उतारा |
| 1986 | SQL ANSI standard बना (1987 में ISO) |
| 1995 | MySQL पहली बार release हुआ (MySQL AB, Sweden) |
| 2010 | Sun Microsystems के ज़रिए Oracle ने MySQL ले लिया |
| 2018 | MySQL 8.0 आया window functions, CTEs, JSON सुधारों के साथ |

> **Note:** Trademark समस्या के कारण नाम SEQUEL से SQL किया गया, इसलिए दोनों उच्चारण आम हैं।

## SQL vs MySQL

Beginners की सबसे आम उलझन यही है।

| बिंदु | SQL | MySQL |
|---|---|---|
| क्या है | एक भाषा | एक software (RDBMS) |
| मालिक | ANSI/ISO standard | Oracle Corporation (open source, GPL) |
| काम | Queries का वर्णन करना | Data store करना और SQL queries चलाना |
| विकल्प | कोई नहीं, यही standard है | PostgreSQL, Oracle, SQL Server, SQLite |
| उदाहरण | English व्याकरण | एक व्यक्ति जो English बोलता है |

हर RDBMS SQL अपने लहजे (dialect) में बोलता है। जैसे MySQL `LIMIT 5` इस्तेमाल करता है, SQL Server `TOP 5`।

> **Interview tip:** कहिए "SQL भाषा है, MySQL एक relational database management system है जो SQL को implement करता है।" छोटा और सही।

## MySQL 8 और Workbench install करना (संक्षेप में)

1. Official MySQL downloads page पर जाएँ और **MySQL Installer** (Windows) या DMG (macOS) लें। Ubuntu पर: `sudo apt install mysql-server`।
2. **Developer Default** चुनें (Server + Workbench + Shell)।
3. मज़बूत **root password** रखें और port **3306** रहने दें।
4. **MySQL Workbench** खोलें, `localhost:3306` का connection बनाएँ, root से login करें।
5. या command line इस्तेमाल करें:

```sql
-- terminal में: mysql -u root -p
SELECT VERSION();
```

| VERSION() |
|---|
| 8.0.36 |

> **Tip:** रोज़ root इस्तेमाल करने के बजाय practice के लिए अलग user बनाएँ। देखें [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md)।

## Query कैसे process होती है

Enter दबाते ही MySQL text को सीधे "run" नहीं करता। यह कई चरणों से गुज़रता है:

| Step | चरण | क्या होता है |
|---|---|---|
| 1 | Connection | Client जुड़ता है, user और password जाँचे जाते हैं |
| 2 | Parser | Text tokens में टूटता है और grammar जाँची जाती है (syntax errors यहीं आते हैं) |
| 3 | Preprocessor | जाँचता है कि tables और columns मौजूद हैं और आपके पास privileges हैं |
| 4 | Optimizer | सबसे सस्ता plan चुनता है: कौन-सा index, कौन-सा join order |
| 5 | Execution engine | Storage engine (InnoDB) को call करके plan चलाता है |
| 6 | Result | Rows client को वापस भेजी जाती हैं |

Optimizer ने क्या चुना, यह `EXPLAIN` से देख सकते हैं:

```sql
EXPLAIN SELECT * FROM employees WHERE emp_id = 3;
```

| id | select_type | table | type | key | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | employees | const | PRIMARY | 1 |

इसके बारे में और [Query optimization](../11_Performance_and_Security/01-query-optimization.md) में।

### SELECT का logical order

Clauses आप एक क्रम में लिखते हैं, MySQL दूसरे क्रम में evaluate करता है:

| लिखने का क्रम | Logical execution order |
|---|---|
| SELECT | 1. FROM / JOIN |
| FROM | 2. WHERE |
| WHERE | 3. GROUP BY |
| GROUP BY | 4. HAVING |
| HAVING | 5. SELECT |
| ORDER BY | 6. DISTINCT |
| LIMIT | 7. ORDER BY |
|  | 8. LIMIT |

> **Interview tip:** इसी क्रम के कारण SELECT का alias WHERE में इस्तेमाल नहीं कर सकते: WHERE, SELECT से पहले चलता है।

## Syntax के नियम

- Statement semicolon `;` से खत्म होता है (shell में कई statements चलाते समय ज़रूरी)।
- Keywords case sensitive नहीं हैं: `select`, `SELECT`, `SeLeCt` सब चलेगा। परंपरा: keywords UPPERCASE में।
- Whitespace और नई lines मायने नहीं रखतीं, इसलिए लंबी queries को कई lines में तोड़ें।
- Strings single quotes में: `'Delhi'`। Default MySQL mode में double quotes भी चलते हैं, पर single quotes standard हैं।
- Space वाले या reserved word वाले identifiers backticks में: `` `order` ``, `` `first name` ``।

```sql
select name from employees where dept_id = 2;
SELECT name
FROM   employees
WHERE  dept_id = 2;   -- वही query, ज़्यादा पढ़ने लायक
```

## Comments

```sql
-- single-line comment (-- के बाद space ज़रूरी)
# यह भी single-line comment (सिर्फ MySQL)
/* multi-line
   comment */
SELECT name /* inline comment */ FROM employees;
```

> **Note:** MySQL में `--` के बाद space या tab होना चाहिए। बिना space के `--comment` comment नहीं माना जाता।

## Case sensitivity

| चीज़ | Case sensitive? |
|---|---|
| Keywords (SELECT, FROM) | नहीं |
| Column names, aliases | नहीं |
| Database और table names | OS पर निर्भर: Linux पर हाँ, Windows/macOS पर नहीं (`lower_case_table_names` नियंत्रित करता है) |
| String comparison (`'abc' = 'ABC'`) | Default collation `utf8mb4_0900_ai_ci` में नहीं (ci = case insensitive) |

```sql
SELECT 'abc' = 'ABC' AS same;
```

| same |
|---|
| 1 |

> **Tip:** Table names हमेशा lowercase में लिखें। जो code आपके Windows laptop पर चलता है वह Linux server पर case मिलाने से टूट सकता है।

## आम गलतियाँ

- कहना "मुझे MySQL language आती है"। MySQL भाषा नहीं है; SQL है।
- Shell में semicolon भूल जाना और output का इंतज़ार करते रहना (prompt `->` दिखाता है)।
- बिना space के `--comment` लिखना।
- Strings के लिए double quotes; `ANSI_QUOTES` mode चालू हो तो टूट जाता है।
- SELECT का alias WHERE में इस्तेमाल करना।
- Table names में case मिलाकर Linux पर deploy करना।

## Interview questions

**Q1. SQL क्या है?**
एक declarative, standard भाषा जो relational databases में data बनाने, query करने, बदलने और नियंत्रित करने के लिए इस्तेमाल होती है।

**Q2. SQL और MySQL में क्या अंतर है?**
SQL भाषा है; MySQL एक open-source RDBMS है जो data store करता है और SQL execute करता है।

**Q3. क्या SQL case sensitive है?**
Keywords नहीं। Table names OS पर निर्भर करते हैं। String comparison collation पर निर्भर करता है (MySQL 8 में default case-insensitive)।

**Q4. Query चलाने पर क्या होता है?**
Parse, objects और privileges की जाँच, optimize करके plan, storage engine से execute, result वापस।

**Q5. SELECT किस क्रम में evaluate होता है?**
FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT।

## Quick recap

- SQL = भाषा, MySQL = RDBMS जो SQL चलाता है।
- SQL declarative है: result बताइए, steps नहीं।
- Query flow: parser, preprocessor, optimizer, executor, result।
- Logical order FROM से शुरू होता है, SELECT से नहीं।
- Statements `;` से खत्म, strings single quotes में, keywords परंपरा से uppercase।
- Comments: `-- `, `#`, `/* */`।
- Linux पर table names case sensitive हो सकते हैं; lowercase रखें।
