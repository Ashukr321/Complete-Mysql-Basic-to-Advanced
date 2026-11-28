# UNION, INTERSECT और EXCEPT समझें

Set operations दो SELECT queries के results को ऊपर-नीचे जोड़ते हैं: UNION दोनों मिलाता है, INTERSECT साझा rows रखता है और EXCEPT सिर्फ पहले वाली rows।

## Set operations क्या होते हैं

Joins tables को **अगल-बगल** रखते हैं (ज़्यादा columns)। Set operations query results को **एक के नीचे एक** रखते हैं (ज़्यादा rows)।

उदाहरण: एक college के पास students की list है और employees की list है। Principal पूछते हैं:

| सवाल | Operation |
|---|---|
| "दोनों में से किसी भी list में जो है, सब दो" | UNION |
| "कौन दोनों lists में है?" (student जो यहाँ काम भी करता है) | INTERSECT |
| "कौन student है पर employee नहीं?" | EXCEPT |

```
   student        emp
  +-------+    +-------+
  | 1  2 [| 3 4 |] 5  6 |
  +-------+    +-------+
UNION     = 1 2 3 4 5 6
INTERSECT = 3 4
student EXCEPT emp = 1 2
```

## Owner का flow diagram

![Union and intersect notes](../union%20and%20intersect%20.png)

Diagram पूरा practice flow दिखाता है:

1. **create database** और **use database**।
2. वहाँ से दो branches: **create student table** और **create emp table**।
3. हर table से एक ही आकार का data select करें: `student id, name` और `emp id, name`।
4. दोनों results **union** (या **intersect**) में जाते हैं।
5. Output एक **नई result table** होती है।

बाईं ओर के notes नियम बताते हैं: columns की गिनती बराबर होनी चाहिए, data types मेल खाने चाहिए, column order एक जैसा होना चाहिए, column names पहले SELECT से आते हैं, UNION duplicates हटा देता है, और result का order guaranteed नहीं है।

> **Note:** Diagram में लिखा है कि intersect वे rows देता है जो "table में मौजूद नहीं हैं"। असल में यह **EXCEPT** की परिभाषा है। **INTERSECT** सिर्फ वे rows देता है जो **दोनों** results में मौजूद हैं।

## Practice setup

```sql
CREATE DATABASE college;
USE college;

CREATE TABLE student (id INT, name VARCHAR(50));
CREATE TABLE emp     (id INT, name VARCHAR(50));

INSERT INTO student VALUES (1,'Aman'), (2,'Riya'), (3,'Karan'), (4,'Pooja');
INSERT INTO emp     VALUES (3,'Karan'), (4,'Pooja'), (5,'Suresh'), (6,'Meena');
```

Karan और Pooja दोनों tables में हैं (पढ़ते भी हैं और part-time काम भी करते हैं)।

## UNION

UNION दोनों results को मिलाता है और **duplicate rows हटा देता है** (`UNION` = `UNION DISTINCT`)।

```sql
SELECT id, name FROM student
UNION
SELECT id, name FROM emp
ORDER BY id;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Karan |
| 4 | Pooja |
| 5 | Suresh |
| 6 | Meena |

## UNION ALL

UNION ALL **हर row रखता है, duplicates के साथ**। यह तेज़ है क्योंकि MySQL को duplicates हटाने नहीं पड़ते।

```sql
SELECT id, name FROM student
UNION ALL
SELECT id, name FROM emp
ORDER BY id;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Karan |
| 3 | Karan |
| 4 | Pooja |
| 4 | Pooja |
| 5 | Suresh |
| 6 | Meena |

| | UNION | UNION ALL |
|---|---|---|
| Duplicates | हट जाते हैं | रहते हैं |
| Speed | धीमा (अतिरिक्त dedup step) | तेज़ |
| यहाँ row count | 6 | 8 |
| कब इस्तेमाल करें | जब unique rows चाहिए | जब data overlap नहीं कर सकता, या सभी rows चाहिए (जैसे totals) |

> **Tip:** हर row कहाँ से आई, यह जानने के लिए एक label column जोड़ें:

