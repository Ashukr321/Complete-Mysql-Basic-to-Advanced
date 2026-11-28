# Outer Joins: LEFT, RIGHT और FULL

Outer joins unmatched rows को भी रखते हैं और ख़ाली तरफ़ को NULL से भर देते हैं। LEFT, RIGHT, emulated FULL JOIN, anti-join और ON बनाम WHERE trap सीखें।

## Outer join क्या है और इसकी ज़रूरत क्यों है?

कल्पना करें कि एक teacher attendance ले रही है। **Class list** में हर student है। **Submission tray** में केवल वह homework है जो जमा हुआ। अगर teacher को "हर student, उसके homework के साथ अगर है तो" चाहिए, तो वह उन students को हटा नहीं सकती जिन्होंने जमा नहीं किया। वह उनके आगे "not submitted" लिख देती है।

यही outer join है: **एक (या दोनों) table की हर row रखें, और जहाँ match नहीं है वहाँ NULL डाल दें**।

एक [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) उन students को चुपचाप छिपा देता। "जिन customers ने कभी order नहीं किया" या "जिन departments में कोई employee नहीं" जैसे सवालों का जवाब outer joins से ही मिलता है।

## Sample data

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

Neha का कोई department नहीं है। Marketing में कोई employee नहीं है। Outer joins इन्हीं दोनों को "बचाते" हैं।

## Types एक नज़र में

| Join | किस table की सारी rows रखता है | Unmatched तरफ़ क्या भरता है | MySQL support |
|---|---|---|---|
| `LEFT [OUTER] JOIN` | Left table | Right columns में NULL | हाँ |
| `RIGHT [OUTER] JOIN` | Right table | Left columns में NULL | हाँ |
| `FULL [OUTER] JOIN` | दोनों tables | जो तरफ़ ग़ायब हो उसमें NULL | नहीं, UNION से emulate करें |

`OUTER` शब्द वैकल्पिक है: `LEFT JOIN` = `LEFT OUTER JOIN`।

## LEFT JOIN

"मुझे **सारे employees** दें, और उनका department अगर है तो।"

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d
    ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

सभी 6 employees मौजूद हैं। Neha का match नहीं मिला, इसलिए `dept_name` NULL है। Marketing नहीं दिखा क्योंकि वह right side पर है और किसी ने उससे match नहीं किया।

> **Tip:** NULL की जगह पढ़ने लायक text दिखाने के लिए `COALESCE(d.dept_name, 'No department')` इस्तेमाल करें।

## RIGHT JOIN

"मुझे **सारे departments** दें, और उनके employees अगर हैं तो।"

```sql
SELECT d.dept_id, d.dept_name, e.name
FROM employees AS e
RIGHT JOIN departments AS d
    ON e.dept_id = d.dept_id
ORDER BY d.dept_id, e.emp_id;
```

| dept_id | dept_name | name |
|---|---|---|
| 10 | HR | Sneha |
| 20 | Engineering | Aarav |
| 20 | Engineering | Priya |
| 30 | Sales | Rohan |
| 30 | Sales | Vikram |
| 40 | Marketing | NULL |

हर department मौजूद है; Marketing के employee की जगह NULL है। Neha गायब है क्योंकि वह left side पर है और उसका कोई match नहीं।

> **Note:** `A RIGHT JOIN B` बिल्कुल `B LEFT JOIN A` जैसा है। ज़्यादातर teams केवल LEFT JOIN लिखती हैं और table का क्रम बदल देती हैं, क्योंकि "सब रखो" वाला table पहले हो तो query पढ़ना आसान होता है।

## FULL OUTER JOIN (MySQL में emulate करना)

MySQL में `FULL OUTER JOIN` नहीं है। लिखेंगे तो syntax error आएगा। इसे LEFT JOIN और RIGHT JOIN को जोड़कर emulate करें:

