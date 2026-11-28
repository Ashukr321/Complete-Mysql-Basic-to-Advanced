# Subqueries ko samjho

Subquery ek query hoti hai jo dusri query ke andar likhi jaati hai. Yahan seekho subquery kahan aa sakti hai, uske types, EXISTS, aur kab JOIN better hai.

## Subquery kya hai aur kyun use karte hain?

Socho tum school clerk se bolte ho: "Mujhe un students ke naam do jinke marks class average se zyada hain." Clerk pehle average calculate karega, phir us number se register filter karega. Yahi subquery hai: ek **inner query** jiska answer **outer query** use karti hai.

```
SELECT ...            <- outer (main) query
FROM ...
WHERE col > ( SELECT AVG(col) FROM ... )   <- inner query (subquery)
```

- Subquery hamesha parentheses `( )` ke andar likhi jaati hai.
- Normal (non-correlated) subquery mein inner query pehle chalti hai, phir outer query uska result use karti hai.
- Subqueries ko **inner queries** ya **nested queries** bhi kehte hain.

### Is note ka sample data

`employees`

| emp_id | name  | dept_id | salary | manager_id | hire_date  |
|--------|-------|---------|--------|------------|------------|
| 1      | Asha  | 1       | 90000  | NULL       | 2018-01-10 |
| 2      | Ravi  | 1       | 60000  | 1          | 2019-03-15 |
| 3      | Neha  | 2       | 75000  | 1          | 2020-07-01 |
| 4      | Karan | 2       | 50000  | 3          | 2021-02-20 |
| 5      | Priya | 3       | 65000  | 1          | 2021-06-11 |
| 6      | Arjun | 3       | 65000  | 5          | 2022-09-05 |

`departments`

| dept_id | dept_name   |
|---------|-------------|
| 1       | Engineering |
| 2       | Sales       |
| 3       | HR          |
| 4       | Marketing   |

Poori company ki average salary 405000 / 6 = 67500 hai.

## Subquery kahan-kahan aa sakti hai?

| Jagah | Kya return karti hai | Example use |
|---|---|---|
| `WHERE` | ek value ya list | computed value se rows filter karna |
| `SELECT` list | exactly ek value (scalar) | computed column dikhana |
| `FROM` (derived table) | poori table | pehle aggregate, phir filter/join |
| `HAVING` | ek value | computed value se groups filter karna |

### 1. WHERE mein subquery

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

| name | salary |
|------|--------|
| Asha | 90000  |
| Neha | 75000  |

### 2. SELECT mein subquery (scalar subquery)

```sql
SELECT name,
       salary,
       (SELECT AVG(salary) FROM employees) AS company_avg
FROM employees
WHERE dept_id = 1;
```

| name | salary | company_avg |
|------|--------|-------------|
| Asha | 90000  | 67500.0000  |
| Ravi | 60000  | 67500.0000  |

### 3. FROM mein subquery (derived table)

`FROM` wali subquery ek temporary result set banati hai jise **derived table** kehte hain. MySQL mein iska **alias dena zaroori** hai.

```sql
SELECT d.dept_id, d.avg_sal
FROM (
    SELECT dept_id, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY dept_id
) AS d
WHERE d.avg_sal > 63000;
```

| dept_id | avg_sal    |
|---------|------------|
| 1       | 75000.0000 |
| 3       | 65000.0000 |

### 4. HAVING mein subquery

```sql
SELECT dept_id, AVG(salary) AS avg_sal
FROM employees
GROUP BY dept_id
HAVING AVG(salary) > (SELECT AVG(salary) FROM employees);
```

| dept_id | avg_sal    |
|---------|------------|
| 1       | 75000.0000 |

> **Note:** `WHERE` mein aggregate directly use nahi kar sakte (`WHERE salary > AVG(salary)` error dega). Aggregate ko subquery mein wrap karo, problem solve. Dekho [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md).

## Subqueries ke types

