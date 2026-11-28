# ORDER BY, LIMIT aur OFFSET samjho

ORDER BY result ko sort karta hai aur LIMIT/OFFSET sirf ek hissa return karte hain. Multi-column sorting, top-N queries aur keyset (seek) se fast pagination seekho.

## Sorting aur limiting kyun zaroori hai

Flipkart par aap "Price: High to Low" click karte ho aur ek page par 24 products dikhte hain. Do cheezein hoti hain: list **sort** hoti hai (`ORDER BY`) aur sirf ek **page** dikhta hai (`LIMIT` / `OFFSET`).

> **Note:** `ORDER BY` ke bina SQL koi bhi order **guarantee nahi** karta. Rows aksar primary key order mein aati hain, lekin is par kabhi bharosa mat karo.

Hamara `employees` table:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## ORDER BY basics

`ASC` (ascending, default) ya `DESC` (descending).

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC;
```

| name | salary |
|---|---|
| Sneha | 90000.00 |
| Priya | 75000.00 |
| Amit | 60000.00 |
| Neha | 55000.00 |
| Rahul | 50000.00 |
| Vikram | 45000.00 |

## Multiple columns se sorting

MySQL pehle column se sort karta hai; doosra column sirf pehle column ke ties todta hai, aur aage bhi aise hi. Har column ki apni direction hoti hai.

```sql
-- Department ascending, phir har department mein sabse zyada salary pehle
SELECT name, dept_id, salary
FROM employees
ORDER BY dept_id ASC, salary DESC;
```

| name | dept_id | salary |
|---|---|---|
| Neha | NULL | 55000.00 |
| Amit | 10 | 60000.00 |
| Rahul | 10 | 50000.00 |
| Priya | 20 | 75000.00 |
| Vikram | 20 | 45000.00 |
| Sneha | 30 | 90000.00 |

> **Note:** MySQL mein NULL ko sabse chhoti value maana jata hai: ASC mein **pehle** aur DESC mein **aakhir** mein aata hai. Ise kaise badlein, [NULL handling](05-null-handling.md) mein dekho.

> **Tip:** `ORDER BY dept_id, salary DESC` ka matlab dept_id ASC hai. `DESC` sirf apne just pehle wale column par lagta hai.

## Expression, alias ya function se ordering

```sql
-- Alias se (allowed hai, ORDER BY SELECT ke baad chalta hai)
SELECT name, salary * 12 AS yearly
FROM employees
ORDER BY yearly DESC
LIMIT 2;
```

| name | yearly |
|---|---|
| Sneha | 1080000.00 |
| Priya | 900000.00 |

```sql
-- Function se: chhote naam pehle, phir alphabetically
SELECT name
FROM employees
ORDER BY LENGTH(name), name;
```

| name |
|---|
| Amit |
| Neha |
| Priya |
| Rahul |
| Sneha |
| Vikram |

```sql
-- Custom order: HR (30) pehle, phir Engineering (10), phir Sales (20)
SELECT name, dept_id
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY FIELD(dept_id, 30, 10, 20), name;
```

| name | dept_id |
|---|---|
| Sneha | 30 |
| Amit | 10 |
| Rahul | 10 |
| Priya | 20 |
| Vikram | 20 |

`ORDER BY 2` (column position) bhi likh sakte ho, lekin avoid karo: koi SELECT list badle to ye chupchaap galat ho jata hai.

## LIMIT aur OFFSET

| Syntax | Matlab |
|---|---|
| `LIMIT n` | pehli n rows |
| `LIMIT n OFFSET m` | m rows skip karo, phir n do |
| `LIMIT m, n` | upar jaisa hi (dhyan do: offset pehle aata hai!) |

```sql
-- Top 3 kamane wale
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 3;
```

| name | salary |
|---|---|
| Sneha | 90000.00 |
| Priya | 75000.00 |
| Amit | 60000.00 |

```sql
-- 2 skip, 2 lo (LIMIT 2, 2 jaisa hi)
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 2 OFFSET 2;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Neha | 55000.00 |

## Top-N aur Nth-highest queries

Famous interview question: **second highest salary nikalo.**

```sql
-- DISTINCT ties handle karta hai (do logon ki top salary same ho)
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
```

| salary |
|---|
| 75000.00 |

Nth highest ke liye `OFFSET N-1`. Doosre tarike: subquery (`WHERE salary < (SELECT MAX(salary) ...)`) ya `DENSE_RANK()` ([Window functions](../07_Subqueries_and_CTEs/04-window-functions.md) dekho), jo **top-N per group** bhi solve karta hai, jaise har department ke top 2 earners.

