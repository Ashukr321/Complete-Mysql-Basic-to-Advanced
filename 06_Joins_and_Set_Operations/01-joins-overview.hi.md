# SQL Joins का Overview

JOIN दो या ज़्यादा tables की rows को एक related column के ज़रिए जोड़ता है। इस page पर हर join type एक नज़र में, और सभी 7 Venn diagrams की MySQL queries हैं।

![SQL joins cheat sheet](../sql%20join.jpg)

## Joins क्यों चाहिए

एक school की कल्पना करें। Class register में students के साथ class code लिखा है, और अलग notice board पर लिखा है कि कौन-सा teacher कौन-सा class code संभालता है। "Rohan का class teacher कौन है?" जानने के लिए आप दोनों देखते हैं और class code मिलाते हैं। यही मिलान JOIN है।

Databases भी ऐसे ही काम करते हैं क्योंकि data **normalised** होता है: हर employee row में "Engineering" दोहराने के बजाय departments एक बार store करते हैं और `employees` में सिर्फ़ `dept_id` रखते हैं। इससे जगह बचती है और update anomalies नहीं होतीं (देखें [Normal forms](../09_Normalization/02-normal-forms.md))। क़ीमत यह है: employee के साथ department का नाम देखने के लिए [foreign key](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) से tables को फिर से जोड़ना पड़ता है।

## Sample tables

```sql
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50)
);

CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

INSERT INTO departments VALUES
(10,'HR'),(20,'Engineering'),(30,'Sales'),(40,'Marketing');

INSERT INTO employees VALUES
(1,'Aarav',20,90000,NULL,'2019-04-10'),
(2,'Priya',20,75000,1,'2020-06-15'),
(3,'Rohan',30,50000,1,'2021-01-20'),
(4,'Sneha',10,45000,1,'2022-03-01'),
(5,'Vikram',30,55000,3,'2021-08-11'),
(6,'Neha',NULL,40000,1,'2023-02-14');
```

**employees** (table A, left table)

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

**departments** (table B, right table)

| dept_id | dept_name |
|---|---|
| 10 | HR |
| 20 | Engineering |
| 30 | Sales |
| 40 | Marketing |

दो "edge" rows joins को दिलचस्प बनाती हैं:

- **Neha** का कोई department नहीं है (`dept_id` NULL है) — वह सिर्फ़ A में है।
- **Marketing** में कोई employee नहीं है — वह सिर्फ़ B में है।

## Join की बनावट

```sql
SELECT e.name, d.dept_name
FROM employees AS e
INNER JOIN departments AS d
  ON e.dept_id = d.dept_id;
```

- `FROM employees` **left** table (A) है, `JOIN departments` **right** table (B) है।
- `e` और `d` table aliases हैं, ताकि `employees.name` की जगह `e.name` लिख सकें।
- `ON` में match condition होती है। Cheat sheet में यह `A.KEY = B.KEY` लिखा है; यहाँ KEY `dept_id` है।

## 7 Venn diagrams, एक-एक करके

हर picture में गुलाबी हिस्सा वह है जो query लौटाती है।

### 1. Inner join (सिर्फ़ overlap)

वे rows जिनका match **दोनों** tables में है।

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |

Neha (dept नहीं) और Marketing (employees नहीं) दोनों हट गए। विस्तार [INNER JOIN](02-inner-join.md) में।

### 2. Left inclusive (पूरा A)

A की हर row, साथ में matching B data। जहाँ B में match नहीं, वहाँ B के columns NULL।

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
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

### 3. Right inclusive (पूरा B)

B की हर row, साथ में matching A data।

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY d.dept_id, e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 4 | Sneha | HR |
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 5 | Vikram | Sales |
| NULL | NULL | Marketing |

> **Tip:** `A RIGHT JOIN B` वही rows देता है जो `B LEFT JOIN A`। ज़्यादातर teams पढ़ने में आसानी के लिए सिर्फ़ LEFT JOIN लिखती हैं।

### 4. Left exclusive (सिर्फ़ A, B में match नहीं)

LEFT JOIN करें, फिर सिर्फ़ वे rows रखें जहाँ B की तरफ़ NULL आया। इसे **anti-join** कहते हैं।

```sql
SELECT e.emp_id, e.name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;
```

| emp_id | name |
|---|---|
| 6 | Neha |

असली इस्तेमाल: "जो employees किसी department में नहीं हैं", "जिन customers ने कभी order नहीं किया"।

### 5. Right exclusive (सिर्फ़ B, A में match नहीं)

```sql
SELECT d.dept_id, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL;
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

असली इस्तेमाल: "जिन departments में कोई employee नहीं", "जो products कभी नहीं बिके"।

> **Tip:** `IS NULL` check में *दूसरी* table का ऐसा column जाँचें जो असली match में कभी NULL न हो: उसकी primary key या join column। `salary` जैसे nullable column को जाँचेंगे तो ग़लत जवाब मिलेगा।

### 6. Full outer inclusive (A और B दोनों का सब कुछ)

Cheat sheet में `A FULL OUTER JOIN B` लिखा है। **MySQL `FULL OUTER JOIN` support नहीं करता** (syntax error आता है)। इसे LEFT JOIN और RIGHT JOIN को `UNION` से जोड़कर emulate करें:

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| NULL | NULL | Marketing |
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

`UNION` उन 5 matched rows को हटा देता है जो दोनों हिस्से दो बार लाते हैं। MySQL में ascending order में NULL पहले आता है, इसलिए Marketing सबसे ऊपर है।

> **Note:** `UNION` आपके data की सचमुच एक जैसी rows भी हटा देता है। अगर यह मायने रखता है, तो `LEFT JOIN ... UNION ALL` + right-exclusive query (step 5) इस्तेमाल करें। और जानकारी [UNION, INTERSECT, EXCEPT](05-union-intersect-except.md) में।

### 7. Full outer exclusive (सिर्फ़ A + सिर्फ़ B, overlap नहीं)

जो कुछ match **नहीं** हुआ: दोनों anti-joins एक के ऊपर एक। क्योंकि दोनों हिस्से overlap नहीं कर सकते, `UNION ALL` सुरक्षित है और तेज़ भी।

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL
UNION ALL
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL;
```