| Type | Return karti hai | Operators |
|---|---|---|
| Scalar / single-row | 1 row, 1 column | `=`, `>`, `<`, `>=`, `<=`, `<>` |
| Multi-row | kai rows, 1 column | `IN`, `NOT IN`, `ANY`, `SOME`, `ALL` |
| Multi-column (row) | 1+ rows, kai columns | `(a, b) = (...)`, `(a, b) IN (...)` |
| Table subquery | poori table | `FROM` mein derived table ki tarah |
| Correlated | outer row par depend | dekho [Correlated subqueries](02-correlated-subqueries.md) |

### Scalar (single-row) subquery

Isko exactly ek value return karni chahiye. Ek se zyada row aayi to `ERROR 1242 (21000): Subquery returns more than 1 row` milega.

```sql
SELECT name FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);
```

| name |
|------|
| Asha |

### IN ke saath multi-row subquery

```sql
SELECT name
FROM employees
WHERE dept_id IN (SELECT dept_id FROM departments
                  WHERE dept_name IN ('Engineering', 'HR'));
```

| name  |
|-------|
| Asha  |
| Ravi  |
| Priya |
| Arjun |

### ANY aur ALL

- `> ANY (list)` matlab list ki **kam se kam ek** value se bada, yaani minimum se bada.
- `> ALL (list)` matlab list ki **har** value se bada, yaani maximum se bada.
- `= ANY` same hai `IN` ke; `<> ALL` same hai `NOT IN` ke.

Sales (dept 2) ki salaries 75000 aur 50000 hain.

```sql
SELECT name, salary FROM employees
WHERE dept_id <> 2
  AND salary > ANY (SELECT salary FROM employees WHERE dept_id = 2);
```

| name  | salary |
|-------|--------|
| Asha  | 90000  |
| Ravi  | 60000  |
| Priya | 65000  |
| Arjun | 65000  |

```sql
SELECT name, salary FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 2);
```

| name | salary |
|------|--------|
| Asha | 90000  |

### Multi-column (row) subquery

Ek saath do columns compare karo. Har department ka highest-paid employee:

```sql
SELECT name, dept_id, salary
FROM employees
WHERE (dept_id, salary) IN (SELECT dept_id, MAX(salary)
                            FROM employees
                            GROUP BY dept_id);
```

| name  | dept_id | salary |
|-------|---------|--------|
| Asha  | 1       | 90000  |
| Neha  | 2       | 75000  |
| Priya | 3       | 65000  |
| Arjun | 3       | 65000  |

### Nested subqueries

Subquery ke andar bhi subquery ho sakti hai. Second highest salary kaun kamata hai?

```sql
SELECT name, salary
FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees
                WHERE salary < (SELECT MAX(salary) FROM employees));
```

| name | salary |
|------|--------|
| Neha | 75000  |

Nested query ko andar se bahar ki taraf padho: max = 90000, phir 90000 se neeche ka max = 75000, phir 75000 kaun kamata hai.

## EXISTS aur NOT EXISTS

`EXISTS` TRUE return karta hai jaise hi subquery ko **kam se kam ek row** mil jaaye. Kaun se columns select kiye usse fark nahi padta, isliye `SELECT 1` common hai.

Woh departments jinme kam se kam ek employee hai:

```sql
SELECT dept_name
FROM departments d
WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
```

| dept_name   |
|-------------|
| Engineering |
| Sales       |
| HR          |

Woh departments jinme koi employee nahi:

```sql
SELECT dept_name
FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
```

| dept_name |
|-----------|
| Marketing |

> **Tip:** Jab subquery column mein NULL aa sakta ho, to `NOT IN` ki jagah `NOT EXISTS` use karo. List mein ek bhi NULL hua to `x NOT IN (...)` kabhi TRUE nahi hota aur zero rows aati hain.

