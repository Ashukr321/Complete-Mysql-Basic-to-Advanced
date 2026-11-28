# Common Table Expressions (CTE) ko samjho

CTE ek naam wala temporary result set hai jo WITH se banta hai aur sirf ek query tak rehta hai. MySQL 8 mein simple, multiple aur recursive CTE seekho.

## CTE kya hai aur kyun use karein?

Jab tum lamba maths ka sawaal solve karte ho, to rough paper par beech ke answers likhte ho aur unko naam dete ho: "Step A = total marks, Step B = average". CTE SQL ka wahi rough paper hai. Tum ek step calculate karte ho, **usko naam dete ho**, aur main query mein us naam ko table ki tarah use karte ho.

```
WITH step_name AS (
    SELECT ...          -- koi bhi query
)
SELECT ... FROM step_name;
```

Developers ko CTE kyun pasand hai:

- **Readability**: lambi nested query upar se neeche steps ban jaati hai.
- **Reuse**: ek hi CTE ko query mein ek se zyada baar use kar sakte ho.
- **Recursion**: sirf CTE hi khud ko call kar sakti hai (hierarchies, series).

CTEs **MySQL 8.0** mein aaye. MySQL 5.7 mein ye nahi hain.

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

`departments`: 1 Engineering, 2 Sales, 3 HR, 4 Marketing.

## Ek simple CTE

Apne department average se zyada kamane wale employees ([correlated subquery](02-correlated-subqueries.md) version se compare karo):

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

CTEs ko comma se alag karo aur `WITH` sirf ek baar likho. Baad wali CTE pehle wali ko use kar sakti hai.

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

> **Tip:** CTEs ke naam recipe ke steps jaise rakho (`dept_avg`, `rich_depts`). Padhne wala bina comments ke logic samajh jaayega.

## CTE vs subquery vs view vs temporary table

| Feature | CTE | Derived table (subquery) | View | Temporary table |
|---|---|---|---|---|
| Lifetime | ek statement | ek statement | permanent (drop hone tak) | current session |
| Naam hai | haan | sirf alias | haan | haan |
| Same query mein reuse | haan, kai baar | nahi, repeat karna padta hai | haan | haan |
| Alag queries mein reuse | nahi | nahi | haan | haan, same session mein |
| Recursion | haan (`WITH RECURSIVE`) | nahi | nahi | nahi |
| Disk par store | nahi | nahi | sirf definition | haan (data, temporarily) |
| Index laga sakte hain | nahi | nahi | nahi | haan |
| Best for | readable multi-step logic | jaldi ka one-off filter | reusable logic, security | bade intermediate results jo kai baar use hon |

Views ke baare mein aur [Views](../08_Database_Objects/01-views.md) mein dekho.

## Recursive CTEs

Recursive CTE khud ko refer karti hai. Isme hamesha do parts hote hain jo `UNION ALL` se jude hote hain:

1. **Anchor member**: shuruaati rows (ek baar chalta hai).
2. **Recursive member**: CTE ki pichli rows se nayi rows banata hai. Ye tab tak repeat hota hai jab tak nayi rows aana band na ho.

```
WITH RECURSIVE cte AS (
    anchor query              -- shuruaat
    UNION ALL
    recursive query FROM cte  -- agla step, stop condition chahiye
)
SELECT * FROM cte;
```

### Example 1: number series

```sql
WITH RECURSIVE nums AS (
    SELECT 1 AS n                         -- anchor
    UNION ALL
    SELECT n + 1 FROM nums WHERE n < 5    -- recursive, 5 par rukega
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

Kaise chalta hai: anchor 1 deta hai; phir 1 se 2; 2 se 3; ...; jab n = 5 hota hai to `n < 5` false ho jaata hai, nayi row nahi aati, recursion ruk jaata hai.

### Example 2: employee hierarchy (org chart)

`manager_id` kisi dusre employee ko point karta hai. Boss (manager_id IS NULL) se shuru karo aur neeche jao.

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

> **Note:** Recursive CTE ke column types **anchor** part decide karta hai. `CAST(name AS CHAR(200))` ke bina `path` column sirf sabse lambe naam jitna wide hota, aur lambe paths strict mode mein "Data too long" se fail ho jaate.

### Example 3: date series (missing days bharna)

`daily_sales`

| sale_date  | amount |
|------------|--------|
| 2024-01-01 | 500    |
| 2024-01-03 | 700    |
| 2024-01-04 | 200    |

Report mein har din dikhna chahiye, chahe us din sale na hui ho:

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

### Recursive member ke rules

- Ye CTE ko exactly ek baar refer kare, apne `FROM` clause mein (subquery ke andar nahi).
- Isme aggregate functions, window functions, `GROUP BY`, `ORDER BY` ya `DISTINCT` nahi chal sakte.
- Stop condition honi chahiye, warna recursion limit tak loop chalega.

## Recursion limit: cte_max_recursion_depth

Server ko infinite loops se bachane ke liye MySQL default mein **1000** iterations ke baad recursive CTE rok deta hai.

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

Sach mein zyada chahiye to session ke liye badha do:

```sql
SET SESSION cte_max_recursion_depth = 10000;
```

Uske baad wahi query ye return karti hai:

| COUNT(*) |
|----------|
| 5000     |

> **Tip:** `max_execution_time` (milliseconds mein) ek aur safety net hai jo limit karta hai ki SELECT kitni der chal sakta hai.

## Common mistakes

- MySQL 5.7 par CTE use karna (syntax error); inko MySQL 8.0+ chahiye.
- Har CTE se pehle `WITH` likhna, comma se alag karne ki jagah.
- Khud ko refer karne wali CTE mein `RECURSIVE` keyword bhool jaana.
- Stop condition na dena, jisse error 3636 aata hai.
- Anchor mein string columns ko cast na karna, jisse recursive values truncate ya fail hoti hain.
- Sochna ki CTE agli query ke liye bhi rahegi; statement khatam hote hi wo gayab.

## Interview questions

**Q1. CTE kya hai?**
`WITH` se bana naam wala temporary result set jo sirf ek statement tak exist karta hai.

**Q2. CTE vs derived table?**
Dono temporary hain, lekin CTE ka naam hota hai, same query mein kai baar refer ho sakti hai, dusri CTEs par build ho sakti hai, aur recursive ho sakti hai.

**Q3. CTE vs view?**
View ek stored object hai jo koi bhi query reuse kar sakti hai; CTE sirf ek statement ke andar rehti hai.

**Q4. Recursive CTE ke parts samjhao.**
Anchor member jo shuruaati rows deta hai, aur `UNION ALL` se juda recursive member jo CTE ko refer karta hai aur tab tak repeat hota hai jab tak nayi rows na aayein.

**Q5. Bina table ke 1 se 10 kaise print karoge?**
`WITH RECURSIVE n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT x FROM n;`

**Q6. cte_max_recursion_depth kya hai?**
Ek system variable (default 1000) jo recursion iterations limit karta hai; isse zyada hone par error 3636 aata hai.

## Quick recap

- `WITH name AS (query)` ek statement ke liye temporary naam wala result banata hai.
- Multiple CTEs: ek `WITH`, comma se alag; baad wali pehle wali ko use kar sakti hain.
- CTEs readability badhati hain aur ek se zyada baar refer ho sakti hain.
- `WITH RECURSIVE` = anchor + `UNION ALL` + stop condition wala recursive member.
- Classic recursive uses: number series, org chart, date series.
- Default recursion limit 1000 hai (`cte_max_recursion_depth`).