| emp_id | name | dept_name |
|---|---|---|
| 6 | Neha | NULL |
| NULL | NULL | Marketing |

असली इस्तेमाल: data reconciliation, जैसे "कौन-से records दो systems में से सिर्फ़ एक में हैं?"

### Cheat sheet का सारांश

| Diagram | MySQL query | यहाँ rows |
|---|---|---|
| Inner join | `A INNER JOIN B ON ...` | 5 |
| Left inclusive | `A LEFT JOIN B ON ...` | 6 |
| Right inclusive | `A RIGHT JOIN B ON ...` | 6 |
| Left exclusive | `A LEFT JOIN B ON ... WHERE B.key IS NULL` | 1 |
| Right exclusive | `A RIGHT JOIN B ON ... WHERE A.key IS NULL` | 1 |
| Full outer inclusive | `LEFT JOIN ... UNION ... RIGHT JOIN` | 7 |
| Full outer exclusive | left exclusive `UNION ALL` right exclusive | 2 |

## सभी join types एक नज़र में

| Join | क्या लौटाता है | MySQL support | Notes |
|---|---|---|---|
| `INNER JOIN` (या `JOIN`) | सिर्फ़ matching rows | हाँ | default join, देखें [INNER JOIN](02-inner-join.md) |
| `LEFT [OUTER] JOIN` | पूरा left + matching right | हाँ | देखें [Outer joins](03-outer-joins.md) |
| `RIGHT [OUTER] JOIN` | पूरा right + matching left | हाँ | स्पष्टता के लिए LEFT JOIN में लिखें |
| `FULL OUTER JOIN` | दोनों की सभी rows | **नहीं** | `UNION` से emulate करें |
| `CROSS JOIN` | हर row × हर row | हाँ | यहाँ 6 × 4 = 24 rows |
| Self join | table ख़ुद से join | हाँ | employee → manager |
| `NATURAL JOIN` | एक जैसे नाम वाले columns पर अपने-आप join | हाँ | जोखिम भरा, न इस्तेमाल करें |

Self, cross और natural joins [Self, cross और natural join](04-self-cross-natural-join.md) में हैं।

> **Interview tip:** MySQL में `JOIN`, `INNER JOIN` और `CROSS JOIN` syntax के हिसाब से बराबर हैं; `ON` clause के साथ `CROSS JOIN` inner join जैसा व्यवहार करता है। Standard SQL में ये अलग हैं, इसलिए हमेशा वही लिखें जो मतलब है।

## Common mistakes

- MySQL में `FULL OUTER JOIN` लिखना और error 1064 पाना। `UNION` वाला emulation इस्तेमाल करें।
- `ON` condition भूल जाना, जिससे चुपचाप cartesian product बन जाता है (5 की जगह 24 rows)।
- LEFT JOIN के बाद right table का filter `WHERE` में डालना, जो उसे फिर से inner join बना देता है। देखें [Outer joins](03-outer-joins.md)।
- Full outer inclusive emulation में `UNION ALL` इस्तेमाल करना और matched rows दो बार पाना।
- Anti-join में nullable non-key column पर `IS NULL` check करना।
- Joined tables से `*` select करना और दो `dept_id` columns पाना; जो columns चाहिए वही लिखें।

## Interview questions

**Q1. Joins की ज़रूरत क्यों है?**
Normalised databases redundancy से बचने के लिए data को अलग tables में बाँटते हैं। Joins query के समय keys की मदद से उन्हें फिर से जोड़ते हैं।

**Q2. INNER JOIN और LEFT JOIN में अंतर?**
INNER सिर्फ़ वे rows देता है जो दोनों tables में match हों। LEFT, left table की सभी rows देता है, और जहाँ right table में match नहीं वहाँ NULLs।

**Q3. क्या MySQL FULL OUTER JOIN support करता है? कैसे बनाएँगे?**
नहीं। `LEFT JOIN` और `RIGHT JOIN` को `UNION` से जोड़ें (या `LEFT JOIN UNION ALL` right-exclusive rows)।

**Q4. A की वे rows कैसे खोजेंगे जिनका B में match नहीं?**
`A LEFT JOIN B ON ... WHERE B.key IS NULL` (anti-join)। `NOT EXISTS` भी चलता है।

**Q5. A में 6 rows और B में 4। CROSS JOIN कितनी rows देगा?**
6 × 4 = 24।

**Q6. क्या RIGHT JOIN और LEFT JOIN एक-दूसरे की जगह इस्तेमाल हो सकते हैं?**
हाँ, `A RIGHT JOIN B` = `B LEFT JOIN A`; सिर्फ़ `SELECT *` में column order अलग होता है।

## Quick recap

- Joins key column मिलाकर normalised data को फिर से जोड़ते हैं, आमतौर पर PK = FK।
- INNER = overlap; LEFT/RIGHT = एक तरफ़ पूरी plus matches; ख़ाली जगह में NULLs।
- Exclusive variants = outer join + `WHERE other_side.key IS NULL` (anti-join)।
- MySQL में `FULL OUTER JOIN` नहीं है: `LEFT JOIN UNION RIGHT JOIN` इस्तेमाल करें।
- Full outer exclusive = left anti-join `UNION ALL` right anti-join।
- `ON` न हो = cartesian product; हमेशा row counts जाँचें।
