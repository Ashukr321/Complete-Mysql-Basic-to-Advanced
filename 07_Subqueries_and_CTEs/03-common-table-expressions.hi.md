# Common Table Expressions (CTE) समझें

CTE एक नाम वाला अस्थायी result set है जो WITH से बनता है और सिर्फ़ एक query तक रहता है। MySQL 8 में simple, multiple और recursive CTE सीखें।

## CTE क्या है और क्यों इस्तेमाल करें?

जब आप गणित का लंबा सवाल हल करते हैं, तो रफ़ कागज़ पर बीच के उत्तर लिखते हैं और उन्हें नाम देते हैं: "Step A = कुल अंक, Step B = औसत"। CTE SQL का वही रफ़ कागज़ है। आप एक step की गणना करते हैं, **उसे नाम देते हैं**, और main query में उस नाम को table की तरह इस्तेमाल करते हैं।

```
WITH step_name AS (
    SELECT ...          -- कोई भी query
)
SELECT ... FROM step_name;
```

Developers को CTE क्यों पसंद है:

- **पढ़ने में आसान**: लंबी nested query ऊपर से नीचे steps बन जाती है।
- **दोबारा इस्तेमाल**: एक ही CTE को query में एक से ज़्यादा बार इस्तेमाल कर सकते हैं।
- **Recursion**: सिर्फ़ CTE ही खुद को call कर सकती है (hierarchies, series)।

CTEs **MySQL 8.0** में आए। MySQL 5.7 में ये नहीं हैं।

### Sample data

`employees`

| emp_id | name  | dept_id | salary | manager_id |
|--------|-------|---------|--------|------------|
| 1      | Asha  | 1       | 90000  | NULL       |
| 2      | Ravi  | 1       | 60000  | 1          |
| 3      | Neha  | 2       | 75000  | 1          |
| 4      | Karan | 2       | 50000  | 3          |
| 5      | Priya | 3       | 65000  | 1          |
| 6      | Arjun | 3       | 65000  | 5          |

`departments`: 1 Engineering, 2 Sales, 3 HR, 4 Marketing।

## एक simple CTE

अपने department औसत से ज़्यादा कमाने वाले employees ([correlated subquery](02-correlated-subqueries.md) वाले तरीके से तुलना करें):

```sql
WITH dept_avg AS (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
)
SELECT e.name, e.salary, d.avg_sal
FROM employees e
JOIN dept_avg d ON d.dept_id = e.dept_id
WHERE e.salary > d.avg_sal;
```

| name | salary | avg_sal    |
|------|--------|------------|
| Asha | 90000  | 75000.0000 |
| Neha | 75000  | 62500.0000 |

## Multiple CTEs

CTEs को comma से अलग करें और `WITH` सिर्फ़ एक बार लिखें। बाद वाली CTE पहले वाली को इस्तेमाल कर सकती है।

```sql
WITH dept_avg AS (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
),
company AS (
    SELECT AVG(salary) AS c_avg FROM employees
),
rich_depts AS (
    SELECT d.dept_id, d.avg_sal
    FROM dept_avg d CROSS JOIN company c
    WHERE d.avg_sal > c.c_avg
)
SELECT dp.dept_name, r.avg_sal
FROM rich_depts r
JOIN departments dp ON dp.dept_id = r.dept_id;
```

| dept_name   | avg_sal    |
|-------------|------------|
| Engineering | 75000.0000 |

> **Tip:** CTEs के नाम रेसिपी के steps जैसे रखें (`dept_avg`, `rich_depts`)। पढ़ने वाला बिना comments के logic समझ जाएगा।

## CTE vs subquery vs view vs temporary table