> **Note:** MySQL `IN (subquery)` ke andar `LIMIT` allow nahi karta. Use derived table mein wrap karo ya window function use karo.

## Pagination: OFFSET vs keyset (seek)

### OFFSET pagination

Page `p`, har page par `size` rows: `LIMIT size OFFSET (p - 1) * size`.

```sql
-- Page 2, har page par 3 rows
SELECT emp_id, name FROM employees
ORDER BY emp_id
LIMIT 3 OFFSET 3;
```

| emp_id | name |
|---|---|
| 4 | Sneha |
| 5 | Vikram |
| 6 | Neha |

Simple hai, lekin do problems hain:

1. **Deep pages par slow:** `LIMIT 20 OFFSET 1000000` mein MySQL das lakh rows padhta hai aur phenk deta hai.
2. **Unstable:** user paging kar raha ho aur beech mein row insert/delete ho jaye, to rows shift ho jaati hain aur user ko duplicates dikhte hain ya rows miss hoti hain.

### Keyset (seek) pagination

User ne jo aakhri value dekhi use yaad rakho aur uske **baad** se continue karo. Index ho to MySQL seedha wahan jump karta hai.

```sql
-- Page 1
SELECT emp_id, name FROM employees
ORDER BY emp_id
LIMIT 3;
-- aakhri emp_id dekha = 3

-- Agla page: last key ke aage seek karo
SELECT emp_id, name FROM employees
WHERE emp_id > 3
ORDER BY emp_id
LIMIT 3;
```

| emp_id | name |
|---|---|
| 4 | Sneha |
| 5 | Vikram |
| 6 | Neha |

Non-unique column se sort kar rahe ho to ek unique tie-breaker add karo aur dono compare karo:

```sql
-- salary DESC, emp_id DESC se sorted; aakhri row: salary 60000, emp_id 1
SELECT emp_id, name, salary FROM employees
WHERE (salary, emp_id) < (60000, 1)
ORDER BY salary DESC, emp_id DESC
LIMIT 3;
```

| emp_id | name | salary |
|---|---|---|
| 6 | Neha | 55000.00 |
| 3 | Rahul | 50000.00 |
| 5 | Vikram | 45000.00 |

| | OFFSET pagination | Keyset pagination |
|---|---|---|
| Deep pages par speed | Slow hoti jaati hai (skipped rows scan) | Constant (index seek) |
| Page 57 par jump | Aasaan | Seedha possible nahi |
| Inserts ke dauran stable | Nahi | Haan |
| Best kiske liye | Admin tables, chhota data | Infinite scroll, feeds, APIs |

## Common mistakes

- `ORDER BY` ke bina fixed order expect karna.
- "Top N" ke liye bina ORDER BY ke LIMIT lagana (random N milte hain).
- Sirf non-unique column se sort karna, jisse pages overlap karte hain ya rows pages ke beech jump karti hain; primary key jaisa unique tie-breaker add karo.
- `LIMIT 5, 10` (offset 5, count 10) ko `LIMIT 5 OFFSET 10` samajh lena.
- Salaries repeat hon to Nth-highest query mein DISTINCT bhool jana.
- Bade tables par bahut bade OFFSET use karna.

## Interview questions

**Q1. Default sort order kya hai?**
ASC. MySQL mein NULLs ASC mein pehle aur DESC mein aakhir mein aate hain.

**Q2. 3rd highest salary kaise nikaloge?**
`SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 2;` ya `DENSE_RANK()` use karo.

**Q3. `LIMIT 10, 5` ka matlab?**
10 rows skip karo, agli 5 do. Ye `LIMIT 5 OFFSET 10` ke barabar hai.

**Q4. Bade offsets par OFFSET pagination slow kyun hai?**
MySQL ko page return karne se pehle saari skipped rows padhni padti hain. Keyset pagination index se seedha seek karta hai.

**Q5. Kya ORDER BY aisa column use kar sakta hai jo SELECT list mein nahi hai?**
Haan (jab tak query DISTINCT ya GROUP BY is tarah use na kare ki ambiguity ho).

## Quick recap

- `ORDER BY` nahi to order ki koi guarantee nahi.
- ORDER BY ke har column ki apni ASC/DESC hoti hai; default ASC.
- Aliases, expressions aur `FIELD()` jaise functions se sort kar sakte ho.
- `LIMIT n OFFSET m` = `LIMIT m, n`.
- Nth highest: `DISTINCT` + `ORDER BY ... DESC` + `LIMIT 1 OFFSET N-1`.
- OFFSET pagination simple hai lekin deep pages par slow aur unstable.
- Keyset pagination (`WHERE id > last_id`) fast aur stable hai.