```sql
-- सारे employees और सारे departments, जहाँ संभव हो वहाँ matched
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
UNION
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.dept_id = d.dept_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |
| NULL | NULL | Marketing |

7 rows: 5 matched, साथ में Neha (department नहीं) और Marketing (employee नहीं)। `ORDER BY` के बिना row का क्रम guaranteed नहीं है।

`UNION` उन matched rows को हटा देता है जो दोनों हिस्से बनाते हैं। लेकिन वह असली duplicate rows भी हटा देता है। एक सुरक्षित और तेज़ version `UNION ALL` इस्तेमाल करता है और दूसरे हिस्से में केवल unmatched rows रखता है:

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
UNION ALL
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

वही 7 rows। विस्तार के लिए [UNION बनाम UNION ALL](../06_Joins_and_Set_Operations/05-union-intersect-except.md) देखें।

## Unmatched rows ढूँढना (anti-join)

**Anti-join** एक table की वे rows देता है जिनका दूसरे table में **कोई match नहीं**। Pattern: LEFT JOIN करें, फिर वे rows रखें जहाँ right side की key NULL है।

```sql
-- बिना department वाले employees
SELECT e.emp_id, e.name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;
```

| emp_id | name |
|---|---|
| 6 | Neha |

```sql
-- बिना employees वाले departments
SELECT d.dept_id, d.dept_name
FROM departments AS d
LEFT JOIN employees AS e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

> **Tip:** IS NULL check हमेशा right table की **primary key** (या NOT NULL column) पर करें। Nullable column पर check करने से ग़लत result आ सकता है।

यही anti-join `NOT EXISTS` से, जो उतना ही अच्छा है और अक्सर ज़्यादा साफ़ होता है:

```sql
SELECT d.dept_id, d.dept_name
FROM departments AS d
WHERE NOT EXISTS (
    SELECT 1 FROM employees AS e WHERE e.dept_id = d.dept_id
);
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

> **Interview tip:** यहाँ `NOT IN` से बचें। `WHERE d.dept_id NOT IN (SELECT dept_id FROM employees)` **कोई row नहीं** देता, क्योंकि Neha का NULL हर comparison को UNKNOWN बना देता है। LEFT JOIN ... IS NULL और NOT EXISTS में यह trap नहीं है।

## LEFT JOIN के साथ गिनती

"हर department में कितने employees हैं, ख़ाली departments को मिलाकर?"

```sql
SELECT d.dept_name,
       COUNT(e.emp_id) AS emp_count,
       COUNT(*)        AS wrong_count
FROM departments AS d
LEFT JOIN employees AS e ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name
ORDER BY d.dept_id;
```

| dept_name | emp_count | wrong_count |
|---|---|---|
| HR | 1 | 1 |
| Engineering | 2 | 2 |
| Sales | 2 | 2 |
| Marketing | 0 | 1 |

`COUNT(*)` NULL से भरी row को भी गिनता है, इसलिए Marketing 1 दिखाता है। `COUNT(e.emp_id)` NULLs को छोड़ देता है और सही 0 दिखाता है।

## ON बनाम WHERE gotcha

INNER JOIN में filter ON में हो या WHERE में, result एक जैसा आता है। Outer joins में **ऐसा नहीं** है।

**Filter ON में**: matching के समय लगता है। Unmatched left rows फिर भी रहती हैं।

```sql
-- सारे departments, केवल > 50000 कमाने वाले employees दिखाएँ
SELECT d.dept_name, e.name, e.salary
FROM departments AS d
LEFT JOIN employees AS e
    ON e.dept_id = d.dept_id
   AND e.salary > 50000
ORDER BY d.dept_id, e.emp_id;
```

| dept_name | name | salary |
|---|---|---|
| HR | NULL | NULL |
| Engineering | Aarav | 90000 |
| Engineering | Priya | 75000 |
| Sales | Vikram | 55000 |
| Marketing | NULL | NULL |

**Filter WHERE में**: join के बाद लगता है। NULL वाली rows `e.salary > 50000` में fail होती हैं और गायब हो जाती हैं।

```sql
SELECT d.dept_name, e.name, e.salary
FROM departments AS d
LEFT JOIN employees AS e
    ON e.dept_id = d.dept_id
