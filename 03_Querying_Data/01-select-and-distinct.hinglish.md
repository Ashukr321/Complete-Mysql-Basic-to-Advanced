# SELECT aur DISTINCT samjho

SELECT table se data padhta hai. Columns choose karna, alias dena, values calculate karna, DISTINCT se duplicates hatana aur query ka execution order seekho.

## SELECT kya hai aur kyun zaroori hai

School register socho. Register mein sab kuch hota hai (roll number, naam, class, marks, address), lekin attendance lete waqt teacher sirf do columns padhti hai: roll number aur naam. `SELECT` bilkul yahi karta hai: aap MySQL ko batate ho ki **kaunse columns** chahiye aur **kis table** se.

`SELECT` sabse zyada use hone wala SQL statement hai. Lagbhag har SQL interview question isi se start hota hai.

Is chapter ke saare topics mein hum yahi `employees` table use karenge:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  dept_id    INT,
  salary     DECIMAL(10,2),
  manager_id INT,
  hire_date  DATE
);

INSERT INTO employees VALUES
(1, 'Amit',   10, 60000, NULL, '2019-04-01'),
(2, 'Priya',  20, 75000, 1,    '2020-07-15'),
(3, 'Rahul',  10, 50000, 1,    '2021-01-10'),
(4, 'Sneha',  30, 90000, 1,    '2018-11-20'),
(5, 'Vikram', 20, 45000, 2,    '2022-03-05'),
(6, 'Neha',   NULL, 55000, 2,  '2023-06-01');
```

## Specific columns select karna

```sql
-- Sirf wahi columns jo chahiye
SELECT name, salary
FROM employees;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Priya | 75000.00 |
| Rahul | 50000.00 |
| Sneha | 90000.00 |
| Vikram | 45000.00 |
| Neha | 55000.00 |

## SELECT * aur isse kyun bachna chahiye

`SELECT *` saare columns return karta hai.

```sql
SELECT * FROM employees;
```

Terminal mein jaldi se data dekhne ke liye theek hai, lekin application code mein isse avoid karo:

| `SELECT *` ki problem | Nuksaan kyun |
|---|---|
| Extra data padhta hai | Zyada disk I/O aur network traffic, query slow |
| Covering index toot jata hai | MySQL ko sirf index ki jagah poori row padhni padti hai |
| Code fragile ho jata hai | Koi column add/reorder kare to app break ho sakti hai ya galat data padh sakti hai |
| Intent clear nahi | Padhne wala samajh nahi pata ki actually kaunse columns use ho rahe hain |

> **Interview tip:** "SELECT * kyun avoid karein?" Jawab: performance (extra I/O, covering index nahi milta) aur maintainability (schema change hone par result chupchaap badal jata hai).

## AS ke saath aliases

Alias kisi column ya table ko temporary naam deta hai, sirf us query ke liye.

```sql
-- Column aliases; alias mein space ho to quotes chahiye
SELECT name AS employee_name,
       salary AS 'Monthly Salary'
FROM employees AS e
WHERE e.dept_id = 10;
```

| employee_name | Monthly Salary |
|---|---|
| Amit | 60000.00 |
| Rahul | 50000.00 |

`AS` optional hai (`SELECT name employee_name` bhi chalta hai), lekin likhne se query padhna aasaan hota hai.

## Expressions aur computed columns

Aap on the fly nayi values calculate kar sakte ho. Kuch store nahi hota; column sirf result mein dikhta hai.

```sql
-- Saal ki salary aur 10% bonus
SELECT name,
       salary * 12        AS yearly_salary,
       salary * 0.10      AS bonus,
       CONCAT(name, ' (', emp_id, ')') AS label
FROM employees
WHERE dept_id = 20;
```

| name | yearly_salary | bonus | label |
|---|---|---|---|
| Priya | 900000.00 | 7500.0000 | Priya (2) |
| Vikram | 540000.00 | 4500.0000 | Vikram (5) |

Bina table ke bhi SELECT kar sakte ho: `SELECT 2 + 3 AS total, NOW();`

## DISTINCT: duplicate rows hatao

Flipkart ke order list mein ek hi city kai baar aa sakti hai. `DISTINCT` har unique row ki sirf ek copy rakhta hai.

```sql
SELECT DISTINCT dept_id
FROM employees;
```

| dept_id |
|---|
| 10 |
| 20 |
| 30 |
| NULL |

> **Note:** `DISTINCT` saare NULLs ko ek hi group maanta hai, isliye NULL ek baar aata hai.

### Multiple columns par DISTINCT

