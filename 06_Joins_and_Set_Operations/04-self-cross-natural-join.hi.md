# SELF, CROSS और NATURAL JOIN समझें

SELF JOIN एक table को खुद से जोड़ता है, CROSS JOIN हर row को हर row से जोड़ता है, और NATURAL JOIN एक जैसे नाम वाले columns पर अपने आप join करता है।

## ये तीन joins खास क्यों हैं

ज़्यादातर joins दो अलग tables को एक key से जोड़ते हैं, जैसे [INNER JOIN](02-inner-join.md) और [outer joins](03-outer-joins.md)। ये तीन थोड़े अलग हैं:

| Join | असल ज़िंदगी का उदाहरण | क्या करता है |
|---|---|---|
| SELF JOIN | ऑफिस का register जिसमें "reports to" column उसी register के किसी दूसरे व्यक्ति की ओर इशारा करता है | एक ही table की rows को उसी table की दूसरी rows से compare करता है |
| CROSS JOIN | रेस्टोरेंट का मेन्यू: हर pizza size को हर crust के साथ मिलाओ | A की हर row, B की हर row के साथ (Cartesian product) |
| NATURAL JOIN | एक क्लर्क जो दो registers को "जिस column की heading एक जैसी है" उस पर मिलाता है | एक जैसे नाम वाले सभी columns पर अपने आप join |

## Sample data

हम [joins overview](01-joins-overview.md) वाला running example इस्तेमाल करेंगे।

**departments**

| dept_id | dept_name |
|---|---|
| 10 | HR |
| 20 | Engineering |
| 30 | Sales |
| 40 | Marketing |

**employees**

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

`manager_id` एक foreign key है जो उसी table के `employees.emp_id` की ओर इशारा करती है।

## SELF JOIN

`SELF JOIN` नाम का कोई keyword नहीं है। आप सामान्य join लिखते हैं और **एक ही table को दो बार, दो अलग aliases के साथ** इस्तेमाल करते हैं। ऐसे सोचिए कि register की फोटोकॉपी कर ली: एक copy "employee" है, दूसरी copy "manager"।

### Employee और manager का नाम

```sql
-- e = employee वाली copy, m = manager वाली copy
SELECT e.name AS employee, m.name AS manager
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;
```

| employee | manager |
|---|---|
| Priya | Aarav |
| Rohan | Aarav |
| Sneha | Aarav |
| Vikram | Rohan |
| Neha | Aarav |

Aarav गायब है क्योंकि उसका `manager_id` NULL है, इसलिए INNER JOIN को match नहीं मिला। Top boss को रखना हो तो LEFT JOIN इस्तेमाल करें।

```sql
-- जिन employees का कोई manager नहीं, उन्हें भी रखें
SELECT e.name AS employee, COALESCE(m.name, 'No manager') AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;
```

| employee | manager |
|---|---|
| Aarav | No manager |
| Priya | Aarav |
| Rohan | Aarav |
| Sneha | Aarav |
| Vikram | Rohan |
| Neha | Aarav |

### जो employees अपने manager से ज़्यादा कमाते हैं

यह एक classic interview question है।

```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary > m.salary;
```

| employee | salary | manager | manager_salary |
|---|---|---|---|
| Vikram | 55000 | Rohan | 50000 |

### हर manager को कितने लोग report करते हैं

```sql
SELECT m.name AS manager, COUNT(*) AS direct_reports
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
GROUP BY m.emp_id, m.name
ORDER BY direct_reports DESC;
```

| manager | direct_reports |
|---|---|
| Aarav | 4 |
| Rohan | 1 |

> **Tip:** Self join का इस्तेमाल एक ही table की rows compare करने के लिए भी होता है, जैसे "एक ही department के employees के जोड़े": `ON a.dept_id = b.dept_id AND a.emp_id < b.emp_id`। `<` लगाने से row खुद से नहीं जुड़ती और (A,B) व (B,A) जैसे duplicate जोड़े नहीं आते।

