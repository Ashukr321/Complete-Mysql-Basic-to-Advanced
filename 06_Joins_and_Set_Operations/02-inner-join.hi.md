# INNER JOIN विस्तार से समझें

INNER JOIN केवल वही rows लौटाता है जिनकी matching value दोनों tables में हो। असली projects और interviews दोनों में यह सबसे ज़्यादा इस्तेमाल होने वाला join है।

## INNER JOIN क्या है और इसकी ज़रूरत क्यों है?

एक स्कूल की कल्पना करें। ऑफिस के पास एक **student register** है (roll number, name, class_id) और एक अलग **class register** है (class_id, class teacher)। "Student name + class teacher" छापने के लिए आप हर student का class_id class register में ढूँढते हैं। जिस student का class_id class register में नहीं मिला, वह printout में आता ही नहीं।

यही lookup INNER JOIN है: **केवल वे rows रखें जहाँ key दोनों तरफ़ match करे**।

दोहराव से बचने के लिए हम data को अलग-अलग tables में रखते हैं (normalised)। पढ़ते समय JOINs उसे फिर से जोड़ देते हैं। सभी join types के लिए [joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) देखें।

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

ध्यान दें: Neha का कोई department नहीं है, और Marketing में कोई employee नहीं है।

## Basic syntax

```sql
SELECT columns
FROM table_a AS a
INNER JOIN table_b AS b
    ON a.key = b.key;
```

- `INNER` वैकल्पिक है: MySQL में केवल `JOIN` लिखने का मतलब `INNER JOIN` है।
- `ON` में join condition होती है (आमतौर पर primary key = foreign key)।
- Table aliases (`e`, `d`) query को छोटा रखते हैं और ambiguity हटाते हैं।

## आपका पहला INNER JOIN

