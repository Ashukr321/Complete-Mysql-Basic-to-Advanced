# MySQL में Indexes समझें

Index एक sorted data structure है जो MySQL को पूरी table scan किए बिना rows जल्दी खोजने में मदद करता है। B-Tree, index के प्रकार, clustered index और EXPLAIN सीखें।

## Index क्या है और क्यों चाहिए?

Databases पर 1000 पन्नों की एक किताब सोचिए। "Deadlock" खोजने के लिए आप हर पन्ना पढ़ सकते हैं (धीमा), या पीछे वाला **index** खोलें, "deadlock ... page 742" देखें और सीधे वहाँ जाएँ। Database index बिल्कुल ऐसे ही काम करता है।

- Index के बिना MySQL **full table scan** करता है: match खोजने के लिए हर row पढ़ता है।
- Index के साथ MySQL value को sorted structure में खोजता है और सीधे मिलती rows पर पहुँच जाता है।
- Indexes `WHERE`, `JOIN ... ON`, `ORDER BY`, `GROUP BY`, `MIN()/MAX()` को तेज़ करते हैं।
- कीमत: अतिरिक्त disk space और धीमे `INSERT`, `UPDATE`, `DELETE` (हर index को भी update करना पड़ता है)।

## B-Tree basics

MySQL का InnoDB engine indexes को **B+Tree** (आमतौर पर सिर्फ़ B-Tree कहते हैं) के रूप में store करता है। यह balanced tree है, इसलिए हर lookup में उतने ही कम steps लगते हैं।

```
                   [ 50000 | 70000 ]                 <- root
                  /        |        \
     [40000 | 45000]  [60000 | 65000]  [75000 | 90000]   <- leaf pages (sorted)
         <-> linked list between leaves <->
```

- Values **sorted** रहती हैं, इसलिए equality (`=`), ranges (`BETWEEN`, `>`), prefix `LIKE 'abc%'` और sorting सब तेज़ हैं।
- सिर्फ़ leaves में असली entries होती हैं; leaves आपस में जुड़ी हैं, जिससे range scan आसान होता है।
- लाखों rows के साथ भी tree सिर्फ़ 3 से 4 levels गहरा होता है, इसलिए lookup कुछ ही pages पढ़ता है।

## CREATE INDEX, SHOW INDEX, DROP INDEX

```sql
-- index बनाने के तीन तरीके
CREATE INDEX idx_name ON employees (name);
ALTER TABLE employees ADD INDEX idx_hire_date (hire_date);
CREATE TABLE students (
    student_id INT PRIMARY KEY,
    email      VARCHAR(100),
    city       VARCHAR(50),
    INDEX idx_city (city)
);

-- composite index (इसके बारे में नीचे और)
CREATE INDEX idx_dept_salary ON employees (dept_id, salary);

SHOW INDEX FROM employees;
```

| Table     | Non_unique | Key_name        | Seq_in_index | Column_name |
|-----------|------------|-----------------|--------------|-------------|
| employees | 0          | PRIMARY         | 1            | emp_id      |
| employees | 1          | idx_name        | 1            | name        |
| employees | 1          | idx_hire_date   | 1            | hire_date   |
| employees | 1          | idx_dept_salary | 1            | dept_id     |
| employees | 1          | idx_dept_salary | 2            | salary      |

(Output को सबसे उपयोगी columns तक छोटा किया गया है।)

```sql
DROP INDEX idx_hire_date ON employees;
-- या
ALTER TABLE employees DROP INDEX idx_hire_date;
```

> **Note:** MySQL हर `PRIMARY KEY`, `UNIQUE` constraint और `FOREIGN KEY` column के लिए अपने आप index बना देता है। देखें [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md)।

## Unique index

Unique index lookups तेज़ करता है **और** duplicate values रोकता है (NULL की अनुमति है, और कई NULLs की भी)।

```sql
CREATE UNIQUE INDEX uq_students_email ON students (email);

INSERT INTO students VALUES (1, 'a@x.com', 'Pune');
INSERT INTO students VALUES (2, 'a@x.com', 'Delhi');
```