```sql
SELECT id, name, 'student' AS source FROM student
UNION ALL
SELECT id, name, 'emp' FROM emp
ORDER BY id, source;
```

| id | name | source |
|---|---|---|
| 1 | Aman | student |
| 2 | Riya | student |
| 3 | Karan | emp |
| 3 | Karan | student |
| 4 | Pooja | emp |
| 4 | Pooja | student |
| 5 | Suresh | emp |
| 6 | Meena | emp |

## UNION के नियम (और सभी set operations के)

1. हर SELECT में **columns की गिनती बराबर**। वरना: `ERROR 1222: The used SELECT statements have a different number of columns`।
2. मिलती हुई positions पर **compatible data types**। MySQL नरम है और convert कर देता है (जैसे INT + VARCHAR = VARCHAR), इसलिए mismatch पर error न आए पर data अजीब आ सकता है।
3. **एक जैसा column order**। Columns position से मिलाए जाते हैं, नाम से नहीं।
4. **Column names पहले SELECT से आते हैं**।
5. **Order guaranteed नहीं है** जब तक सबसे अंत में एक `ORDER BY` न लगाएँ।

```sql
-- नियम 4: result column का नाम student_id होगा
SELECT id AS student_id, name FROM student
UNION
SELECT id, name FROM emp
ORDER BY student_id
LIMIT 2;
```

| student_id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

```sql
-- नियम 3 तोड़ा: error नहीं, पर data गड़बड़ हो गया
SELECT id, name FROM student WHERE id = 1
UNION
SELECT name, id FROM emp WHERE id = 5;
```

| id | name |
|---|---|
| 1 | Aman |
| Suresh | 5 |

> **Note:** किसी एक SELECT को अलग से sort या limit करना हो तो उसे कोष्ठक में रखें: `(SELECT ... ORDER BY id LIMIT 2) UNION (SELECT ...)`। आखिरी `ORDER BY` पूरे combined result पर लगता है।

## INTERSECT (MySQL 8.0.31+)

INTERSECT वे rows देता है जो **दोनों** results में हैं (duplicates हटाकर)।

```sql
SELECT id, name FROM student
INTERSECT
SELECT id, name FROM emp;
```

| id | name |
|---|---|
| 3 | Karan |
| 4 | Pooja |

## EXCEPT (MySQL 8.0.31+)

EXCEPT पहले result की वे rows देता है जो दूसरे में **नहीं** हैं। Queries का क्रम मायने रखता है।

```sql
SELECT id, name FROM student
EXCEPT
SELECT id, name FROM emp;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

```sql
SELECT id, name FROM emp
EXCEPT
SELECT id, name FROM student;
```

| id | name |
|---|---|
| 5 | Suresh |
| 6 | Meena |

> **Note:** Oracle में EXCEPT को `MINUS` कहते हैं। MySQL `MINUS` support नहीं करता। MySQL 8.0.31+ में `INTERSECT` की precedence `UNION` और `EXCEPT` से ज़्यादा है; इन्हें मिलाते समय कोष्ठक इस्तेमाल करें। `INTERSECT ALL` और `EXCEPT ALL` duplicates रखते हैं।

## पुराने MySQL पर INTERSECT और EXCEPT emulate करना

8.0.31 से पहले (और बहुत से interviews में) इन्हें IN, EXISTS या JOIN से लिखना पड़ता है।

### INTERSECT emulation

```sql
-- 1) row constructor के साथ IN
SELECT DISTINCT id, name FROM student
WHERE (id, name) IN (SELECT id, name FROM emp);

-- 2) EXISTS
SELECT DISTINCT s.id, s.name FROM student s
WHERE EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id AND e.name = s.name);

-- 3) सभी columns पर INNER JOIN
SELECT DISTINCT s.id, s.name
FROM student s
JOIN emp e ON e.id = s.id AND e.name = s.name;
```

तीनों का result:

| id | name |
|---|---|
| 3 | Karan |
| 4 | Pooja |

### EXCEPT emulation

```sql
-- 1) NOT EXISTS (सबसे सुरक्षित)
SELECT DISTINCT s.id, s.name FROM student s
WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id AND e.name = s.name);