```sql
-- Employee का नाम और department का नाम
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
INNER JOIN departments AS d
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

केवल 5 rows आईं:

- **Neha** गायब है क्योंकि उसका `dept_id` NULL है। `NULL = कुछ भी` कभी true नहीं होता, इसलिए वह किसी से match नहीं करती।
- **Marketing** गायब है क्योंकि किसी employee का `dept_id = 40` नहीं है।

> **Note:** अगर unmatched rows भी चाहिए, तो LEFT/RIGHT join इस्तेमाल करें। [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) देखें।

## MySQL इसे कैसे सोचता है (step by step)

1. `employees` की हर row लें।
2. `departments` में वे rows ढूँढें जहाँ `e.dept_id = d.dept_id` हो।
3. हर match के लिए एक combined row output करें।
4. Match नहीं मिला तो उस row का कोई output नहीं।

तार्किक रूप से, INNER JOIN एक cartesian product है जिसे ON condition से filter किया गया है। व्यवहार में optimizer indexes का इस्तेमाल करता है, इसलिए वह सच में सारे combinations नहीं बनाता।

## ON बनाम USING

जब join column का **नाम दोनों tables में एक जैसा** हो, तब `USING` एक shortcut है।

```sql
-- ON वाले version जैसा ही result
SELECT emp_id, name, dept_id, dept_name
FROM employees
JOIN departments USING (dept_id)
ORDER BY emp_id;
```

| emp_id | name | dept_id | dept_name |
|---|---|---|---|
| 1 | Aarav | 20 | Engineering |
| 2 | Priya | 20 | Engineering |
| 3 | Rohan | 30 | Sales |
| 4 | Sneha | 10 | HR |
| 5 | Vikram | 30 | Sales |

| बिंदु | `ON` | `USING` |
|---|---|---|
| Column names | अलग हो सकते हैं (`e.dept = d.id`) | बिल्कुल एक जैसे होने चाहिए |
| अतिरिक्त conditions | हाँ (`ON a.x = b.x AND b.active = 1`) | नहीं, केवल listed columns पर equality |
| `SELECT *` में join column | दो बार आता है (`e.dept_id`, `d.dept_id`) | एक बार आता है, बिना prefix के |
| Readability | Explicit, हर जगह चलता है | छोटा और साफ़ |

> **Tip:** `USING` के साथ shared column को बिना table prefix के लिखें (`dept_id`)। ज़्यादातर teams फिर भी `ON` पसंद करती हैं क्योंकि वह explicit है।

## 3 या उससे ज़्यादा tables join करना

एक और table जोड़ते हैं: **projects** (हर department के projects होते हैं)।

| project_id | project_name | dept_id |
|---|---|---|
| 101 | Payroll System | 10 |
| 102 | Mobile App | 20 |
| 103 | Search Engine | 20 |
| 104 | CRM Rollout | 30 |

बस joins को chain कर दें। हर `JOIN ... ON` नए table को query में पहले से मौजूद किसी table से जोड़ता है।

```sql
-- कौन employee किस department में किस project पर काम करता है
SELECT e.name, d.dept_name, p.project_name
FROM employees AS e
JOIN departments AS d ON e.dept_id = d.dept_id
JOIN projects    AS p ON p.dept_id = d.dept_id
ORDER BY e.emp_id, p.project_id;
```

| name | dept_name | project_name |
|---|---|---|
| Aarav | Engineering | Mobile App |
| Aarav | Engineering | Search Engine |
| Priya | Engineering | Mobile App |
| Priya | Engineering | Search Engine |
| Rohan | Sales | CRM Rollout |
| Sneha | HR | Payroll System |
| Vikram | Sales | CRM Rollout |

> **Note:** N tables के लिए सामान्यतः N-1 join conditions चाहिए। एक भी छूटी तो उस table के लिए cartesian product बन जाता है।

## One-to-many joins से duplicates

ऊपर के result में Aarav **दो बार** आया क्योंकि Engineering के दो projects हैं। Join "one" side को "many" side की हर matching row के लिए दोहराता है। यह सही व्यवहार है, लेकिन इससे aggregates ग़लत हो जाते हैं।

```sql
-- WRONG: salary हर project के लिए एक बार गिनी जा रही है
SELECT d.dept_name, SUM(e.salary) AS total_salary
FROM departments AS d
JOIN employees AS e ON e.dept_id = d.dept_id
JOIN projects  AS p ON p.dept_id = d.dept_id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | total_salary |
|---|---|
| Engineering | 330000 |
| HR | 45000 |
| Sales | 105000 |

Engineering का असली salary total 90000 + 75000 = 165000 है, लेकिन 330000 दिख रहा है (2 projects की वजह से दोगुना)।