```
ERROR 1062 (23000): Duplicate entry 'a@x.com' for key 'students.uq_students_email'
```

## Composite index और leftmost-prefix rule

Composite (multi-column) index पहले column से sorted होता है, फिर उसके अंदर दूसरे column से, जैसे टेलीफ़ोन डायरेक्टरी उपनाम से, फिर पहले नाम से sorted होती है।

`INDEX idx_dept_salary (dept_id, salary)` के लिए:

| Query condition | Index इस्तेमाल होगा? | क्यों |
|---|---|---|
| `WHERE dept_id = 2` | हाँ | leftmost column |
| `WHERE dept_id = 2 AND salary > 60000` | हाँ, दोनों columns | पूरा prefix |
| `WHERE salary > 60000 AND dept_id = 2` | हाँ | WHERE के अंदर क्रम से फर्क नहीं पड़ता |
| `WHERE dept_id = 2 ORDER BY salary` | हाँ, sorting भी बचती है | dept के अंदर data पहले से salary से ordered है |
| `WHERE salary > 60000` | आमतौर पर नहीं | leftmost column छूट गया |

> **Interview tip:** Leftmost-prefix rule: (A, B, C) पर index A, (A, B) और (A, B, C) को serve कर सकता है, लेकिन सामान्यतः सिर्फ़ B, C या (B, C) को नहीं। सबसे ज़्यादा filter होने वाला, equality वाला column पहले रखें। (MySQL 8.0.13+ में "skip scan" कभी-कभी मदद करता है, लेकिन उस पर भरोसा न करें।)

## Covering index

अगर index में query के **सभी ज़रूरी columns** हैं, तो MySQL सिर्फ़ index से जवाब दे देता है और table rows को छूता भी नहीं। `EXPLAIN` के Extra column में `Using index` दिखता है।

```sql
EXPLAIN SELECT dept_id, salary FROM employees WHERE dept_id = 2;
```

| type | key             | rows | Extra       |
|------|-----------------|------|-------------|
| ref  | idx_dept_salary | 2    | Using index |

`SELECT *` को दूसरे columns भी चाहिए, इसलिए MySQL हर row के लिए table पर वापस जाएगा। `SELECT *` से बचने की एक और वजह।

## Clustered vs non-clustered (secondary) index

**InnoDB** में table खुद primary key से ordered B+Tree के रूप में store होती है। यह **clustered index** है: इसके leaf pages में पूरी rows होती हैं।

- अगर primary key नहीं है, तो InnoDB पहला `UNIQUE NOT NULL` index इस्तेमाल करता है; वह भी नहीं तो एक छिपा हुआ 6-byte row id बनाता है।
- बाकी हर index **secondary (non-clustered) index** है। इसकी leaves में indexed value **और primary key** होती है, row नहीं।
- इसलिए secondary index से lookup दो steps में होता है: secondary index में PK खोजें, फिर clustered index में row।

```
Secondary index idx_name            Clustered index (PRIMARY)
name    -> emp_id                   emp_id -> full row
Arjun   -> 6                        1 -> Asha, dept 1, 90000, ...
Asha    -> 1                        2 -> Ravi, dept 1, 60000, ...
Karan   -> 4                        3 -> Neha, dept 2, 75000, ...
Neha    -> 3   ---- lookup ---->    ...
```

| बिंदु | Clustered index | Non-clustered (secondary) index |
|---|---|---|
| एक table में कितने | सिर्फ़ एक | कई |
| Leaf pages में | पूरी row | index key + primary key |
| Rows का भौतिक क्रम | index क्रम जैसा | अलग structure |
| InnoDB में | primary key | बाकी हर index |
| Lookup की लागत | एक tree search | दो tree searches (covering न हो तो) |
| किसके लिए बेहतर | PK lookups, PK पर range scans | दूसरे columns पर खोज |

