# MySQL में Query Optimization

Query optimization का मतलब है धीमी SQL query को तेज़ बनाना: execution plan पढ़ना, सही index लगाना और query ऐसे लिखना कि MySQL कम काम करे।

## क्या और क्यों

सोचिए एक library है जिसमें 1 लाख किताबें हैं। आप librarian से "Database Systems by Korth" माँगते हैं और कोई catalogue नहीं है, तो वह हर shelf देखेगी (यह है **full table scan**)। अगर title के हिसाब से sorted catalogue (**index**) है, तो वह सीधे सही shelf पर जाएगी। Query optimization ज़्यादातर यही है: MySQL को अच्छा catalogue देना और सवाल ऐसे पूछना कि वह उस catalogue का इस्तेमाल कर सके।

क्यों ज़रूरी है:

- एक query जो 2 सेकंड लेती है और मिनट में 1,000 बार चलती है, पूरा server गिरा सकती है।
- तेज़ query मतलब कम locks, कम timeouts और सस्ता hardware।
- "धीमी query को कैसे optimize करेंगे?" backend interview का सबसे आम सवाल है।

हम running example table इस्तेमाल करेंगे:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Asha | 10 | 90000 | NULL | 2019-04-01 |
| 2 | Ravi | 20 | 60000 | 1 | 2021-07-15 |
| 3 | Neha | 10 | 75000 | 1 | 2022-01-10 |

मान लीजिए production में इसमें 10 लाख (1 million) rows हैं।

## धीमी query को कैसे approach करें

हर बार यही steps अपनाइए:

1. **ढूँढिए** — slow query log या APM tool इस्तेमाल करें, अंदाज़ा न लगाएँ।
2. **मापिए** — query चलाएँ, समय और rows नोट करें।
3. **Plan पढ़िए** — `EXPLAIN` / `EXPLAIN ANALYZE`।
4. **सबसे बड़ी समस्या पहले ठीक करें** — अक्सर missing index या non-sargable `WHERE`।
5. **फिर से मापिए** — पक्का करें कि plan और समय बेहतर हुआ।
6. **Side effects जाँचिए** — नए index `INSERT`/`UPDATE` को धीमा करते हैं और disk लेते हैं।

## EXPLAIN पढ़ना

`EXPLAIN` बताता है कि MySQL query को कैसे चलाने की योजना बना रहा है, बिना query चलाए।

```sql
EXPLAIN SELECT name, salary FROM employees WHERE dept_id = 10;
```

| id | select_type | table | type | possible_keys | key | rows | Extra |
|---|---|---|---|---|---|---|---|
| 1 | SIMPLE | employees | ALL | NULL | NULL | 998214 | Using where |

`type = ALL` और `key = NULL` का मतलब है लगभग 10 लाख rows का full table scan। Index जोड़िए:

```sql
CREATE INDEX idx_emp_dept ON employees(dept_id);
EXPLAIN SELECT name, salary FROM employees WHERE dept_id = 10;
```

| id | select_type | table | type | possible_keys | key | rows | Extra |
|---|---|---|---|---|---|---|---|
| 1 | SIMPLE | employees | ref | idx_emp_dept | idx_emp_dept | 41230 | NULL |

### काम के columns

| Column | क्या बताता है |
|---|---|
| `type` | Access method। सबसे अच्छे से सबसे खराब: `system` > `const` > `eq_ref` > `ref` > `range` > `index` > `ALL` |
| `possible_keys` | वे indexes जिन्हें MySQL इस्तेमाल कर सकता है |
| `key` | जो index असल में चुना गया (`NULL` = कोई नहीं) |
| `rows` | कितनी rows जाँचनी पड़ेंगी (अनुमान) — कम = बेहतर |
| `Extra` | अतिरिक्त काम, नीचे देखें |

| `Extra` value | मतलब |
|---|---|
| `Using index` | Covering index — सिर्फ़ index से जवाब मिल गया, बहुत अच्छा |
| `Using where` | Rows पढ़ने के बाद filter हुईं |
| `Using filesort` | अतिरिक्त sort step, अक्सर `ORDER BY` जब उपयोगी index नहीं है |
| `Using temporary` | Temporary table बनी, `GROUP BY` / `DISTINCT` में आम |

### EXPLAIN ANALYZE (MySQL 8.0.18+)

`EXPLAIN ANALYZE` query को सच में चलाता है और अनुमान के साथ असली समय और असली row count दिखाता है।

```sql
EXPLAIN ANALYZE SELECT name FROM employees WHERE dept_id = 10;
```

```
-> Index lookup on employees using idx_emp_dept (dept_id=10)
   (cost=4520 rows=41230) (actual time=0.05..18.3 rows=41102 loops=1)
```

> **Tip:** अगर अनुमानित `rows` और असली `rows` में बहुत फ़र्क है, तो statistics पुरानी हैं। `ANALYZE TABLE employees;` चलाइए।

## Indexing strategy

Basics के लिए [Indexes](../08_Database_Objects/02-indexes.md) देखें। मुख्य नियम:

- `WHERE`, `JOIN ... ON`, `ORDER BY` और `GROUP BY` वाले columns पर index लगाइए।
- High-selectivity columns (email, order_id) को चुनिए, low वाले (gender, 2 value वाला status) को नहीं।
- **Composite index और leftmost prefix:** `(dept_id, salary)` पर index `WHERE dept_id = 10` और `WHERE dept_id = 10 AND salary > 50000` में मदद करता है, लेकिन अकेले `WHERE salary > 50000` में नहीं।
- Equality वाले columns पहले, range वाले आख़िर में रखिए।
- **Covering index:** query के सारे columns index में डाल दीजिए ताकि MySQL table को छुए ही नहीं।

```sql
CREATE INDEX idx_dept_salary_name ON employees(dept_id, salary, name);
EXPLAIN SELECT name FROM employees WHERE dept_id = 10 AND salary > 70000;
```

| type | key | rows | Extra |
|---|---|---|---|
| range | idx_dept_salary_name | 8120 | Using where; Using index |

> **Note:** हर index data की एक copy है जो हर write पर update होती है। हर column पर index मत लगाइए।

## SELECT * से बचें

`SELECT *` हर column पढ़ता है, network पर ज़्यादा bytes भेजता है, covering index तोड़ देता है और नए columns जुड़ने पर code तोड़ सकता है। सिर्फ़ जो चाहिए वही माँगिए:

```sql
-- गलत
SELECT * FROM employees WHERE dept_id = 10;
-- सही
SELECT emp_id, name, salary FROM employees WHERE dept_id = 10;
```

## Sargable WHERE clause

Condition **sargable** (Search ARGument ABLE) तब होती है जब MySQL उसके लिए index इस्तेमाल कर सके। Indexed column को function या calculation में लपेटने से index बेकार हो जाता है।

| Non-sargable (index ignore) | Sargable rewrite |
|---|---|
| `WHERE YEAR(hire_date) = 2022` | `WHERE hire_date >= '2022-01-01' AND hire_date < '2023-01-01'` |
| `WHERE salary * 12 > 900000` | `WHERE salary > 75000` |
| `WHERE LOWER(email) = 'a@x.com'` | email को lower-case में store करें, या functional index इस्तेमाल करें |
| `WHERE name LIKE '%sha'` | `WHERE name LIKE 'Ash%'` (शुरू में wildcard index इस्तेमाल नहीं कर सकता) |
| `WHERE phone = 9876543210` (phone VARCHAR है) | `WHERE phone = '9876543210'` (implicit cast से बचें) |

अगर function सच में चाहिए तो MySQL 8 functional index support करता है:

```sql
CREATE INDEX idx_hire_year ON employees((YEAR(hire_date)));
```

## Joins को optimize करना

- दोनों तरफ़ के join columns पर index लगाइए, ख़ासकर foreign key (`employees.dept_id`) पर।
- Join columns का data type और collation एक जैसा होना चाहिए, वरना index skip हो सकता है।
- पहले filter कीजिए: बड़ी tables join करने से पहले `WHERE` से rows कम कीजिए।
- सिर्फ़ ज़रूरी tables join कीजिए।

```sql
EXPLAIN
SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
WHERE e.salary > 80000;
```

| table | type | key | rows |
|---|---|---|---|
| e | range | idx_salary | 5200 |
| d | eq_ref | PRIMARY | 1 |

`departments` पर `eq_ref` मतलब हर employee के लिए एक primary-key lookup — आदर्श स्थिति। Join के प्रकार [Joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) में सीखिए।

## EXISTS vs IN

```sql
-- वे customers जिन्होंने कम से कम एक order दिया
SELECT c.customer_id, c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

| | `IN (subquery)` | `EXISTS (subquery)` |
|---|---|---|
| जल्दी रुकता है | नहीं, पूरी list बनाता है | हाँ, पहले match पर रुक जाता है |
| कब अच्छा | Subquery का result छोटा हो | Outer table छोटी, inner बड़ी और indexed |
| NULL trap | List में एक NULL हो तो `NOT IN` कुछ return नहीं करता | `NOT EXISTS` NULL-safe है |

> **Note:** MySQL 8 अक्सर दोनों को semi-join में बदल देता है, इसलिए नियम पर भरोसा करने के बजाय `EXPLAIN` देखिए। हमेशा `NOT IN` की जगह `NOT EXISTS` चुनिए। ज़्यादा जानकारी [Correlated subqueries](../07_Subqueries_and_CTEs/02-correlated-subqueries.md) में।

## LIMIT और keyset pagination

`LIMIT 20 OFFSET 100000` फिर भी 1,00,000 rows पढ़ता है और फेंक देता है। जितना गहरा page, उतना धीमा।

```sql
-- Offset pagination: गहरे pages पर धीमा
SELECT emp_id, name FROM employees ORDER BY emp_id LIMIT 20 OFFSET 100000;

