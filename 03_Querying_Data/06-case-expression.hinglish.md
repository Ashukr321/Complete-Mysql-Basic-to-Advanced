# CASE expression samjho

CASE SQL mein if-then-else logic laata hai. Simple aur searched CASE, SELECT, ORDER BY, UPDATE aur aggregates (pivot) mein iska use, aur IF() function seekho.

## CASE kya hai aur kyun zaroori hai

Teacher marks ko grades mein badalti hai: 90+ to A, 75+ to B, warna C. Ye if-then-else logic hai. Normal query ke andar SQL mein `if` statement nahi hota, lekin **CASE expression** hota hai, jo conditions ke basis par ek value return karta hai.

Kyunki CASE ek **expression** hai (value return karta hai), ise lagbhag har jagah use kar sakte ho jahan column ya value allowed hai: SELECT, WHERE, ORDER BY, GROUP BY, UPDATE ... SET, aur aggregate functions ke andar.

Hamara `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## CASE ke do forms

| Form | Syntax | Kab use karein |
|---|---|---|
| Simple CASE | `CASE expr WHEN value THEN result ... END` | ek expression ko fixed values se equality ke liye compare karna |
| Searched CASE | `CASE WHEN condition THEN result ... END` | koi bhi condition: ranges, AND/OR, IS NULL, LIKE |

### Simple CASE

```sql
SELECT name,
       CASE dept_id
         WHEN 10 THEN 'Engineering'
         WHEN 20 THEN 'Sales'
         WHEN 30 THEN 'HR'
         ELSE 'Unassigned'
       END AS department
FROM employees;
```

| name | department |
|---|---|
| Amit | Engineering |
| Priya | Sales |
| Rahul | Engineering |
| Sneha | HR |
| Vikram | Sales |
| Neha | Unassigned |

> **Note:** Simple CASE `=` use karta hai, isliye `CASE dept_id WHEN NULL THEN ...` kabhi match nahi karta (NULL = NULL UNKNOWN hai). Neha `ELSE` mein jaati hai. NULL test karne ke liye searched CASE mein `WHEN dept_id IS NULL` likho.

### Searched CASE

```sql
SELECT name, salary,
       CASE
         WHEN salary >= 80000 THEN 'High'
         WHEN salary >= 55000 THEN 'Medium'
         ELSE 'Low'
       END AS salary_band
FROM employees;
```

| name | salary | salary_band |
|---|---|---|
| Amit | 60000.00 | Medium |
| Priya | 75000.00 | Medium |
| Rahul | 50000.00 | Low |
| Sneha | 90000.00 | High |
| Vikram | 45000.00 | Low |
| Neha | 55000.00 | Medium |

### Yaad rakhne wale rules

1. WHEN clauses **upar se neeche** check hote hain; **pehla** TRUE wala jeet-ta hai. Sabse specific condition pehle rakho (agar `>= 55000` pehle hota, to Sneha "Medium" ho jaati).
2. `ELSE` na ho to unmatched rows ko **NULL** milta hai.
3. Har THEN/ELSE ek hi tarah ka data type return kare.
4. Hamesha `END` se band karo (aur column ko alias do).

## ORDER BY mein CASE (custom sorting)

```sql
-- HR pehle, phir Engineering, phir Sales, unassigned aakhir mein
SELECT name, dept_id
FROM employees
ORDER BY CASE dept_id
           WHEN 30 THEN 1
           WHEN 10 THEN 2
           WHEN 20 THEN 3
           ELSE 4
         END,
         name;
```

| name | dept_id |
|---|---|
| Sneha | 30 |
| Amit | 10 |
| Rahul | 10 |
| Priya | 20 |
| Vikram | 20 |
| Neha | NULL |

## Aggregates mein CASE: conditional counting

Aggregates NULL ignore karte hain, isliye `CASE ... THEN 1 END` (bina ELSE) sirf matching rows count karta hai.

```sql
SELECT dept_id,
       COUNT(*)                                      AS total,
       COUNT(CASE WHEN salary >= 55000 THEN 1 END)   AS earning_55k_plus,
       SUM(CASE WHEN salary < 55000 THEN 1 ELSE 0 END) AS below_55k
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | total | earning_55k_plus | below_55k |
|---|---|---|---|
| NULL | 1 | 1 | 0 |
| 10 | 2 | 1 | 1 |
| 20 | 2 | 1 | 1 |
| 30 | 1 | 1 | 0 |

> **Tip:** MySQL mein condition 1 ya 0 hoti hai, isliye `SUM(salary >= 55000)` short form hai. CASE doosre databases mein bhi chalta hai.

## Pivot: rows ko columns mein badalna

Manager ko ek row chahiye jisme departments columns hon. SUM ke andar CASE ye "pivot" karta hai:

```sql
SELECT
  SUM(CASE WHEN dept_id = 10 THEN salary END) AS engineering,
  SUM(CASE WHEN dept_id = 20 THEN salary END) AS sales,
  SUM(CASE WHEN dept_id = 30 THEN salary END) AS hr,
  COUNT(CASE WHEN dept_id IS NULL THEN 1 END) AS unassigned_people
FROM employees;
```

