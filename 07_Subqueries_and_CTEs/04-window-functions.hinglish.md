# Window Functions ko samjho

Window functions related rows ke set par value calculate karte hain aur har row ko bachaye rakhte hain. OVER, PARTITION BY, ranking, LAG/LEAD, running totals aur frames seekho.

## Window function kya hai aur kyun use karein?

School ka result board socho. Tumhe ek hi line mein har student ke marks **aur** class mein uska rank **aur** class average chahiye. `GROUP BY` ye nahi kar sakta, kyunki wo kai rows ko ek mein daba deta hai. Window function current row ke aas-paas ki rows ki "window" dekhta hai, kuch calculate karta hai, aur **har row ko rakhta hai**.

| | GROUP BY aggregate | Window function |
|---|---|---|
| Output mein rows | har group ki ek | input jitni hi |
| Aggregate ke saath row details dikha sakte hain | nahi | haan |
| Syntax | `SUM(x) ... GROUP BY g` | `SUM(x) OVER (PARTITION BY g)` |

Window functions **MySQL 8.0** mein aaye.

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

## OVER() clause

```
function_name(expr) OVER (
    [PARTITION BY col]     -- rows ko groups (windows) mein baanto
    [ORDER BY col]         -- har window ke andar rows ka order
    [frame]                -- current row ke aas-paas kaunsi rows use karni hain
)
```

- `OVER ()` khaali: window poora result hai.
- `PARTITION BY`: GROUP BY jaisa, lekin rows collapse nahi hoti.
- OVER ke andar `ORDER BY`: ranking, LAG/LEAD aur running totals ke liye zaroori.

### Aggregates ko window function ki tarah

```sql
SELECT name, dept_id, salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg,
       SUM(salary) OVER ()                     AS total_salary
FROM employees
ORDER BY dept_id, emp_id;
```

| name  | dept_id | salary | dept_avg   | total_salary |
|-------|---------|--------|------------|--------------|
| Asha  | 1       | 90000  | 75000.0000 | 405000       |
| Ravi  | 1       | 60000  | 75000.0000 | 405000       |
| Neha  | 2       | 75000  | 62500.0000 | 405000       |
| Karan | 2       | 50000  | 62500.0000 | 405000       |
| Priya | 3       | 65000  | 65000.0000 | 405000       |
| Arjun | 3       | 65000  | 65000.0000 | 405000       |

## Ranking functions: ROW_NUMBER, RANK, DENSE_RANK

```sql
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC, emp_id) AS row_num,
       RANK()       OVER (ORDER BY salary DESC)         AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC)         AS dense_rnk
FROM employees
ORDER BY salary DESC, emp_id;
```

| name  | salary | row_num | rnk | dense_rnk |
|-------|--------|---------|-----|-----------|
| Asha  | 90000  | 1       | 1   | 1         |
| Neha  | 75000  | 2       | 2   | 2         |
| Priya | 65000  | 3       | 3   | 3         |
| Arjun | 65000  | 4       | 3   | 3         |
| Ravi  | 60000  | 5       | 5   | 4         |
| Karan | 50000  | 6       | 6   | 5         |

| Function | Ties ko milta hai | Ties ke baad gap | Kab use karein |
|---|---|---|---|
| `ROW_NUMBER()` | alag numbers | nahi | har position par exactly ek row chahiye (dedupe, pagination) |
| `RANK()` | same number | haan (1, 2, 3, 3, 5) | sports jaisi ranking |
| `DENSE_RANK()` | same number | nahi (1, 2, 3, 3, 4) | "Nth highest distinct value" |

> **Interview tip:** Marks se yaad rakho: do students 3rd par tie hain. RANK kehta hai agla 5th (gap). DENSE_RANK kehta hai agla 4th (gap nahi). ROW_NUMBER bas 1, 2, 3, 4... ginta hai.

### PARTITION BY se groups ke andar ranking

```sql
SELECT name, dept_id, salary,
       RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dept_rank
FROM employees
ORDER BY dept_id, dept_rank;
```

| name  | dept_id | salary | dept_rank |
|-------|---------|--------|-----------|
| Asha  | 1       | 90000  | 1         |
| Ravi  | 1       | 60000  | 2         |
| Neha  | 2       | 75000  | 1         |
| Karan | 2       | 50000  | 2         |
| Priya | 3       | 65000  | 1         |
| Arjun | 3       | 65000  | 1         |

Har department ke liye rank phir se 1 se shuru hota hai.

### NTILE(n): buckets mein baantna