-- Keyset (seek) pagination: पिछले page का आख़िरी emp_id याद रखें
SELECT emp_id, name FROM employees
WHERE emp_id > 100020
ORDER BY emp_id
LIMIT 20;
```

| Method | Page 1 | Page 5000 | किसी भी page पर jump |
|---|---|---|---|
| OFFSET | तेज़ | धीमा | हाँ |
| Keyset | तेज़ | तेज़ | नहीं (सिर्फ़ next/previous) |

## Slow query log

MySQL को ख़ुद बताने दीजिए कि कौन सी queries धीमी हैं:

```sql
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;                    -- सेकंड में
SET GLOBAL log_queries_not_using_indexes = 'ON';
SHOW VARIABLES LIKE 'slow_query_log_file';
```

| Variable_name | Value |
|---|---|
| slow_query_log_file | /var/lib/mysql/host-slow.log |

Log का सार `mysqldumpslow -s t /var/lib/mysql/host-slow.log` (कुल समय से sorted) या Percona के `pt-query-digest` से निकालिए।

## N+1 problem

App 100 departments load करता है, फिर हर department के employees के लिए एक अलग query चलाता है: 1 + 100 = 101 queries। हर query तेज़ है, लेकिन इतने round trips performance बिगाड़ देते हैं। ORMs में यह बहुत आम है।

```sql
-- N+1: loop में हर department के लिए एक बार
SELECT * FROM employees WHERE dept_id = ?;

-- समाधान: JOIN (या IN list) के साथ एक ही query
SELECT d.dept_name, e.name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id;
```

ORMs में eager loading इस्तेमाल करें (Sequelize में `include`, Hibernate में `JOIN FETCH`)।

## Configuration knobs

| Setting | क्या करता है | सामान्य सलाह |
|---|---|---|
| `innodb_buffer_pool_size` | InnoDB data और indexes का RAM cache | Dedicated DB server पर RAM का 50–75% |
| `max_connections` | अधिकतम client connections | आँख बंद करके बढ़ाने के बजाय connection pool इस्तेमाल करें |
| `innodb_log_file_size` / `innodb_redo_log_capacity` | Redo log का आकार | बड़ा आकार write-heavy load में मदद करता है |
| `tmp_table_size`, `max_heap_table_size` | In-memory temp table की सीमा | अगर बहुत सारी `Using temporary` disk पर जा रही हैं तो बढ़ाइए |

```sql
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
```

| Variable_name | Value |
|---|---|
| innodb_buffer_pool_size | 134217728 |

Default 128 MB production के लिए बहुत कम है।

> **Interview tip:** कहिए "मैं पहले query और index ठीक करता हूँ, server tuning सबसे आख़िर में।" Config किसी full table scan को नहीं बचा सकता।

## Common mistakes

- `EXPLAIN` पहले और बाद में देखे बिना index जोड़ना।
- Low-selectivity columns पर index या बहुत सारे overlapping indexes बनाना।
- `WHERE` में indexed columns पर function लगाना।
- हर जगह `SELECT *` इस्तेमाल करना।
- बड़ी tables पर infinite scroll के लिए `OFFSET` इस्तेमाल करना।
- ऐसी subquery के साथ `NOT IN` जो NULL return कर सकती है।
- ORM code के अंदर छिपे N+1 pattern को नज़रअंदाज़ करना।

## Interview questions

**Q1. धीमी SQL query को कैसे optimize करेंगे?**
Slow query log से ढूँढिए, `EXPLAIN` चलाइए, index जोड़िए/ठीक कीजिए, `WHERE` को sargable बनाइए, सिर्फ़ ज़रूरी columns select कीजिए, N+1 से बचिए, फिर दोबारा मापिए।

**Q2. EXPLAIN में `type = ALL` का क्या मतलब है?**
Full table scan — MySQL हर row पढ़ता है। अक्सर missing या बेकार index का संकेत।

**Q3. Covering index क्या है?**
ऐसा index जिसमें query के सारे columns हों, ताकि MySQL सिर्फ़ index से जवाब दे (Extra में `Using index`)।

**Q4. `WHERE YEAR(hire_date) = 2022` धीमा क्यों है?**
Function column को index से छिपा देता है। इसे date range में दोबारा लिखिए।

**Q5. EXISTS या IN — कौन तेज़ है?**
निर्भर करता है; `EXISTS` पहले match पर रुक जाता है और NULL-safe है। MySQL 8 अक्सर दोनों को semi-join बना देता है, इसलिए plan देखिए।

**Q6. SQL में efficient pagination कैसे करें?**
बड़े `OFFSET` के बजाय keyset pagination (`WHERE id > last_id ORDER BY id LIMIT n`) इस्तेमाल करें।

## Quick recap

- पहले मापिए: slow query log, फिर `EXPLAIN` / `EXPLAIN ANALYZE`।
- EXPLAIN में `type`, `key`, `rows` और `Extra` देखिए।
- `WHERE`, `JOIN`, `ORDER BY` columns पर index; leftmost prefix नियम याद रखिए।
- `WHERE` को sargable रखिए — indexed columns पर function नहीं।
- `SELECT *`, गहरे `OFFSET`, `NOT IN` और N+1 queries से बचिए।
- `innodb_buffer_pool_size` सबसे आख़िर में tune कीजिए, queries और indexes के बाद।
