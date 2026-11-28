# Subqueries समझें

Subquery एक query है जो दूसरी query के अंदर लिखी जाती है। जानिए subquery कहाँ आ सकती है, उसके प्रकार, EXISTS, और कब JOIN बेहतर है।

## Subquery क्या है और क्यों इस्तेमाल करें?

मान लीजिए आप स्कूल के क्लर्क से कहते हैं: "मुझे उन छात्रों के नाम दो जिनके अंक कक्षा के औसत से ज़्यादा हैं।" क्लर्क पहले औसत निकालेगा, फिर उस संख्या से रजिस्टर को filter करेगा। यही subquery है: एक **inner query** जिसका जवाब **outer query** इस्तेमाल करती है।

```
SELECT ...            <- outer (main) query
FROM ...
WHERE col > ( SELECT AVG(col) FROM ... )   <- inner query (subquery)
```

- Subquery हमेशा parentheses `( )` के अंदर लिखी जाती है।
- सामान्य (non-correlated) subquery में inner query पहले चलती है, फिर outer query उसका result इस्तेमाल करती है।
- Subqueries को **inner queries** या **nested queries** भी कहते हैं।

### इस नोट का sample data

`employees`

| emp_id | name  | dept_id | salary | manager_id | hire_date  |
|--------|-------|---------|--------|------------|------------|
| 1      | Asha  | 1       | 90000  | NULL       | 2018-01-10 |
| 2      | Ravi  | 1       | 60000  | 1          | 2019-03-15 |
| 3      | Neha  | 2       | 75000  | 1          | 2020-07-01 |
| 4      | Karan | 2       | 50000  | 3          | 2021-02-20 |
| 5      | Priya | 3       | 65000  | 1          | 2021-06-11 |
| 6      | Arjun | 3       | 65000  | 5          | 2022-09-05 |

`departments`

| dept_id | dept_name   |
|---------|-------------|
| 1       | Engineering |
| 2       | Sales       |
| 3       | HR          |
| 4       | Marketing   |

पूरी कंपनी की औसत salary 405000 / 6 = 67500 है।

## Subquery कहाँ-कहाँ आ सकती है?

| जगह | क्या return करती है | उदाहरण |
|---|---|---|
| `WHERE` | एक value या list | गणना की गई value से rows filter करना |
| `SELECT` list | ठीक एक value (scalar) | गणना वाला column दिखाना |
| `FROM` (derived table) | पूरी table | पहले aggregate, फिर filter/join |
| `HAVING` | एक value | गणना की गई value से groups filter करना |

### 1. WHERE में subquery

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

| name | salary |
|------|--------|
| Asha | 90000  |
| Neha | 75000  |

### 2. SELECT में subquery (scalar subquery)

```sql
SELECT name,
       salary,
       (SELECT AVG(salary) FROM employees) AS company_avg
FROM employees
WHERE dept_id = 1;
```

| name | salary | company_avg |
|------|--------|-------------|
| Asha | 90000  | 67500.0000  |
| Ravi | 60000  | 67500.0000  |

### 3. FROM में subquery (derived table)

`FROM` वाली subquery एक अस्थायी result set बनाती है जिसे **derived table** कहते हैं। MySQL में इसका **alias देना ज़रूरी** है।

```sql
SELECT d.dept_id, d.avg_sal
FROM (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
) AS d
WHERE d.avg_sal > 63000;
```

| dept_id | avg_sal    |
|---------|------------|
| 1       | 75000.0000 |
| 3       | 65000.0000 |

### 4. HAVING में subquery

```sql
SELECT dept_id, AVG(salary) AS avg_sal
FROM employees
GROUP BY dept_id
HAVING AVG(salary) > (SELECT AVG(salary) FROM employees);
```

| dept_id | avg_sal    |
|---------|------------|
| 1       | 75000.0000 |

> **Note:** `WHERE` में aggregate सीधे इस्तेमाल नहीं कर सकते (`WHERE salary > AVG(salary)` error देगा)। Aggregate को subquery में लपेट दीजिए, समस्या हल। देखें [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md)।

## Subqueries के प्रकार