`DISTINCT` selected columns ki **poori row** par lagta hai, sirf pehle column par nahi.

```sql
SELECT DISTINCT dept_id, manager_id
FROM employees;
```

| dept_id | manager_id |
|---|---|
| 10 | NULL |
| 20 | 1 |
| 10 | 1 |
| 30 | 1 |
| 20 | 2 |
| NULL | 2 |

Yahan saare chhe combinations alag hain, isliye kuch remove nahi hua.

## COUNT(DISTINCT ...)

```sql
SELECT COUNT(*)                AS total_rows,
       COUNT(dept_id)          AS non_null_depts,
       COUNT(DISTINCT dept_id) AS unique_depts
FROM employees;
```

| total_rows | non_null_depts | unique_depts |
|---|---|---|
| 6 | 5 | 3 |

`COUNT(DISTINCT col)` NULLs ko ignore karta hai, isliye `unique_depts` 3 hai, 4 nahi. Aur detail [Aggregate functions](../05_Functions_and_Grouping/01-aggregate-functions.md) mein.

## Query execution ka logical order

Query aap ek order mein **likhte** ho, lekin MySQL use logically dusre order mein **evaluate** karta hai:

| Step | Clause | Kya hota hai |
|---|---|---|
| 1 | `FROM` / `JOIN` | Tables choose karo aur combine karo |
| 2 | `WHERE` | Individual rows filter karo |
| 3 | `GROUP BY` | Groups banao |
| 4 | `HAVING` | Groups filter karo |
| 5 | `SELECT` | Columns aur aliases calculate karo |
| 6 | `DISTINCT` | Duplicates hatao |
| 7 | `ORDER BY` | Result sort karo |
| 8 | `LIMIT` / `OFFSET` | Sirf kuch rows return karo |

Isse ek classic error samajh aata hai:

```sql
-- Fail hoga: WHERE chalte waqt alias exist hi nahi karta
SELECT name, salary * 12 AS yearly
FROM employees
WHERE yearly > 600000;
-- ERROR 1054: Unknown column 'yearly' in 'where clause'

-- Chalega: expression dobara likho
SELECT name, salary * 12 AS yearly
FROM employees
WHERE salary * 12 > 600000
ORDER BY yearly;   -- yahan alias allowed hai, ORDER BY SELECT ke baad chalta hai
```

| name | yearly |
|---|---|
| Amit | 720000.00 |
| Priya | 900000.00 |
| Sneha | 1080000.00 |

> **Tip:** Order yaad rakhne ki trick: "**F**rank **W**ent **G**ym **H**appily, **S**at **O**n **L**ounge" (FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT).

## Common mistakes

- Production code mein `SELECT *` use karna.
- `WHERE` ke andar SELECT ka alias use karna (wo abhi define hi nahi hua).
- Sochna ki `DISTINCT name, dept_id` sirf `name` ko unique banata hai; ye combination par lagta hai.
- `SELECT DISTINCT(dept_id), name` likhna: brackets kuch nahi karte, DISTINCT phir bhi dono columns par lagta hai.
- Bhool jana ki `COUNT(DISTINCT col)` NULLs skip karta hai.

## Interview questions

**Q1. `SELECT *` aur columns select karne mein kya fark hai?**
`SELECT *` saare columns deta hai; zyada data padhta hai aur schema change par toot jata hai. Columns list karna fast aur clear hai.

**Q2. Kya WHERE mein column alias use kar sakte hain?**
Nahi. WHERE, SELECT se pehle chalta hai, isliye alias tab tak exist nahi karta. ORDER BY mein use kar sakte ho (aur MySQL mein GROUP BY/HAVING mein bhi).

**Q3. DISTINCT NULL values ke saath kya karta hai?**
Saare NULLs ko barabar maanta hai, isliye ek NULL row rakhta hai.

**Q4. `COUNT(*)`, `COUNT(col)` aur `COUNT(DISTINCT col)` mein fark?**
`COUNT(*)` saari rows count karta hai, `COUNT(col)` non-NULL values, `COUNT(DISTINCT col)` unique non-NULL values.

**Q5. SELECT query ka logical execution order kya hai?**
FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.

## Quick recap

- `SELECT col1, col2 FROM table` chune hue columns padhta hai.
- Real code mein `SELECT *` avoid karo: slow aur fragile.
- `AS` columns aur tables ko temporary naam deta hai.
- Expressions aur functions se columns calculate kar sakte ho.
- `DISTINCT` saare selected columns ke basis par duplicate rows hatata hai.
- `COUNT(DISTINCT col)` unique non-NULL values count karta hai.
- Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
