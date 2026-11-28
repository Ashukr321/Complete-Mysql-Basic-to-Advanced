# MySQL में GROUP BY और HAVING

GROUP BY rows को groups में बाँटता है ताकि aggregates हर group पर चलें, और HAVING उन groups को filter करता है। ONLY_FULL_GROUP_BY और WITH ROLLUP भी।

## GROUP BY क्या है और क्यों इस्तेमाल करते हैं?

Flipkart की sales team के बारे में सोचिए। Manager को एक grand total नहीं चाहिए; उन्हें **हर city की कुल sales** चाहिए। आप सारी order slips लेते हैं, city के हिसाब से ढेर बनाते हैं, फिर हर ढेर को जोड़ते हैं। ढेर बनाना `GROUP BY` है; हर ढेर को जोड़ना [aggregate function](01-aggregate-functions.md) है।

- `GROUP BY col` एक जैसी `col` value वाली सारी rows को एक group में रख देता है।
- फिर `SELECT` का हर aggregate **हर group के लिए एक बार** calculate होता है।
- Result में **हर group की एक row** आती है।

## Sample data

इन notes में वही tables:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

`departments`: (10, HR), (20, Engineering), (30, Sales), (40, Marketing)।

## एक column पर GROUP BY

```sql
SELECT dept_id,
       COUNT(*)    AS headcount,
       SUM(salary) AS total_salary,
       AVG(salary) AS avg_salary
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | headcount | total_salary | avg_salary |
|---|---|---|---|
| NULL | 1 | 40000 | 40000.0000 |
| 10 | 1 | 45000 | 45000.0000 |
| 20 | 2 | 165000 | 82500.0000 |
| 30 | 2 | 105000 | 52500.0000 |

ध्यान देने वाली बातें:

- सारी NULL values मिलकर **अपना एक अलग group** बनाती हैं (Neha)।
- Marketing (40) नहीं दिखता — `employees` में उसकी कोई row ही नहीं है। शून्य employees वाले departments दिखाने के लिए [LEFT JOIN](../06_Joins_and_Set_Operations/03-outer-joins.md) चाहिए।
- MySQL 8 `GROUP BY` output को अपने-आप sort **नहीं** करता। क्रम ज़रूरी हो तो हमेशा `ORDER BY` लगाएँ।

[INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) से department के नाम दिखाना:

```sql
SELECT d.dept_name, COUNT(*) AS headcount, SUM(e.salary) AS total_salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name
ORDER BY total_salary DESC;
```

| dept_name | headcount | total_salary |
|---|---|---|
| Engineering | 2 | 165000 |
| Sales | 2 | 105000 |
| HR | 1 | 45000 |

## कई columns पर GROUP BY

दो columns होने पर हर **unique combination** एक group होता है।

```sql
SELECT dept_id, YEAR(hire_date) AS join_year, COUNT(*) AS hires
FROM employees
GROUP BY dept_id, YEAR(hire_date)
ORDER BY dept_id, join_year;
```

| dept_id | join_year | hires |
|---|---|---|
| NULL | 2023 | 1 |
| 10 | 2022 | 1 |
| 20 | 2019 | 1 |
| 20 | 2020 | 1 |
| 30 | 2021 | 2 |

Rohan और Vikram दोनों (30, 2021) हैं, इसलिए एक ही group में आए। `YEAR(hire_date)` जैसे expressions पर भी group कर सकते हैं।

## HAVING: groups को filter करें

`WHERE` rows filter करता है। `HAVING` **groups** filter करता है, aggregation के बाद, इसलिए वह aggregates इस्तेमाल कर सकता है।

```sql
-- कम से कम 2 employees वाले departments
SELECT dept_id, COUNT(*) AS headcount
FROM employees
GROUP BY dept_id
HAVING COUNT(*) >= 2
ORDER BY dept_id;
```

| dept_id | headcount |
|---|---|
| 20 | 2 |
| 30 | 2 |

### WHERE और HAVING एक साथ

```sql
-- 2020 के बाद hire हुए लोगों में से, किस department में 2+ हैं?
SELECT dept_id, COUNT(*) AS recent_hires
FROM employees
WHERE hire_date >= '2020-01-01'   -- row filter: Aarav हट गया
GROUP BY dept_id
HAVING COUNT(*) >= 2               -- group filter
ORDER BY dept_id;
```

| dept_id | recent_hires |
|---|---|
| 30 | 2 |

Engineering बाहर हो गया: `WHERE` ने Aarav को हटाया, तो वहाँ सिर्फ़ Priya बची।

> **Tip:** MySQL HAVING में SELECT alias इस्तेमाल करने देता है, जैसे `HAVING headcount >= 2`। यह MySQL का extension है; standard SQL पूरा expression माँगता है।

## WHERE vs HAVING

| बिंदु | WHERE | HAVING |
|---|---|---|
| किसे filter करता है | individual rows | groups |
| कब चलता है | GROUP BY से पहले | GROUP BY के बाद |
| Aggregates allowed? | नहीं (error 1111) | हाँ |
| GROUP BY के बिना चलेगा? | हाँ | हाँ (पूरी table एक group), पर कम ही |
| Performance | indexes इस्तेमाल कर सकता है, काम जल्दी घटाता है | पहले से grouped data पर चलता है |
| उदाहरण | `WHERE salary > 50000` | `HAVING AVG(salary) > 50000` |

> **Interview tip:** अगर condition को aggregate की ज़रूरत नहीं है, तो उसे `WHERE` में रखें, `HAVING` में नहीं। जल्दी filter करने से group करने के लिए कम rows बचती हैं।

## Logical execution order

Query आप एक क्रम में लिखते हैं, लेकिन MySQL तार्किक रूप से उसे दूसरे क्रम में process करता है:

| Step | Clause | क्या होता है |
|---|---|---|
| 1 | `FROM` / `JOIN ... ON` | rows का working set बनता है |
| 2 | `WHERE` | rows हटती हैं |
| 3 | `GROUP BY` | groups बनते हैं |
| 4 | `HAVING` | groups हटते हैं |
| 5 | `SELECT` | columns और aliases compute होते हैं |
| 6 | `DISTINCT` | duplicate result rows हटती हैं |
| 7 | `ORDER BY` | sort |
| 8 | `LIMIT` / `OFFSET` | result काटा जाता है |

यह क्रम ज़्यादातर errors समझा देता है: `WHERE` में aggregate नहीं चल सकता (groups अभी बने ही नहीं), लेकिन `ORDER BY` में SELECT alias चल सकता है (SELECT पहले ही चल चुका)।

## ONLY_FULL_GROUP_BY और error 1055

MySQL 8 में `ONLY_FULL_GROUP_BY` default रूप से ON होता है। नियम: `SELECT`, `HAVING` या `ORDER BY` का हर column या तो

1. `GROUP BY` में हो, या
2. किसी aggregate के अंदर हो, या
3. GROUP BY columns पर functionally dependent हो (जैसे आपने primary key पर group किया)।

"हर department का top earner" निकालने की एक classic गलत कोशिश:

```sql
SELECT dept_id, name, MAX(salary)
FROM employees
GROUP BY dept_id;
-- ERROR 1055 (42000): Expression #2 of SELECT list is not in GROUP BY clause
-- and contains nonaggregated column 'company.employees.name' which is not
-- functionally dependent on columns in GROUP BY clause; this is incompatible
-- with sql_mode=only_full_group_by
```

क्यों? एक department में दो नाम हैं; MySQL को नहीं पता आपको कौन-सा चाहिए। पुराने MySQL (5.6) में वह चुपचाप कोई भी नाम उठा लेता था — अक्सर गलत वाला।

### समाधान

| समाधान | कब इस्तेमाल करें |
|---|---|
| Column को `GROUP BY` में जोड़ें | आपको सच में छोटे groups चाहिए |
| Aggregate में लपेटें (`MIN(name)`, `GROUP_CONCAT(name)`) | कोई भी value / list चलेगी |
| `ANY_VALUE(name)` | आपको पता है group में सारी values एक जैसी हैं |
| Primary key पर group करें | तब उस table के बाकी columns allowed हैं |
| Join back / window function | आपको वह row चाहिए जिसमें max है |

हर department का top earner निकालने का सही तरीका:

```sql
SELECT e.dept_id, e.name, e.salary
FROM employees e
JOIN (SELECT dept_id, MAX(salary) AS max_sal
      FROM employees
      GROUP BY dept_id) m
  ON e.dept_id = m.dept_id AND e.salary = m.max_sal