```sql
-- RIGHT: join से पहले aggregate करें, या अतिरिक्त table join ही न करें
SELECT d.dept_name, SUM(e.salary) AS total_salary
FROM departments AS d
JOIN employees AS e ON e.dept_id = d.dept_id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | total_salary |
|---|---|
| Engineering | 165000 |
| HR | 45000 |
| Sales | 105000 |

> **Interview tip:** "Join के बाद मेरे totals इतने बड़े क्यों आ रहे हैं?" जवाब लगभग हमेशा one-to-many fan-out होता है। हल: पहले subquery में aggregate करें, या गिनते समय `COUNT(DISTINCT ...)` इस्तेमाल करें।

## Explicit JOIN बनाम पुराना comma join

SQL-92 से पहले लोग joins को comma और WHERE clause से लिखते थे:

```sql
-- पुराना तरीका (implicit join)
SELECT e.name, d.dept_name
FROM employees e, departments d
WHERE e.dept_id = d.dept_id;
```

यह भी INNER JOIN वाली वही 5 rows देता है। लेकिन अगर WHERE भूल गए:

```sql
SELECT COUNT(*) AS row_count
FROM employees e, departments d;
```

| row_count |
|---|
| 24 |

6 employees x 4 departments = 24 rows, यानी cartesian product।

| बिंदु | `JOIN ... ON` | Comma + `WHERE` |
|---|---|---|
| Join logic बनाम filters | अलग-अलग (ON बनाम WHERE) | सब WHERE में मिला हुआ |
| Condition भूल जाना | तुरंत दिख जाता है | चुपचाप cartesian product |
| LEFT JOIN में बदलना | एक शब्द बदलें | पूरा दोबारा लिखना पड़ता है |
| Performance | MySQL में वही plan | MySQL में वही plan |

> **Note:** MySQL में `JOIN`, `INNER JOIN` और `CROSS JOIN` syntax के हिसाब से समान हैं। `ON` के साथ `CROSS JOIN` inner join की तरह व्यवहार करता है। वही नाम इस्तेमाल करें जो आपका इरादा दिखाए।

## INNER JOIN को filter करना

INNER JOIN में filter `ON` में रखें या `WHERE` में, result एक जैसा आता है:

```sql
SELECT e.name, d.dept_name, e.salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE e.salary > 50000
ORDER BY e.salary DESC;
```

| name | dept_name | salary |
|---|---|---|
| Aarav | Engineering | 90000 |
| Priya | Engineering | 75000 |
| Vikram | Sales | 55000 |

Outer joins के लिए यह सच **नहीं** है, जैसा [outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) में समझाया गया है। आदत बनाएँ: join conditions `ON` में और row filters `WHERE` में।

## Common mistakes

- **Ambiguous column**: दोनों tables में `dept_id` हो और आप `SELECT dept_id ...` लिखें तो `Error 1052: Column 'dept_id' in field list is ambiguous` आता है। Prefix लगाएँ: `e.dept_id`।
- Comma joins में **join condition भूल जाना**, जिससे cartesian product बनता है।
- **NULL keys के match होने की उम्मीद**: join column में NULL वाली rows INNER JOIN में कभी match नहीं होतीं।
- One-to-many table join करने के बाद **ग़लत totals** (fan-out duplicates)।
- जब **"सारी rows" चाहिए** (जैसे सारे departments, ख़ाली वाले भी) तब INNER JOIN इस्तेमाल करना। उसके लिए LEFT JOIN चाहिए।
- बड़े tables पर **non-indexed columns पर join**। Foreign key columns पर index बनाएँ।

## Interview questions

**Q1. INNER JOIN क्या लौटाता है?**
केवल वे rows जहाँ join condition दोनों tables में true हो। दोनों तरफ़ की unmatched rows हटा दी जाती हैं।

**Q2. क्या `JOIN` और `INNER JOIN` एक ही हैं?**
हाँ। MySQL में `JOIN` का default `INNER JOIN` है।

**Q3. ON और USING में क्या अंतर है?**
`ON` कोई भी condition ले सकता है और अलग column names की अनुमति देता है। `USING (col)` के लिए दोनों tables में एक जैसा column name चाहिए और वह column केवल एक बार दिखता है।

**Q4. क्या join column में NULL वाली row INNER JOIN में आएगी?**
नहीं। `NULL = NULL` true नहीं होता (UNKNOWN होता है), इसलिए row का कोई match नहीं मिलता।

**Q5. Join के बाद अपेक्षा से ज़्यादा rows क्यों आती हैं?**
One-to-many relationship में "one" side हर match के लिए दोहराई जाती है, या छूटी हुई join condition cartesian product बना देती है।

**Q6. क्या comma join, explicit JOIN से धीमा है?**
नहीं, MySQL वही plan बनाता है। Readability और safety के लिए explicit JOIN बेहतर है।

## Quick recap

- INNER JOIN दोनों tables की केवल matching rows रखता है; `JOIN` = `INNER JOIN`।
- NULL keys कभी match नहीं करतीं, इसलिए ऐसी rows गायब हो जाती हैं।
- जब column name दोनों tables में एक जैसा हो, तब `USING (col)` shortcut है।
- 3+ tables के लिए joins chain करें: N tables को N-1 join conditions चाहिए।
- One-to-many joins rows दोहराते हैं; बढ़े हुए totals से बचने के लिए सावधानी से aggregate करें।
- गलती से cartesian product से बचने के लिए comma joins की जगह explicit `JOIN ... ON` इस्तेमाल करें।
- Column names को हमेशा table aliases के साथ qualify करें।
