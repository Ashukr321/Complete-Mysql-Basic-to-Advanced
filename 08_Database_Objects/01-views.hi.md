# MySQL में Views समझें

View एक saved SELECT query है जो virtual table की तरह व्यवहार करती है। Views बनाना, बदलना, drop करना, updatable views, WITH CHECK OPTION और उपयोग सीखें।

## View क्या है और क्यों इस्तेमाल करें?

एक दुकान की खिड़की (window) सोचिए। दुकान में बड़ा गोदाम है (असली tables), लेकिन ग्राहकों को सिर्फ़ वही दिखता है जो खिड़की में सजाया गया है। **View** वही खिड़की है: एक नाम वाली stored `SELECT` query। जब आप view को query करते हैं, MySQL saved query को base tables पर चलाता है और result दिखाता है।

- View **query store करता है, data नहीं** (यह virtual table है)।
- View का data हमेशा ताज़ा होता है, क्योंकि हर बार base tables से पढ़ा जाता है।
- View से बिल्कुल table की तरह `SELECT` कर सकते हैं, और दूसरी tables के साथ join भी।

### Sample data

`employees`

| emp_id | name  | dept_id | salary |
|--------|-------|---------|--------|
| 1      | Asha  | 1       | 90000  |
| 2      | Ravi  | 1       | 60000  |
| 3      | Neha  | 2       | 75000  |
| 4      | Karan | 2       | 50000  |
| 5      | Priya | 3       | 65000  |
| 6      | Arjun | 3       | 65000  |

`departments`: 1 Engineering, 2 Sales, 3 HR, 4 Marketing।

## CREATE VIEW

```sql
CREATE VIEW emp_details AS
SELECT e.emp_id, e.name, d.dept_name, e.salary
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id;

SELECT * FROM emp_details WHERE dept_name = 'Sales';
```

| emp_id | name  | dept_name | salary |
|--------|-------|-----------|--------|
| 3      | Neha  | Sales     | 75000  |
| 4      | Karan | Sales     | 50000  |

अब किसी को join याद रखने की ज़रूरत नहीं; बस `emp_details` query करें।

## CREATE OR REPLACE, ALTER VIEW और DROP VIEW

```sql
-- view बनाएँ, या पहले से हो तो replace करें
CREATE OR REPLACE VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary > 60000;

-- मौजूदा view की definition बदलें
ALTER VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary >= 65000;

SELECT * FROM high_earners;
```

| emp_id | name  | dept_id | salary |
|--------|-------|---------|--------|
| 1      | Asha  | 1       | 90000  |
| 3      | Neha  | 2       | 75000  |
| 5      | Priya | 3       | 65000  |
| 6      | Arjun | 3       | 65000  |

काम के commands:

```sql
SHOW CREATE VIEW high_earners;                 -- saved query देखें
SHOW FULL TABLES WHERE Table_type = 'VIEW';    -- मौजूदा database के views की सूची
DROP VIEW IF EXISTS high_earners;              -- view delete करें (base data सुरक्षित रहता है)
```

| Tables_in_company_db | Table_type |
|----------------------|------------|
| emp_details          | VIEW       |
| high_earners         | VIEW       |

> **Note:** `DROP VIEW` सिर्फ़ view की definition हटाता है। `employees` की rows पर कोई असर नहीं।

## Updatable views

कुछ views पर `INSERT`, `UPDATE` और `DELETE` चला सकते हैं; MySQL बदलाव को base table तक पहुँचा देता है।

```sql
UPDATE high_earners SET salary = 70000 WHERE emp_id = 5;

SELECT emp_id, name, salary FROM employees WHERE emp_id = 5;
```

| emp_id | name  | salary |
|--------|-------|--------|
| 5      | Priya | 70000  |

View **updatable नहीं** होता अगर उसकी query में इनमें से कुछ हो:

| View को read-only बनाता है |
|---|
| Aggregate functions (`SUM`, `COUNT`, `AVG`...) या window functions |
| `DISTINCT` |
| `GROUP BY` या `HAVING` |
| `UNION` / `UNION ALL` |
| SELECT list में subquery |
| कुछ joins (multi-table views सीमित updates की अनुमति देते हैं, आमतौर पर एक बार में एक ही base table) |
| `ALGORITHM = TEMPTABLE` |
| सिर्फ़ literal values, कोई base table column नहीं |

```sql
CREATE VIEW dept_summary AS
SELECT dept_id, COUNT(*) AS emp_count, AVG(salary) AS avg_sal
FROM employees GROUP BY dept_id;

UPDATE dept_summary SET emp_count = 10 WHERE dept_id = 1;
```

```
ERROR 1288 (HY000): The target table dept_summary of the UPDATE is not updatable
```

> **Tip:** View के ज़रिए `INSERT` के लिए, base table का हर वह column जो NOT NULL है और जिसका default नहीं है, view में होना चाहिए।

## WITH CHECK OPTION

बिना check के, आप `high_earners` के ज़रिए किसी row को ऐसे update कर सकते हैं कि वह view की `WHERE` से मेल न खाए (जैसे salary 30000 कर दें), और row view से "गायब" हो जाएगी। `WITH CHECK OPTION` ऐसे बदलाव रोक देता है।

```sql
CREATE OR REPLACE VIEW high_earners AS
SELECT emp_id, name, dept_id, salary
FROM employees
WHERE salary >= 65000
WITH CHECK OPTION;

UPDATE high_earners SET salary = 30000 WHERE emp_id = 3;
```