WHERE e.salary > 50000
ORDER BY d.dept_id, e.emp_id;
```

| dept_name | name | salary |
|---|---|---|
| Engineering | Aarav | 90000 |
| Engineering | Priya | 75000 |
| Sales | Vikram | 55000 |

HR और Marketing गायब हो गए। Right table पर WHERE condition ने LEFT JOIN को INNER JOIN बना दिया।

| Filter कहाँ है | LEFT JOIN पर असर |
|---|---|
| `ON` (right-table condition) | कौन-सी right rows match हों यह सीमित करता है; सारी left rows रहती हैं |
| `WHERE` (right-table condition) | Join के बाद rows हटाता है; INNER JOIN जैसा व्यवहार करता है |
| `WHERE right.key IS NULL` | जानबूझकर: anti-join |
| `WHERE` (left-table condition) | Left rows की सामान्य filtering |

## Common mistakes

- **MySQL में `FULL OUTER JOIN` लिखना**: supported नहीं है, LEFT JOIN + UNION + RIGHT JOIN इस्तेमाल करें।
- **Right-table filter WHERE में** रखना, जो चुपचाप LEFT JOIN को INNER JOIN बना देता है।
- LEFT JOIN के बाद **`COUNT(*)` इस्तेमाल करना**, जो NULL row को 1 गिन लेता है।
- ऐसे subquery column के साथ **`NOT IN` इस्तेमाल करना** जिसमें NULL हो सकता है।
- एक ही query में **LEFT और RIGHT joins मिलाना**, जो पढ़ने में कठिन हो जाती है। LEFT JOIN पर ही टिके रहें।
- LEFT JOIN के बाद right table पर **INNER JOIN chain करना**, जो वही rows हटा देता है जिन्हें आप रखना चाहते थे।

## Interview questions

**Q1. INNER JOIN और LEFT JOIN में क्या अंतर है?**
INNER JOIN केवल matching rows रखता है। LEFT JOIN left table की सारी rows रखता है और जहाँ match नहीं वहाँ right columns में NULL डालता है।

**Q2. क्या MySQL FULL OUTER JOIN support करता है?**
नहीं। इसे `LEFT JOIN ... UNION ... RIGHT JOIN` से emulate करें (या `UNION ALL` के साथ दूसरे हिस्से में `WHERE left.key IS NULL`)।

**Q3. जिन customers ने कभी order नहीं किया उन्हें कैसे ढूँढेंगे?**
`customers LEFT JOIN orders ON ... WHERE orders.order_id IS NULL`, या `NOT EXISTS`।

**Q4. मेरा LEFT JOIN, INNER JOIN जैसी ही rows क्यों दे रहा है?**
शायद right table पर WHERE में कोई condition है। उसे ON clause में ले जाएँ।

**Q5. क्या RIGHT JOIN कभी ज़रूरी होता है?**
नहीं। कोई भी RIGHT JOIN tables की जगह बदलकर LEFT JOIN में लिखा जा सकता है।

**Q6. Anti-join के लिए NOT IN ख़तरनाक क्यों है?**
अगर subquery एक भी NULL लौटाए, तो `NOT IN` कोई row नहीं लौटाता।

## Quick recap

- Outer joins unmatched rows रखते हैं और दूसरी तरफ़ को NULL से भरते हैं।
- LEFT JOIN सारी left rows रखता है; RIGHT JOIN सारी right rows; `A RIGHT JOIN B` = `B LEFT JOIN A`।
- MySQL में FULL OUTER JOIN नहीं है: LEFT JOIN UNION RIGHT JOIN इस्तेमाल करें।
- Anti-join: LEFT JOIN ... WHERE right.pk IS NULL, या NOT EXISTS; NULLs के साथ NOT IN से बचें।
- ख़ाली groups के लिए 0 पाने के लिए `COUNT(*)` नहीं, `COUNT(right.col)` इस्तेमाल करें।
- Right-table filters ON में रखें ताकि सारी left rows रहें; WHERE में रखेंगे तो join INNER JOIN बन जाएगा।