> **Tip:** Primary key छोटी रखें (`INT`/`BIGINT` auto-increment)। हर secondary index उसकी copy store करता है, इसलिए लंबी PK (जैसे UUID string) सभी indexes को बड़ा कर देती है।

## DBMS theory: dense vs sparse, primary vs secondary indexing

University परीक्षाओं में ये पाठ्यपुस्तक वाले शब्द अक्सर पूछे जाते हैं।

| | Dense index | Sparse index |
|---|---|---|
| Entries | **हर** search-key value / record के लिए एक entry | सिर्फ़ **कुछ** records के लिए entries (जैसे हर block का पहला record) |
| Sorted data file चाहिए | नहीं | हाँ |
| आकार | बड़ा | छोटा |
| Lookup | सीधा | सबसे नज़दीकी entry खोजें, फिर block scan करें |

| Indexing प्रकार | किस पर बनता है | आमतौर पर |
|---|---|---|
| Primary index | ordering key field (file primary key पर sorted) | sparse, हर block की एक entry |
| Clustering index | ordering **non-key** field (file उस पर sorted, values दोहराती हैं) | हर distinct value की एक entry |
| Secondary index | non-ordering field (key या non-key) | dense |

जब index खुद बड़ा हो जाता है, तो index पर index बनता है (multi-level indexing); B+Tree इसी विचार का व्यावहारिक रूप है।

## Indexes कब नुकसान करते हैं

| स्थिति | क्यों |
|---|---|
| Write-heavy tables | हर INSERT/UPDATE/DELETE को हर index update करना पड़ता है |
| Low-cardinality columns (gender, status हाँ/ना) | index खोज को मुश्किल से छोटा करता है; scan सस्ता पड़ सकता है |
| बहुत छोटी tables | कुछ pages का scan पहले से तेज़ है |
| बहुत ज़्यादा या duplicate indexes | space की बर्बादी, धीमे writes, उलझा optimizer |
| Column पर function: `WHERE YEAR(hire_date) = 2021` | hire_date का index इस्तेमाल नहीं हो सकता |
| शुरुआत में wildcard: `LIKE '%sharma'` | sorted क्रम काम नहीं आता |
| Type mismatch: VARCHAR column पर `WHERE phone = 98765` | implicit conversion index छोड़ देता है |

Function वाले उदाहरण को range में लिखें ताकि index चले:

```sql
SELECT name FROM employees
WHERE hire_date >= '2021-01-01' AND hire_date < '2022-01-01';
```

| name  |
|-------|
| Karan |
| Priya |

## EXPLAIN से index का उपयोग जाँचना

Query से पहले `EXPLAIN` लगाएँ, बिना चलाए plan देखें। लगभग 100000 employees वाली table पर sample output:

```sql
EXPLAIN SELECT * FROM employees WHERE name = 'Neha';
```

`idx_name` के बिना:

| type | possible_keys | key  | rows   | Extra       |
|------|---------------|------|--------|-------------|
| ALL  | NULL          | NULL | 100000 | Using where |

`idx_name` के साथ:

| type | possible_keys | key      | rows | Extra |
|------|---------------|----------|------|-------|
| ref  | idx_name      | idx_name | 1    | NULL  |

| `type` value | मतलब (सबसे अच्छे से सबसे खराब) |
|---|---|
| `const` / `eq_ref` | PK या unique index से ज़्यादा से ज़्यादा एक row |
| `ref` | non-unique index lookup |
| `range` | index range scan (`BETWEEN`, `>`, `IN`) |
| `index` | पूरे index का scan |
| `ALL` | full table scan, अक्सर missing index का संकेत |

`EXPLAIN ANALYZE` (MySQL 8.0.18+) query सच में चलाता है और असली timings दिखाता है। और जानकारी [Query optimization](../11_Performance_and_Security/01-query-optimization.md) में।

## FULLTEXT index basics

`LIKE '%word%'` सामान्य index इस्तेमाल नहीं कर सकता। Text के अंदर शब्द खोजने के लिए (blogs, product descriptions) FULLTEXT index और `MATCH ... AGAINST` इस्तेमाल करें।