```
ERROR 1369 (HY000): CHECK OPTION failed 'company_db.high_earners'
```

| Option | मतलब |
|---|---|
| `WITH CASCADED CHECK OPTION` (default) | इस view की शर्त और सभी underlying views की शर्तें जाँचता है |
| `WITH LOCAL CHECK OPTION` | इस view की शर्त जाँचता है, underlying views की सिर्फ़ तब जब उनका अपना check option हो |

## Views के उपयोग

| उपयोग | उदाहरण |
|---|---|
| Security | interns को salary column के बिना employees दिखाएँ |
| सरलता | जटिल 4-table join को एक नाम के पीछे छिपाएँ |
| एकरूपता | सब लोग "active customer" की एक ही परिभाषा इस्तेमाल करें |
| Backward compatibility | table का नाम बदलें/बाँटें लेकिन पुराने नाम का view रखें |

Security उदाहरण:

```sql
CREATE VIEW emp_public AS
SELECT emp_id, name, dept_id FROM employees;

GRANT SELECT ON company_db.emp_public TO 'intern'@'localhost';
```

Intern नाम और departments पढ़ सकता है लेकिन salary कभी नहीं देख सकता। देखें [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md)।

## View vs table

| बिंदु | Table | View |
|---|---|---|
| Data store करता है | हाँ | नहीं, सिर्फ़ query |
| Storage लेता है | हाँ | लगभग नहीं |
| हमेशा ताज़ा | यह खुद data है | हाँ, हर बार base tables पढ़ता है |
| Indexes हो सकते हैं | हाँ | नहीं (base table के indexes इस्तेमाल करता है) |
| INSERT/UPDATE/DELETE | हमेशा | सिर्फ़ अगर updatable हो |
| Speed | सीधी | underlying query चलाने जितनी |

## Materialized views: MySQL में native नहीं

**Materialized view** result को भौतिक रूप से store करता है और समय-समय पर refresh होता है (PostgreSQL और Oracle में है)। MySQL materialized views **support नहीं** करता। आम उपाय एक summary table है जिसे आप खुद refresh करते हैं:

```sql
CREATE TABLE dept_salary_summary AS
SELECT dept_id, COUNT(*) AS emp_count, AVG(salary) AS avg_sal
FROM employees
GROUP BY dept_id;

-- refresh (हाथ से, scheduled EVENT से, या बड़े बदलावों के बाद चलाएँ)
TRUNCATE TABLE dept_salary_summary;
INSERT INTO dept_salary_summary
SELECT dept_id, COUNT(*), AVG(salary) FROM employees GROUP BY dept_id;

SELECT * FROM dept_salary_summary;
```

| dept_id | emp_count | avg_sal    |
|---------|-----------|------------|
| 1       | 2         | 75000.0000 |
| 2       | 2         | 62500.0000 |
| 3       | 2         | 67500.0000 |

(dept 3 में 67500 इसलिए क्योंकि Priya की salary पहले 70000 update हुई थी।) Refresh को MySQL EVENT से automate कर सकते हैं या triggers से sync रख सकते हैं; देखें [Triggers](04-triggers.md)।

## Common mistakes

- सोचना कि view data की copy store करता है; वह सिर्फ़ query store करता है।
- View को उसकी query से तेज़ मानना; साधारण view cache नहीं होता।
- `GROUP BY`, `DISTINCT` या aggregates वाले view को update करने की कोशिश।
- `WITH CHECK OPTION` भूल जाना, जिससे updates rows को view से बाहर धकेल देते हैं।
- View में `SELECT *` इस्तेमाल करना: columns बनाते समय तय हो जाते हैं, इसलिए base table के नए columns अपने आप नहीं आते।
- Views के ऊपर views के ऊपर views बनाना, जिससे debugging और performance मुश्किल हो जाती है।

## Interview questions

**Q1. View क्या है?**
Stored SELECT query से परिभाषित virtual table। इसका अपना कोई data नहीं होता।

**Q2. क्या view के ज़रिए data update कर सकते हैं?**
हाँ, अगर view updatable है (simple, एक base table, बिना aggregates, DISTINCT, GROUP BY, UNION आदि)।

**Q3. WITH CHECK OPTION क्या करता है?**
अगर बनने वाली row view की WHERE शर्त पूरी न करे तो view के ज़रिए INSERT/UPDATE को अस्वीकार कर देता है।

**Q4. क्या MySQL materialized views support करता है?**
नहीं। Event, procedure या triggers से refresh होने वाली summary table इस्तेमाल करें।

**Q5. Views क्यों इस्तेमाल करें?**
Security (columns/rows छिपाना), सरलता (joins छिपाना), एकरूपता और backward compatibility।

## Quick recap

- View एक नाम वाली stored SELECT है, बिना अपने data की virtual table।
- `CREATE VIEW`, `CREATE OR REPLACE VIEW`, `ALTER VIEW`, `DROP VIEW`।
- Simple views updatable होते हैं; aggregates, DISTINCT, GROUP BY, UNION उन्हें read-only बनाते हैं।
- `WITH CHECK OPTION` बदलावों को view की शर्त के अंदर रखता है।
- मुख्य उपयोग: security, सरलता, एकरूपता।
- MySQL में materialized views नहीं; refresh होने वाली summary table इस्तेमाल करें।