`NTILE(3)` rows ko 3 lagbhag barabar groups mein baant deta hai (quartiles, top/middle/bottom bands ke liye useful).

```sql
SELECT name, salary,
       NTILE(3) OVER (ORDER BY salary DESC, emp_id) AS band
FROM employees;
```

| name  | salary | band |
|-------|--------|------|
| Asha  | 90000  | 1    |
| Neha  | 75000  | 1    |
| Priya | 65000  | 2    |
| Arjun | 65000  | 2    |
| Ravi  | 60000  | 3    |
| Karan | 50000  | 3    |

## LAG aur LEAD: pichli / agli rows dekhna

`monthly_sales`

| sale_month | revenue |
|------------|---------|
| 2024-01    | 1000    |
| 2024-02    | 1500    |
| 2024-03    | 1200    |
| 2024-04    | 1800    |
| 2024-05    | 2100    |

```sql
SELECT sale_month, revenue,
       LAG(revenue)  OVER (ORDER BY sale_month) AS prev_month,
       LEAD(revenue) OVER (ORDER BY sale_month) AS next_month,
       revenue - LAG(revenue) OVER (ORDER BY sale_month) AS change_amt
FROM monthly_sales;
```

| sale_month | revenue | prev_month | next_month | change_amt |
|------------|---------|------------|------------|------------|
| 2024-01    | 1000    | NULL       | 1500       | NULL       |
| 2024-02    | 1500    | 1000       | 1200       | 500        |
| 2024-03    | 1200    | 1500       | 1800       | -300       |
| 2024-04    | 1800    | 1200       | 2100       | 600        |
| 2024-05    | 2100    | 1800       | NULL       | 300        |

`LAG(col, n, default)` n rows peeche dekhta hai (default 1); jaise `LAG(revenue, 1, 0)` NULL ki jagah 0 deta hai.

## FIRST_VALUE aur LAST_VALUE

Har department ke top earner ka naam, har row par:

```sql
SELECT name, dept_id, salary,
       FIRST_VALUE(name) OVER (PARTITION BY dept_id
                               ORDER BY salary DESC, emp_id) AS top_earner
FROM employees
ORDER BY dept_id, salary DESC;
```

| name  | dept_id | salary | top_earner |
|-------|---------|--------|------------|
| Asha  | 1       | 90000  | Asha       |
| Ravi  | 1       | 60000  | Asha       |
| Neha  | 2       | 75000  | Neha       |
| Karan | 2       | 50000  | Neha       |
| Priya | 3       | 65000  | Priya      |
| Arjun | 3       | 65000  | Priya      |

> **Note:** `LAST_VALUE` kai logon ko confuse karta hai. `ORDER BY` ke saath default frame **current row** par khatam hota hai, isliye LAST_VALUE current row hi return karta hai. Asli last value ke liye `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` lagao.

## Running totals, moving averages aur frames

**Frame** batata hai ki current row ke aas-paas kaunsi rows use hongi.

| Frame keyword | Matlab |
|---|---|
| `UNBOUNDED PRECEDING` | partition ki pehli row |
| `n PRECEDING` | current se n rows pehle |
| `CURRENT ROW` | current row |
| `n FOLLOWING` | current se n rows baad |
| `UNBOUNDED FOLLOWING` | partition ki aakhri row |

```sql
SELECT sale_month, revenue,
       SUM(revenue) OVER (ORDER BY sale_month
                          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(revenue) OVER (ORDER BY sale_month
                          ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg_3
FROM monthly_sales;
```

| sale_month | revenue | running_total | moving_avg_3 |
|------------|---------|---------------|--------------|
| 2024-01    | 1000    | 1000          | 1000.0000    |
| 2024-02    | 1500    | 2500          | 1250.0000    |
| 2024-03    | 1200    | 3700          | 1233.3333    |
| 2024-04    | 1800    | 5500          | 1500.0000    |
| 2024-05    | 2100    | 7600          | 1700.0000    |

| | ROWS | RANGE |
|---|---|---|
| Kis basis par ginta hai | physical rows | ORDER BY column ki values |
| Ties (barabar values) | alag rows maani jaati hain | ek group (peers) maani jaati hain |
| ORDER BY hone par default | nahi | haan: `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` |

> **Tip:** Default RANGE frame mein same ORDER BY value wali rows ko **same** running total milta hai. Strict row-by-row total chahiye to `ROWS ...` explicitly likho.

## Classic interview problems

### 1. Nth highest salary

DENSE_RANK se teesri sabse badi distinct salary:

```sql
WITH ranked AS (
    SELECT name, salary,
           DENSE_RANK() OVER (ORDER BY salary DESC) AS dr
    FROM employees
)
SELECT name, salary FROM ranked WHERE dr = 3;
```

| name  | salary |
|-------|--------|
| Priya | 65000  |
| Arjun | 65000  |

Bina window functions ke:

```sql
SELECT DISTINCT salary FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 2;
```

| salary |
|--------|
| 65000  |

### 2. Top-N per group

Har department ke highest earner(s) (ties included):

```sql
SELECT name, dept_id, salary
FROM (SELECT name, dept_id, salary,
             DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
      FROM employees) t
WHERE dr = 1
ORDER BY dept_id;
```

| name  | dept_id | salary |
|-------|---------|--------|
| Asha  | 1       | 90000  |
| Neha  | 2       | 75000  |
| Priya | 3       | 65000  |
| Arjun | 3       | 65000  |

Har department ki exactly ek row chahiye to `ROW_NUMBER()` use karo, aur top N ke liye `dr <= N`.

### 3. Duplicates hatana

`student_emails`

| id | email   |
|----|---------|
| 1  | a@x.com |
| 2  | b@x.com |
| 3  | a@x.com |
| 4  | c@x.com |
| 5  | b@x.com |

Duplicates dhundo (sabse chhota id rakhna hai):

```sql
SELECT id, email
FROM (SELECT id, email,
             ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
      FROM student_emails) t
WHERE rn > 1;
```

| id | email   |
|----|---------|
| 3  | a@x.com |
| 5  | b@x.com |

Unhe delete karo:

```sql
DELETE s
FROM student_emails s
JOIN (SELECT id,
             ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
      FROM student_emails) d ON d.id = s.id
WHERE d.rn > 1;

SELECT * FROM student_emails;
```

| id | email   |
|----|---------|
| 1  | a@x.com |
| 2  | b@x.com |
| 4  | c@x.com |

## Common mistakes

- `WHERE` ya `HAVING` mein window function use karna (allowed nahi). Subquery ya CTE mein calculate karo, phir bahar filter karo.
- ROW_NUMBER, RANK, LAG, LEAD ke liye OVER ke andar `ORDER BY` bhool jaana.
- "Nth highest distinct salary" puchha ho aur RANK use karna (DENSE_RANK lo).
- Default frame ke saath LAST_VALUE se partition ki aakhri row expect karna.
- Ties hone par bina tie-breaker column ke ROW_NUMBER par bharosa karna, jisse unpredictable results aate hain.
- Bahar wala `ORDER BY` bhool jaana; window ka ORDER BY final output sort nahi karta.

## Interview questions

**Q1. ROW_NUMBER, RANK aur DENSE_RANK mein kya fark hai?**
ROW_NUMBER unique numbers deta hai; RANK ties ko same number deta hai aur gap chhodta hai; DENSE_RANK ties ko same number deta hai bina gap ke.

**Q2. GROUP BY vs PARTITION BY?**
GROUP BY rows ko har group ki ek row mein collapse karta hai; PARTITION BY window calculation ke liye rows group karta hai lekin har row rakhta hai.

**Q3. 2nd highest salary kaise nikaloge?**
CTE mein `DENSE_RANK() OVER (ORDER BY salary DESC)` aur `= 2` filter, ya `SELECT DISTINCT salary ... ORDER BY salary DESC LIMIT 1 OFFSET 1`.

**Q4. LAG aur LEAD kya karte hain?**
Window mein pichli (LAG) ya agli (LEAD) row ki value dete hain, month-over-month change ke liye useful.

**Q5. Running total kaise calculate karoge?**
`SUM(amount) OVER (ORDER BY date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`.

**Q6. Kya window functions WHERE mein use ho sakte hain?**
Nahi. Ye WHERE, GROUP BY aur HAVING ke baad evaluate hote hain; query wrap karke bahar filter karo.

## Quick recap

- Window functions related rows par calculate karte hain lekin har row rakhte hain (MySQL 8+).
- `OVER (PARTITION BY ... ORDER BY ... frame)` window define karta hai.
- ROW_NUMBER = unique, RANK = ties gap ke saath, DENSE_RANK = ties bina gap ke.
- NTILE buckets banata hai; LAG/LEAD peeche/aage dekhte hain; FIRST_VALUE window ki pehli value deta hai.
- Frames (`ROWS BETWEEN ...`) running totals aur moving averages banate hain.
- Classic uses: Nth highest salary, top-N per group, duplicates hatana.
- Window results par filter sirf outer query ya CTE mein karo.