```sql
SELECT a.name AS emp1, b.name AS emp2, a.dept_id
FROM employees a
JOIN employees b ON a.dept_id = b.dept_id AND a.emp_id < b.emp_id;
```

| emp1 | emp2 | dept_id |
|---|---|---|
| Aarav | Priya | 20 |
| Rohan | Vikram | 30 |

> **Note:** गहरी hierarchy (manager का manager का manager...) के लिए self join हर join में सिर्फ एक level जाता है। उसके लिए recursive CTE इस्तेमाल करें, देखें [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md)।

## CROSS JOIN

CROSS JOIN **Cartesian product** लौटाता है: पहली table की हर row दूसरी table की हर row के साथ। अगर A में m rows और B में n rows हैं, तो result में m x n rows होंगी। इसमें कोई `ON` condition नहीं होती।

छोटा उदाहरण: एक T-shirt दुकान जिसमें sizes और colours हैं।

**sizes**: S, M, L  **colors**: Red, Blue

```sql
CREATE TABLE sizes  (size VARCHAR(5));
CREATE TABLE colors (color VARCHAR(10));
INSERT INTO sizes  VALUES ('S'), ('M'), ('L');
INSERT INTO colors VALUES ('Red'), ('Blue');

SELECT s.size, c.color
FROM sizes s
CROSS JOIN colors c
ORDER BY s.size, c.color;
```

| size | color |
|---|---|
| L | Blue |
| L | Red |
| M | Blue |
| M | Red |
| S | Blue |
| S | Red |

3 sizes x 2 colours = 6 product variants।

```sql
-- 6 employees x 4 departments
SELECT COUNT(*) AS total_rows
FROM employees CROSS JOIN departments;
```

| total_rows |
|---|
| 24 |

### MySQL में cross join लिखने के तरीके

| Syntax | Result |
|---|---|
| `FROM a CROSS JOIN b` | Cartesian product (सबसे साफ़) |
| `FROM a, b` (बिना WHERE) | Cartesian product (पुराना comma style) |
| `FROM a JOIN b` (बिना ON) | MySQL में बिना `ON` का `JOIN` CROSS JOIN जैसा व्यवहार करता है |

### असली use cases

- सभी combinations बनाना: sizes x colours, dates x stores, students x subjects।
- Calendar/report grid बनाना, फिर असली data को LEFT JOIN करना ताकि खाली दिन 0 दिखाएँ।
- जल्दी से test data बनाना।

> **Note:** दो बड़ी tables पर CROSS JOIN बहुत तेज़ी से फैलता है: 10,000 x 10,000 = 10 करोड़ rows। ज़्यादातर "गलती से" बने cross joins comma-style join में join condition भूलने से आते हैं।

## NATURAL JOIN

NATURAL JOIN दो tables को **उन सभी columns पर join करता है जिनका नाम दोनों में एक जैसा है**, बिना `ON` या `USING` लिखे। Common column output में सिर्फ एक बार आता है।

```sql
SELECT emp_id, name, dept_id, dept_name
FROM employees
NATURAL JOIN departments
ORDER BY emp_id;
```

| emp_id | name | dept_id | dept_name |
|---|---|---|---|
| 1 | Aarav | 20 | Engineering |
| 2 | Priya | 20 | Engineering |
| 3 | Rohan | 30 | Sales |
| 4 | Sneha | 10 | HR |
| 5 | Vikram | 30 | Sales |

यहाँ सिर्फ `dept_id` common column है, इसलिए यह `INNER JOIN departments USING (dept_id)` के बराबर है। Neha (कोई dept नहीं) और Marketing (कोई employee नहीं) हट गए, बिल्कुल inner join की तरह। MySQL `NATURAL LEFT JOIN` और `NATURAL RIGHT JOIN` भी support करता है।

### NATURAL JOIN जोखिम भरा क्यों है

Join condition column के नाम से तय होती है, आपसे नहीं। मान लीजिए किसी ने बाद में दोनों tables में audit column `created_at` जोड़ दिया, या `departments` में `name` column (department head का नाम) जोड़ दिया:

```sql
ALTER TABLE departments ADD COLUMN name VARCHAR(50);

-- अब चुपचाप ON dept_id AND name पर join होगा
SELECT * FROM employees NATURAL JOIN departments;
```

वही query अब `dept_id` **और** `name` दोनों पर match करेगी, तो 0 rows (या गलत rows) आएँगी और कोई error नहीं आएगा। जो code कल चल रहा था, आज टूट जाता है।

> **Interview tip:** कहें "मैं production में NATURAL JOIN से बचता हूँ क्योंकि join columns implicit होते हैं और schema बदलने पर बदल सकते हैं। मैं explicit `ON` या `USING` पसंद करता हूँ।"

## कब कौन सा इस्तेमाल करें

| स्थिति | इस्तेमाल |
|---|---|
| एक ही table के अंदर hierarchy (employee/manager, category/parent category) | SELF JOIN |
| एक ही table की rows compare करना (जोड़े, duplicates, पिछला record) | SELF JOIN |
| दो lists के सभी combinations चाहिए | CROSS JOIN |
| Reports में खाली जगह भरने के लिए grid बनाना | CROSS JOIN + LEFT JOIN |
| Quick ad-hoc query जहाँ key names मिलते हैं और दोनों schema पता हैं | NATURAL JOIN (कभी-कभार) |
| Production code | Explicit `INNER/LEFT JOIN ... ON` |

## आम गलतियाँ

- Self join में aliases भूल जाना: `FROM employees JOIN employees` से error 1066 "Not unique table/alias" आता है।
- Employee-manager query में INNER JOIN इस्तेमाल करके top boss (manager_id NULL) को खो देना।
- जोड़ों वाली queries में `<` की जगह `a.emp_id <> b.emp_id` लिखना, जिससे हर जोड़ा दो बार आता है।
- `FROM a, b` लिखकर WHERE condition भूल जाना, जिससे बहुत बड़ा accidental cross join बनता है।
- जब tables में `name`, `status`, `created_at` जैसे अतिरिक्त common columns हों, तब NATURAL JOIN पर भरोसा करना।

## Interview questions

**Q1. Self join क्या है? क्या SELF JOIN keyword होता है?**
एक table का खुद के साथ join, दो aliases इस्तेमाल करके। कोई keyword नहीं है; एक ही table को दो बार INNER या LEFT JOIN करते हैं।

**Q2. वे employees निकालें जो अपने manager से ज़्यादा कमाते हैं।**
`SELECT e.name FROM employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary;`

**Q3. Table A में 5 rows और B में 4 हैं, A CROSS JOIN B कितनी rows देगा?**
5 x 4 = 20 rows।

**Q4. CROSS JOIN और INNER JOIN में क्या अंतर है?**
CROSS JOIN में कोई condition नहीं होती और सभी combinations आते हैं। INNER JOIN सिर्फ वे combinations रखता है जो ON condition पूरी करते हैं (तार्किक रूप से cross join के बाद filter)।

**Q5. NATURAL JOIN क्या है और इससे क्यों बचते हैं?**
यह एक जैसे नाम वाले सभी columns पर अपने आप join करता है। इससे इसलिए बचते हैं क्योंकि बाद में उसी नाम का column जुड़ने पर join condition चुपचाप बदल जाती है।

## Quick recap

- SELF JOIN = एक ही table दो बार अलग aliases के साथ; employee-manager hierarchy के लिए एकदम सही।
- बिना parent वाली rows (top boss) रखने के लिए LEFT self join इस्तेमाल करें।
- CROSS JOIN = Cartesian product, m x n rows, कोई ON clause नहीं।
- CROSS JOIN combinations और report grids के लिए उपयोगी है, बड़ी tables पर खतरनाक।
- NATURAL JOIN एक जैसे नाम वाले सभी columns पर join करता है और common column एक ही बार दिखाता है।
- असली code में NATURAL JOIN की जगह explicit `ON`/`USING` पसंद करें।