| engineering | sales | hr | unassigned_people |
|---|---|---|---|
| 110000.00 | 120000.00 | 90000.00 | 1 |

Yahi trick "har month ke orders columns mein" ya "har student ka present/absent count" jaisi reports banati hai. Grouping ki aur baatein [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) mein.

## WHERE mein CASE

Possible hai, lekin aksar simple AND/OR zyada clear hota hai:

```sql
-- Engineering ko 55k+ chahiye, baaki sabko 70k+
SELECT name FROM employees
WHERE salary >= CASE WHEN dept_id = 10 THEN 55000 ELSE 70000 END;
```

| name |
|---|
| Amit |
| Priya |
| Sneha |

## IF() function

`IF(condition, value_if_true, value_if_false)` do-raste wale CASE ka MySQL short form hai.

```sql
SELECT name, salary,
       IF(salary >= 60000, 'Yes', 'No') AS senior_pay
FROM employees;
```

| name | salary | senior_pay |
|---|---|---|
| Amit | 60000.00 | Yes |
| Priya | 75000.00 | Yes |
| Rahul | 50000.00 | No |
| Sneha | 90000.00 | Yes |
| Vikram | 45000.00 | No |
| Neha | 55000.00 | No |

| Tool | Branches | Standard SQL? | Best kiske liye |
|---|---|---|---|
| `CASE` | kitne bhi | Haan | multi-way logic, portable code |
| `IF()` | bilkul 2 | Nahi (sirf MySQL) | jaldi yes/no |
| `IFNULL()` / `COALESCE()` | NULL replacement | COALESCE haan | default values |

> **Note:** Stored procedures ke andar `CASE ... END CASE` **statement** yahan wale CASE **expression** se alag hai. [Stored procedures and functions](../08_Database_Objects/03-stored-procedures-and-functions.md) dekho.

## UPDATE mein CASE

Ek hi statement mein alag-alag raise do: Engineering +10%, Sales +5%, baaki unchanged.

```sql
UPDATE employees
SET salary = CASE dept_id
               WHEN 10 THEN salary * 1.10
               WHEN 20 THEN salary * 1.05
               ELSE salary            -- zaroori: baaki rows waise hi rahein
             END;

SELECT name, dept_id, salary FROM employees;
```

| name | dept_id | salary |
|---|---|---|
| Amit | 10 | 66000.00 |
| Priya | 20 | 78750.00 |
| Rahul | 10 | 55000.00 |
| Sneha | 30 | 90000.00 |
| Vikram | 20 | 47250.00 |
| Neha | NULL | 55000.00 |

> **Note:** `ELSE salary` ke bina Sneha aur Neha ki `salary = NULL` ho jaati. UPDATE CASE mein hamesha ELSE lagao, ya `WHERE dept_id IN (10, 20)` se rows limit karo.

## Common mistakes

- `END` bhool jana, ya normal query mein `END CASE` likhna.
- WHEN ka galat order, jisse broad condition rows ko pehle hi pakad leti hai.
- UPDATE mein ELSE missing, jisse values NULL ho jaati hain.
- NULL test karne ke liye `CASE col WHEN NULL` use karna.
- THEN branches mein data types mix karna (`THEN 1 ... THEN 'one'`), jisse ajeeb conversions hote hain.
- `COUNT(CASE WHEN ... THEN 0 END)` use karna: 0 NULL nahi hai, isliye wo bhi count hota hai. COUNT ke saath `THEN 1 END` ya SUM ke saath `ELSE 0` use karo.

## Interview questions

**Q1. Simple aur searched CASE mein fark?**
Simple CASE ek expression ko values se `=` se compare karta hai. Searched CASE independent boolean conditions evaluate karta hai, isliye ranges, IS NULL, LIKE waghera support karta hai.

**Q2. Koi WHEN match na ho aur ELSE na ho to CASE kya return karta hai?**
NULL.

**Q3. Har group mein condition match karne wali rows kaise count karein?**
GROUP BY ke saath `SUM(CASE WHEN cond THEN 1 ELSE 0 END)` ya `COUNT(CASE WHEN cond THEN 1 END)`.

**Q4. MySQL mein rows ko columns mein pivot kaise karein?**
MySQL mein PIVOT keyword nahi hai; aggregate functions ke saath CASE use karo, har output column ke liye ek CASE.

**Q5. CASE vs IF()?**
CASE standard hai aur kai branches support karta hai; IF() sirf MySQL mein hai aur bilkul do outcomes deta hai.

## Quick recap

- CASE ek expression hai jo conditions ke basis par value return karta hai.
- Simple CASE equality check karta hai; searched CASE koi bhi condition.
- Pehla matching WHEN jeet-ta hai; match na ho aur ELSE na ho to NULL.
- Custom sort order ke liye ORDER BY mein CASE use karo.
- SUM/COUNT ke andar CASE se conditional counts aur pivots bante hain.
- UPDATE mein baaki rows bachane ke liye hamesha `ELSE column` lagao.
- `IF(cond, a, b)` MySQL ka do-raste wala shortcut hai.