| विशेषता | CTE | Derived table (subquery) | View | Temporary table |
|---|---|---|---|---|
| जीवनकाल | एक statement | एक statement | स्थायी (drop होने तक) | मौजूदा session |
| नाम है | हाँ | सिर्फ़ alias | हाँ | हाँ |
| उसी query में दोबारा उपयोग | हाँ, कई बार | नहीं, दोहराना पड़ता है | हाँ | हाँ |
| अलग queries में उपयोग | नहीं | नहीं | हाँ | हाँ, उसी session में |
| Recursion | हाँ (`WITH RECURSIVE`) | नहीं | नहीं | नहीं |
| Disk पर store | नहीं | नहीं | सिर्फ़ definition | हाँ (data, अस्थायी रूप से) |
| Index लग सकता है | नहीं | नहीं | नहीं | हाँ |
| किसके लिए बेहतर | पढ़ने योग्य multi-step logic | जल्दी का one-off filter | reusable logic, security | बड़े intermediate results जो कई बार इस्तेमाल हों |

Views के बारे में और जानकारी [Views](../08_Database_Objects/01-views.md) में देखें।

## Recursive CTEs

Recursive CTE खुद को refer करती है। इसमें हमेशा दो हिस्से होते हैं जो `UNION ALL` से जुड़े होते हैं:

1. **Anchor member**: शुरुआती rows (एक बार चलता है)।
2. **Recursive member**: CTE की पिछली rows से नई rows बनाता है। यह तब तक दोहराया जाता है जब तक नई rows आना बंद न हो।

```
WITH RECURSIVE cte AS (
    anchor query              -- शुरुआत
    UNION ALL
    recursive query FROM cte  -- अगला step, रुकने की शर्त चाहिए
)
SELECT * FROM cte;
```

### उदाहरण 1: number series

```sql
WITH RECURSIVE nums AS (
    SELECT 1 AS n                         -- anchor
    UNION ALL
    SELECT n + 1 FROM nums WHERE n < 5    -- recursive, 5 पर रुकेगा
)
SELECT n FROM nums;
```

| n |
|---|
| 1 |
| 2 |
| 3 |
| 4 |
| 5 |

कैसे चलता है: anchor 1 देता है; फिर 1 से 2; 2 से 3; ...; जब n = 5 होता है तो `n < 5` false हो जाता है, नई row नहीं आती, recursion रुक जाता है।

### उदाहरण 2: employee hierarchy (org chart)

`manager_id` किसी दूसरे employee की ओर इशारा करता है। Boss (manager_id IS NULL) से शुरू करें और नीचे जाएँ।

```sql
WITH RECURSIVE org AS (
    SELECT emp_id, name, manager_id, 1 AS level,
           CAST(name AS CHAR(200)) AS path
    FROM employees
    WHERE manager_id IS NULL
    UNION ALL
    SELECT e.emp_id, e.name, e.manager_id, o.level + 1,
           CONCAT(o.path, ' > ', e.name)
    FROM employees e
    JOIN org o ON e.manager_id = o.emp_id
)
SELECT emp_id, name, level, path
FROM org
ORDER BY path;
```

| emp_id | name  | level | path                 |
|--------|-------|-------|----------------------|
| 1      | Asha  | 1     | Asha                 |
| 3      | Neha  | 2     | Asha > Neha          |
| 4      | Karan | 3     | Asha > Neha > Karan  |
| 5      | Priya | 2     | Asha > Priya         |
| 6      | Arjun | 3     | Asha > Priya > Arjun |
| 2      | Ravi  | 2     | Asha > Ravi          |

> **Note:** Recursive CTE के column types **anchor** हिस्सा तय करता है। `CAST(name AS CHAR(200))` के बिना `path` column सिर्फ़ सबसे लंबे नाम जितना चौड़ा होता, और लंबे paths strict mode में "Data too long" से fail हो जाते।

### उदाहरण 3: date series (छूटे दिन भरना)

`daily_sales`

| sale_date  | amount |
|------------|--------|
| 2024-01-01 | 500    |
| 2024-01-03 | 700    |
| 2024-01-04 | 200    |

Report में हर दिन दिखना चाहिए, भले उस दिन बिक्री न हुई हो:

```sql
WITH RECURSIVE dates AS (
    SELECT DATE('2024-01-01') AS d
    UNION ALL
    SELECT d + INTERVAL 1 DAY FROM dates WHERE d < '2024-01-05'
)
SELECT dates.d AS sale_date, COALESCE(s.amount, 0) AS amount
FROM dates
LEFT JOIN daily_sales s ON s.sale_date = dates.d
ORDER BY dates.d;
```