`articles`

| id | title                 | body                                  |
|----|-----------------------|---------------------------------------|
| 1  | MySQL index basics    | An index makes lookups fast           |
| 2  | Learning joins        | INNER and OUTER joins explained       |
| 3  | Covering index tricks | Avoid table lookups with a good index |

```sql
CREATE FULLTEXT INDEX ft_articles ON articles (title, body);

SELECT id, title
FROM articles
WHERE MATCH(title, body) AGAINST ('index' IN NATURAL LANGUAGE MODE)
ORDER BY id;
```

| id | title                 |
|----|-----------------------|
| 1  | MySQL index basics    |
| 3  | Covering index tricks |

- `IN BOOLEAN MODE` operators support करता है: `AGAINST('+index -joins' IN BOOLEAN MODE)`।
- InnoDB 3 अक्षरों से छोटे शब्द (`innodb_ft_min_token_size`) और आम stopwords को नज़रअंदाज़ करता है।

> **Tip:** MySQL 8 में descending indexes, invisible indexes (`ALTER TABLE t ALTER INDEX idx INVISIBLE;` से drop करना सुरक्षित रूप से जाँचें) और `INDEX ((YEAR(hire_date)))` जैसे functional indexes भी हैं।

## Common mistakes

- "पता नहीं कब काम आए" सोचकर हर column पर index लगाना, जिससे सभी writes धीमे हो जाते हैं।
- Queries A पर filter करती हैं और index (B, A) बनाना, leftmost-prefix rule टूटना।
- Indexed columns को functions में लपेटना या गलत data type से तुलना करना।
- अकेले low-cardinality columns पर index लगाना।
- InnoDB primary key के लिए लंबी random UUID string इस्तेमाल करना, जिससे हर secondary index फूल जाता है।
- कभी `EXPLAIN` न जाँचना और मान लेना कि index इस्तेमाल हो रहा है।

## Interview questions

**Q1. Index क्या है और performance कैसे सुधारता है?**
एक sorted structure (InnoDB में B+Tree) जो column values को rows से जोड़ता है, ताकि MySQL बिना full table scan के rows खोज सके।

**Q2. Clustered vs non-clustered index?**
Clustered index table rows को index क्रम में store करता है (InnoDB primary key, एक table में एक)। Non-clustered अलग होता है और key + PK pointer store करता है; table में कई हो सकते हैं।

**Q3. Leftmost-prefix rule समझाइए।**
(A, B, C) पर composite index A, A+B या A+B+C वाली शर्तों के लिए इस्तेमाल हो सकता है, लेकिन सामान्यतः सिर्फ़ B या C के लिए नहीं।

**Q4. Covering index क्या है?**
ऐसा index जिसमें query के सभी columns हों, ताकि query सिर्फ़ index से हल हो (`Using index`)।

**Q5. Dense vs sparse index?**
Dense में हर record की entry होती है; sparse में सिर्फ़ कुछ records (हर block) की entries होती हैं और sorted file चाहिए।

**Q6. Index कब नहीं बनाना चाहिए?**
छोटी tables, low-cardinality columns, write-heavy tables, या ऐसे columns पर जो WHERE/JOIN/ORDER BY में कम इस्तेमाल होते हैं।

## Quick recap

- Indexes किताब के index जैसे हैं: full scan की जगह तेज़ lookup।
- InnoDB B+Tree इस्तेमाल करता है; values sorted हैं, इसलिए equality, ranges और sorting तेज़।
- `CREATE INDEX`, `CREATE UNIQUE INDEX`, `SHOW INDEX`, `DROP INDEX`।
- Composite indexes leftmost-prefix rule मानते हैं; covering indexes table lookup बचाते हैं।
- InnoDB PK = clustered index; secondary indexes PK store करते हैं।
- Indexes space लेते हैं और writes धीमे करते हैं; low-cardinality या छोटी tables पर बचें।
- `EXPLAIN` से पुष्टि करें; text में शब्द खोज के लिए FULLTEXT इस्तेमाल करें।