-- 2) LEFT JOIN ... IS NULL (anti-join)
SELECT DISTINCT s.id, s.name
FROM student s
LEFT JOIN emp e ON e.id = s.id AND e.name = s.name
WHERE e.id IS NULL;

-- 3) NOT IN
SELECT DISTINCT id, name FROM student
WHERE (id, name) NOT IN (SELECT id, name FROM emp);
```

तीनों का result:

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

> **Interview tip:** अगर subquery में एक भी NULL हो तो `NOT IN` **एक भी row नहीं** देता, क्योंकि `x NOT IN (..., NULL)` कभी TRUE नहीं होता। `NOT EXISTS` पसंद करें। Anti-join pattern के लिए [outer joins](03-outer-joins.md) देखें।

> **Note:** Set operations दो NULLs को बराबर (duplicate) मानते हैं, पर JOIN या EXISTS में `=` ऐसा नहीं मानता। अगर columns NULL हो सकते हैं तो emulation में null-safe operator `<=>` इस्तेमाल करें।

## Set operations बनाम joins

| | JOIN | UNION / INTERSECT / EXCEPT |
|---|---|---|
| दिशा | Horizontal (columns बढ़ते हैं) | Vertical (rows बढ़ती/filter होती हैं) |
| ज़रूरत | Join condition | बराबर column count और compatible types |
| आम इस्तेमाल | Related tables जोड़ना | अलग tables से मिलते-जुलते results जोड़ना |

## आम गलतियाँ

- SELECTs में columns की गिनती अलग होना (error 1222)।
- Column order बदल देना, जिससे data चुपचाप गड़बड़ हो जाता है।
- जब UNION ALL काफ़ी हो तब भी UNION इस्तेमाल करना, और बेकार dedup की कीमत चुकाना।
- पहले SELECT में बिना कोष्ठक के `ORDER BY` लगाना और सोचना कि सिर्फ वही हिस्सा sort होगा।
- `MINUS` इस्तेमाल करना, या 8.0.31 से पुराने MySQL पर INTERSECT/EXCEPT चलाना।
- ऐसी subquery के साथ `NOT IN` इस्तेमाल करना जो NULL लौटा सकती है।

## Interview questions

**Q1. UNION और UNION ALL में क्या अंतर है?**
UNION duplicates हटा देता है; UNION ALL उन्हें रखता है और तेज़ है।

**Q2. UNION के नियम क्या हैं?**
Columns की गिनती बराबर, compatible data types, एक जैसा column order। Column names पहले SELECT से आते हैं, और सिर्फ आखिरी ORDER BY order की guarantee देता है।

**Q3. क्या MySQL INTERSECT और EXCEPT support करता है?**
हाँ, MySQL 8.0.31 से। पुराने versions में IN/EXISTS/JOIN से emulate करना पड़ता है।

**Q4. बिना EXCEPT के वे students कैसे निकालेंगे जो employees नहीं हैं?**
`SELECT s.* FROM student s WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id);` या LEFT JOIN के साथ `WHERE e.id IS NULL`।

**Q5. JOIN और UNION में क्या अंतर है?**
JOIN related tables के columns को अगल-बगल जोड़ता है; UNION मिलती-जुलती queries की rows को एक के नीचे एक रखता है।

## Quick recap

- UNION = दोनों की सभी rows, duplicates हटाकर; UNION ALL duplicates रखता है और तेज़ है।
- INTERSECT = दोनों में मौजूद rows; EXCEPT = पहले में हैं पर दूसरे में नहीं।
- नियम: बराबर column count, compatible types, एक जैसा order; names पहले SELECT से।
- आखिरी ORDER BY लगाएँ; वरना result का order guaranteed नहीं है।
- INTERSECT/EXCEPT MySQL 8.0.31 से native हैं; MySQL में MINUS नहीं है।
- पुराने versions पर IN/EXISTS/JOIN से emulate करें; NOT IN की जगह NOT EXISTS पसंद करें।