ORDER BY e.dept_id;
```

| dept_id | name | salary |
|---|---|---|
| 10 | Sneha | 45000 |
| 20 | Aarav | 90000 |
| 30 | Vikram | 55000 |

Neha गायब है क्योंकि join में `NULL = NULL` true नहीं होता। एक साफ़ आधुनिक विकल्प `ROW_NUMBER()` है — देखें [window functions](../07_Subqueries_and_CTEs/04-window-functions.md)।

> **Note:** `sql_mode` से `ONLY_FULL_GROUP_BY` बंद करने से error चला जाता है लेकिन results अनिश्चित हो जाते हैं। Query को ठीक करें।

## WITH ROLLUP: subtotals और grand total

`WITH ROLLUP` अतिरिक्त summary rows जोड़ता है: हर ऊपरी level का subtotal और एक grand total। Summary row में rolled-up column NULL दिखाता है; उन rows पर `GROUPING(col)` 1 लौटाता है ताकि आप उन्हें label कर सकें।

```sql
SELECT IF(GROUPING(d.dept_name) = 1, 'All departments', d.dept_name) AS dept,
       SUM(e.salary) AS total_salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
GROUP BY d.dept_name WITH ROLLUP
ORDER BY GROUPING(d.dept_name), d.dept_name;
```

| dept | total_salary |
|---|---|
| Engineering | 165000 |
| HR | 45000 |
| Sales | 105000 |
| All departments | 315000 |

Total 315000 है (355000 नहीं) क्योंकि inner join ने Neha को हटा दिया।

दो GROUP BY columns के साथ, `GROUP BY a, b WITH ROLLUP` हर (a, b) की rows, हर `a` का subtotal, और एक grand total देता है।

> **Note:** `GROUPING()` और `WITH ROLLUP` के साथ `ORDER BY` के लिए MySQL 8.0.12 या उससे नया चाहिए।

## Common mistakes

- ऐसा column select करना जो न grouped है न aggregated → error 1055।
- Row conditions के लिए `HAVING` इस्तेमाल करना, जैसे `HAVING dept_id = 20` — चलता है, पर इसे `WHERE` में होना चाहिए।
- `WHERE` में aggregates डालना → error 1111।
- यह मान लेना कि groups sorted आएँगे — MySQL 8 में explicit `ORDER BY` चाहिए।
- भूल जाना कि NULLs अपना अलग group बनाते हैं (और ROLLUP की total row भी NULL होती है — `GROUPING()` इस्तेमाल करें)।
- यह उम्मीद करना कि शून्य rows वाले groups (Marketing) दिखेंगे — `departments` से LEFT JOIN करें।

## Interview questions

**Q1. WHERE और HAVING में क्या अंतर है?**
WHERE grouping से पहले rows filter करता है और aggregates इस्तेमाल नहीं कर सकता; HAVING grouping के बाद groups filter करता है और aggregates इस्तेमाल कर सकता है।

**Q2. SELECT query का logical order क्या है?**
FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT।

**Q3. Error 1055 क्यों आता है और कैसे ठीक करें?**
ONLY_FULL_GROUP_BY: कोई selected column न grouped है न aggregated। उसे GROUP BY में डालें, aggregate करें, ANY_VALUE इस्तेमाल करें, या join/window function से दोबारा लिखें।

**Q4. क्या GROUP BY के बिना HAVING इस्तेमाल कर सकते हैं?**
हाँ; पूरी table एक group बन जाती है, जैसे `SELECT COUNT(*) FROM employees HAVING COUNT(*) > 5`।

**Q5. GROUP BY में NULLs कैसे handle होते हैं?**
सारे NULLs एक ही group में जाते हैं।

**Q6. WITH ROLLUP क्या करता है?**
Subtotal और grand-total rows जोड़ता है; GROUPING() बताता है कौन-सी rows super-aggregate हैं।

## Quick recap

- `GROUP BY` हर unique value (या combination) का एक group बनाता है; aggregates हर group पर चलते हैं।
- `HAVING` groups filter करता है; `WHERE` rows — जब aggregate की ज़रूरत न हो तो WHERE इस्तेमाल करें।
- क्रम: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT।
- `ONLY_FULL_GROUP_BY` में हर selected column grouped, aggregated या functionally dependent होना चाहिए।
- NULLs एक group बनाते हैं; MySQL 8 groups को तब तक sort नहीं करता जब तक ORDER BY न हो।
- `WITH ROLLUP` subtotals/grand total जोड़ता है; उन्हें `GROUPING()` से label करें।