| | IN | EXISTS |
|---|---|---|
| Check karta hai | value list mein hai ya nahi | kam se kam ek row hai ya nahi |
| Subquery mein NULL | `NOT IN` toot jaata hai | `NOT EXISTS` safe hai |
| Jaldi rukta hai | poori list banata hai | pehle match par ruk jaata hai |
| Typical form | non-correlated | correlated |

## Subquery vs JOIN

Kai subqueries ko [JOIN](../06_Joins_and_Set_Operations/01-joins-overview.md) mein rewrite kar sakte hain. Wahi "Engineering ya HR ke employees" join se:

```sql
SELECT e.name
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
WHERE d.dept_name IN ('Engineering', 'HR');
```

| name  |
|-------|
| Asha  |
| Ravi  |
| Priya |
| Arjun |

| Point | Subquery | JOIN |
|---|---|---|
| Readability | sawaal jaisa padhta hai, step by step | tables combine karne ke liye compact |
| Dono tables ke columns | nahi (sirf outer table ke) | haan |
| Performance | MySQL 8 aksar `IN`/`EXISTS` ko semi-join bana deta hai; correlated slow ho sakti hai | indexes ke saath usually well optimised |
| Best for | aggregate comparison, existence check, "not in" | kai tables ka data dikhana |

**Kab kya use karein**

- Output mein dono tables ke columns chahiye? JOIN use karo.
- Aggregate (average, max) se compare karna hai? Subquery use karo.
- "Hai / nahi hai" relationship check karni hai? `EXISTS` / `NOT EXISTS` (ya LEFT JOIN ... IS NULL).
- Speed ka doubt hai? Dono likho aur `EXPLAIN` se compare karo (dekho [Indexes](../08_Database_Objects/02-indexes.md)).

## Common mistakes

- Kai rows return karne wali subquery ke saath `=` use karna (error 1242). `IN` use karo ya ek row return karwao.
- Derived table ka alias bhool jaana: `ERROR 1248: Every derived table must have its own alias`.
- Jab subquery NULL return kar sakti ho tab `NOT IN` use karna, jo chupchaap zero rows deta hai.
- Subquery ke andar `ORDER BY` lagake sochna ki outer result sorted aayega. Sorting outer query mein karo.
- Jahan simple JOIN zyada clear aur fast ho wahan subquery likhna.

## Interview questions

**Q1. Subquery kya hai?**
Ek query jo dusri query ke andar (SELECT, FROM, WHERE ya HAVING mein) nested hoti hai. Uska result outer query use karti hai.

**Q2. Scalar aur multi-row subquery mein kya fark hai?**
Scalar subquery ek value return karti hai aur `=`, `>` jaise operators ke saath chalti hai. Multi-row subquery list return karti hai aur `IN`, `ANY` ya `ALL` chahiye.

**Q3. `> ANY` aur `> ALL` mein kya fark hai?**
`> ANY` matlab list ki sabse chhoti value se bada; `> ALL` matlab sabse badi value se bada.

**Q4. IN vs EXISTS?**
`IN` value ko list se compare karta hai; `EXISTS` sirf check karta hai ki koi row aayi ya nahi aur pehle match par ruk jaata hai. `NOT EXISTS` NULL-safe hai, `NOT IN` nahi.

**Q5. Derived table kya hai?**
`FROM` clause mein likhi subquery jo temporary table ki tarah kaam karti hai. MySQL mein iska alias zaroori hai.

## Quick recap

- Subquery parentheses mein likhi query hai jo dusri query ke andar hoti hai.
- Ye `SELECT`, `FROM` (derived table), `WHERE` aur `HAVING` mein aa sakti hai.
- Scalar subquery ek value deti hai; multi-row ke liye `IN`, `ANY`, `ALL` chahiye.
- Row subquery ek saath kai columns compare karti hai: `(a, b) IN (...)`.
- `EXISTS` kam se kam ek row check karta hai; NULL possible ho to `NOT IN` ki jagah `NOT EXISTS` lo.
- Kai tables ke columns dikhane ho to JOIN, aggregate comparison aur existence check ke liye subquery.