| प्रकार | Return करती है | Operators |
|---|---|---|
| Scalar / single-row | 1 row, 1 column | `=`, `>`, `<`, `>=`, `<=`, `<>` |
| Multi-row | कई rows, 1 column | `IN`, `NOT IN`, `ANY`, `SOME`, `ALL` |
| Multi-column (row) | 1+ rows, कई columns | `(a, b) = (...)`, `(a, b) IN (...)` |
| Table subquery | पूरी table | `FROM` में derived table की तरह |
| Correlated | outer row पर निर्भर | देखें [Correlated subqueries](02-correlated-subqueries.md) |

### Scalar (single-row) subquery

इसे ठीक एक value return करनी चाहिए। एक से ज़्यादा row आई तो `ERROR 1242 (21000): Subquery returns more than 1 row` मिलेगा।

```sql
SELECT name FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);
```

| name |
|------|
| Asha |

### IN के साथ multi-row subquery

```sql
SELECT name
FROM employees
WHERE dept_id IN (SELECT dept_id FROM departments
                  WHERE dept_name IN ('Engineering', 'HR'));
```

| name  |
|-------|
| Asha  |
| Ravi  |
| Priya |
| Arjun |

### ANY और ALL

- `> ANY (list)` का मतलब list की **कम से कम एक** value से बड़ा, यानी minimum से बड़ा।
- `> ALL (list)` का मतलब list की **हर** value से बड़ा, यानी maximum से बड़ा।
- `= ANY` और `IN` एक जैसे हैं; `<> ALL` और `NOT IN` एक जैसे हैं।

Sales (dept 2) की salaries 75000 और 50000 हैं।

```sql
SELECT name, salary FROM employees
WHERE dept_id <> 2
  AND salary > ANY (SELECT salary FROM employees WHERE dept_id = 2);
```

| name  | salary |
|-------|--------|
| Asha  | 90000  |
| Ravi  | 60000  |
| Priya | 65000  |
| Arjun | 65000  |

```sql
SELECT name, salary FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 2);
```

| name | salary |
|------|--------|
| Asha | 90000  |

### Multi-column (row) subquery

एक साथ दो columns की तुलना करें। हर department का सबसे ज़्यादा salary पाने वाला employee:

```sql
SELECT name, dept_id, salary
FROM employees
WHERE (dept_id, salary) IN (SELECT dept_id, MAX(salary)
                            FROM employees
                            GROUP BY dept_id);
```

| name  | dept_id | salary |
|-------|---------|--------|
| Asha  | 1       | 90000  |
| Neha  | 2       | 75000  |
| Priya | 3       | 65000  |
| Arjun | 3       | 65000  |

### Nested subqueries

Subquery के अंदर भी subquery हो सकती है। दूसरी सबसे ऊँची salary कौन पाता है?

```sql
SELECT name, salary
FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees
                WHERE salary < (SELECT MAX(salary) FROM employees));
```

| name | salary |
|------|--------|
| Neha | 75000  |

Nested query को अंदर से बाहर की ओर पढ़ें: max = 90000, फिर 90000 से नीचे का max = 75000, फिर 75000 कौन पाता है।

## EXISTS और NOT EXISTS

`EXISTS` TRUE लौटाता है जैसे ही subquery को **कम से कम एक row** मिल जाए। कौन से columns चुने गए इससे फर्क नहीं पड़ता, इसलिए `SELECT 1` आम है।

वे departments जिनमें कम से कम एक employee है:

```sql
SELECT dept_name
FROM departments d
WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
```

| dept_name   |
|-------------|
| Engineering |
| Sales       |
| HR          |

वे departments जिनमें कोई employee नहीं:

```sql
SELECT dept_name
FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
```

| dept_name |
|-----------|
| Marketing |

> **Tip:** जब subquery के column में NULL आ सकता हो, तो `NOT IN` की जगह `NOT EXISTS` इस्तेमाल करें। List में एक भी NULL हुआ तो `x NOT IN (...)` कभी TRUE नहीं होता और शून्य rows आती हैं।

| | IN | EXISTS |
|---|---|---|
| जाँचता है | value list में है या नहीं | कम से कम एक row है या नहीं |
| Subquery में NULL | `NOT IN` गड़बड़ा जाता है | `NOT EXISTS` सुरक्षित है |
| जल्दी रुकता है | पूरी list बनाता है | पहले match पर रुक जाता है |
| आम रूप | non-correlated | correlated |