| sale_date  | amount |
|------------|--------|
| 2024-01-01 | 500    |
| 2024-01-02 | 0      |
| 2024-01-03 | 700    |
| 2024-01-04 | 200    |
| 2024-01-05 | 0      |

### Recursive member के नियम

- यह CTE को ठीक एक बार refer करे, अपने `FROM` clause में (subquery के अंदर नहीं)।
- इसमें aggregate functions, window functions, `GROUP BY`, `ORDER BY` या `DISTINCT` नहीं चल सकते।
- रुकने की शर्त होनी चाहिए, वरना recursion limit तक loop चलेगा।

## Recursion limit: cte_max_recursion_depth

Server को अनंत loops से बचाने के लिए MySQL default रूप से **1000** iterations के बाद recursive CTE रोक देता है।

```sql
WITH RECURSIVE nums AS (
    SELECT 1 AS n
    UNION ALL
    SELECT n + 1 FROM nums WHERE n < 5000
)
SELECT COUNT(*) FROM nums;
```

```
ERROR 3636 (HY000): Recursive query aborted after 1001 iterations.
Try increasing @@cte_max_recursion_depth to a larger value.
```

सच में ज़्यादा चाहिए तो session के लिए बढ़ा दें:

```sql
SET SESSION cte_max_recursion_depth = 10000;
```

इसके बाद वही query यह लौटाती है:

| COUNT(*) |
|----------|
| 5000     |

> **Tip:** `max_execution_time` (milliseconds में) एक और सुरक्षा उपाय है जो सीमित करता है कि SELECT कितनी देर चल सकता है।

## Common mistakes

- MySQL 5.7 पर CTE इस्तेमाल करना (syntax error); इन्हें MySQL 8.0+ चाहिए।
- हर CTE से पहले `WITH` लिखना, comma से अलग करने की बजाय।
- खुद को refer करने वाली CTE में `RECURSIVE` keyword भूल जाना।
- रुकने की शर्त न देना, जिससे error 3636 आता है।
- Anchor में string columns को cast न करना, जिससे recursive values कट जाती हैं या fail होती हैं।
- सोचना कि CTE अगली query के लिए भी रहेगी; statement खत्म होते ही वह गायब।

## Interview questions

**Q1. CTE क्या है?**
`WITH` से बना नाम वाला अस्थायी result set जो सिर्फ़ एक statement तक मौजूद रहता है।

**Q2. CTE vs derived table?**
दोनों अस्थायी हैं, लेकिन CTE का नाम होता है, उसी query में कई बार refer हो सकती है, दूसरी CTEs पर बन सकती है, और recursive हो सकती है।

**Q3. CTE vs view?**
View एक stored object है जिसे कोई भी query दोबारा इस्तेमाल कर सकती है; CTE सिर्फ़ एक statement के अंदर रहती है।

**Q4. Recursive CTE के हिस्से समझाइए।**
Anchor member जो शुरुआती rows देता है, और `UNION ALL` से जुड़ा recursive member जो CTE को refer करता है और तब तक दोहराता है जब तक नई rows न आएँ।

**Q5. बिना table के 1 से 10 कैसे print करेंगे?**
`WITH RECURSIVE n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT x FROM n;`

**Q6. cte_max_recursion_depth क्या है?**
एक system variable (default 1000) जो recursion iterations सीमित करता है; इससे ज़्यादा होने पर error 3636 आता है।

## Quick recap

- `WITH name AS (query)` एक statement के लिए अस्थायी नाम वाला result बनाता है।
- Multiple CTEs: एक `WITH`, comma से अलग; बाद वाली पहले वाली को इस्तेमाल कर सकती हैं।
- CTEs पढ़ने में आसानी बढ़ाती हैं और एक से ज़्यादा बार refer हो सकती हैं।
- `WITH RECURSIVE` = anchor + `UNION ALL` + रुकने की शर्त वाला recursive member।
- आम recursive उपयोग: number series, org chart, date series।
- Default recursion limit 1000 है (`cte_max_recursion_depth`)।