## Subquery vs JOIN

कई subqueries को [JOIN](../06_Joins_and_Set_Operations/01-joins-overview.md) में बदला जा सकता है। वही "Engineering या HR के employees" join से:

```sql
SELECT e.name
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
WHERE d.dept_name IN ('Engineering', 'HR');
```

| name  |
|-------|
| Asha  |
| Ravi  |
| Priya |
| Arjun |

| बिंदु | Subquery | JOIN |
|---|---|---|
| पढ़ने में आसानी | सवाल की तरह, कदम-दर-कदम | tables जोड़ने के लिए छोटा और साफ़ |
| दोनों tables के columns | नहीं (सिर्फ़ outer table के) | हाँ |
| Performance | MySQL 8 अक्सर `IN`/`EXISTS` को semi-join बना देता है; correlated धीमी हो सकती है | indexes के साथ आमतौर पर अच्छी तरह optimised |
| किसके लिए बेहतर | aggregate तुलना, existence check, "not in" | कई tables का data दिखाना |

**कब क्या इस्तेमाल करें**

- Output में दोनों tables के columns चाहिए? JOIN इस्तेमाल करें।
- Aggregate (average, max) से तुलना करनी है? Subquery इस्तेमाल करें।
- "है / नहीं है" रिश्ता जाँचना है? `EXISTS` / `NOT EXISTS` (या LEFT JOIN ... IS NULL)।
- Speed पर संदेह है? दोनों लिखें और `EXPLAIN` से तुलना करें (देखें [Indexes](../08_Database_Objects/02-indexes.md))।

## Common mistakes

- कई rows लौटाने वाली subquery के साथ `=` इस्तेमाल करना (error 1242)। `IN` लगाएँ या एक row लौटवाएँ।
- Derived table का alias भूल जाना: `ERROR 1248: Every derived table must have its own alias`।
- जब subquery NULL लौटा सकती हो तब `NOT IN` इस्तेमाल करना, जो चुपचाप शून्य rows देता है।
- Subquery के अंदर `ORDER BY` लगाकर सोचना कि outer result sorted आएगा। Sorting outer query में करें।
- जहाँ साधारण JOIN ज़्यादा साफ़ और तेज़ हो वहाँ subquery लिखना।

## Interview questions

**Q1. Subquery क्या है?**
एक query जो दूसरी query के अंदर (SELECT, FROM, WHERE या HAVING में) nested होती है। उसका result outer query इस्तेमाल करती है।

**Q2. Scalar और multi-row subquery में क्या अंतर है?**
Scalar subquery एक value लौटाती है और `=`, `>` जैसे operators के साथ चलती है। Multi-row subquery list लौटाती है और उसे `IN`, `ANY` या `ALL` चाहिए।

**Q3. `> ANY` और `> ALL` में क्या अंतर है?**
`> ANY` का मतलब list की सबसे छोटी value से बड़ा; `> ALL` का मतलब सबसे बड़ी value से बड़ा।

**Q4. IN vs EXISTS?**
`IN` value की list से तुलना करता है; `EXISTS` सिर्फ़ देखता है कि कोई row आई या नहीं और पहले match पर रुक जाता है। `NOT EXISTS` NULL-safe है, `NOT IN` नहीं।

**Q5. Derived table क्या है?**
`FROM` clause में लिखी subquery जो अस्थायी table की तरह काम करती है। MySQL में इसका alias ज़रूरी है।

## Quick recap

- Subquery parentheses में लिखी वह query है जो दूसरी query के अंदर होती है।
- यह `SELECT`, `FROM` (derived table), `WHERE` और `HAVING` में आ सकती है।
- Scalar subquery एक value देती है; multi-row के लिए `IN`, `ANY`, `ALL` चाहिए।
- Row subquery एक साथ कई columns की तुलना करती है: `(a, b) IN (...)`।
- `EXISTS` कम से कम एक row जाँचता है; NULL संभव हो तो `NOT IN` की जगह `NOT EXISTS` लें।
- कई tables के columns दिखाने हों तो JOIN, aggregate तुलना और existence check के लिए subquery।
