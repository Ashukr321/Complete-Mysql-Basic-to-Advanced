# MySQL me Aggregate Functions

Aggregate functions bahut saari rows ko ek summary value me badal dete hain. COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT aur NULL ka behaviour seekho.

## Aggregation kya hai aur kyun chahiye?

Socho ek school register hai jisme 60 students hain. Principal ko saari 60 rows nahi padhni. Wo poochti hain: "Kitne students hain? Class ka average kya hai? Sabse zyada marks kisne liye?" Har jawab **bahut saari rows se bana ek number** hai. Isi ko aggregation kehte hain.

SQL me ek **aggregate function** rows ka ek set leta hai (poori table, ya rows ka ek group) aur ek single value return karta hai.

| Function | Kya return karta hai | Kis pe kaam karta hai |
|---|---|---|
| `COUNT()` | rows / non-NULL values ki ginti | koi bhi type |
| `SUM()` | total | numbers |
| `AVG()` | average (mean) | numbers |
| `MIN()` | sabse chhoti value | numbers, text, dates |
| `MAX()` | sabse badi value | numbers, text, dates |
| `GROUP_CONCAT()` | values ko jod kar ek string | koi bhi type |

`GROUP BY` ke bina poori table ek hi group hoti hai, isliye **ek row** milti hai. `GROUP BY` ke saath har group ki ek row milti hai — dekho [GROUP BY and HAVING](02-group-by-and-having.md).

## Sample data

In notes me hum same `employees` table use karenge.

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE
);

INSERT INTO employees VALUES
(1, 'Aarav',  20, 90000, NULL, '2019-04-10'),
(2, 'Priya',  20, 75000, 1,    '2020-06-15'),
(3, 'Rohan',  30, 50000, 1,    '2021-01-20'),
(4, 'Sneha',  10, 45000, 1,    '2022-03-01'),
(5, 'Vikram', 30, 55000, 3,    '2021-08-11'),
(6, 'Neha',   NULL, 40000, 1,  '2023-02-14');
```

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

Dhyan do: Neha ka koi department nahi hai (`dept_id` NULL hai) aur Aarav ka koi manager nahi hai.

## COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)

Interviews me aggregate ka sabse zyada poocha jaane wala sawaal yahi hai.

- `COUNT(*)` **rows** ginta hai, NULL wali bhi.
- `COUNT(col)` sirf wo rows ginta hai jahan `col` **NULL nahi** hai.
- `COUNT(DISTINCT col)` `col` ki **unique non-NULL** values ginta hai.

```sql
SELECT COUNT(*)                AS total_rows,
       COUNT(dept_id)          AS with_dept,
       COUNT(DISTINCT dept_id) AS unique_depts,
       COUNT(manager_id)       AS with_manager,
       COUNT(DISTINCT manager_id) AS unique_managers
FROM employees;
```

| total_rows | with_dept | unique_depts | with_manager | unique_managers |
|---|---|---|---|---|
| 6 | 5 | 3 | 5 | 2 |

- `COUNT(dept_id)` 5 hai kyunki Neha ka NULL skip ho gaya.
- `COUNT(DISTINCT dept_id)` 3 hai: values 10, 20, 30.
- `COUNT(DISTINCT manager_id)` 2 hai: values 1 aur 3.

> **Tip:** MySQL me `COUNT(1)` aur `COUNT(*)` ek hi cheez hain. Koi bhi fast nahi hai. `COUNT(*)` use karo kyunki wo zyada clear hai.

## SUM, AVG, MIN, MAX

```sql
SELECT SUM(salary)            AS total_salary,
       AVG(salary)            AS avg_salary,
       ROUND(AVG(salary), 2)  AS avg_rounded,
       MIN(salary)            AS lowest,
       MAX(salary)            AS highest
FROM employees;
```

| total_salary | avg_salary | avg_rounded | lowest | highest |
|---|---|---|---|---|
| 355000 | 59166.6667 | 59166.67 | 40000 | 90000 |

`MIN` aur `MAX` text aur dates pe bhi kaam karte hain:

```sql
SELECT MIN(hire_date) AS first_hire,
       MAX(hire_date) AS latest_hire,
       MIN(name)      AS first_alphabetically
FROM employees;
```

| first_hire | latest_hire | first_alphabetically |
|---|---|---|
| 2019-04-10 | 2023-02-14 | Aarav |

Aggregate karne se pehle `WHERE` se filter bhi kar sakte ho:

```sql
-- Engineering department (dept 20) ki total salary
SELECT SUM(salary) AS eng_total, COUNT(*) AS eng_people
FROM employees
WHERE dept_id = 20;
```

| eng_total | eng_people |
|---|---|
| 165000 | 2 |

## Aggregate functions NULL ko kaise treat karte hain

Rule: **`COUNT(*)` ko chhod kar har aggregate NULL values ko ignore karta hai.** NULL matlab "unknown", isliye na wo add hota hai, na average me aata hai, na compare hota hai.

Ek chhoti `students` table se ye clear ho jaata hai:

| student_id | name | marks |
|---|---|---|
| 1 | Amit | 80 |
| 2 | Bhavna | NULL |
| 3 | Chirag | 60 |

```sql
SELECT COUNT(*)                 AS all_rows,
       COUNT(marks)             AS marked,
       SUM(marks)               AS total,
       AVG(marks)               AS avg_ignoring_null,
       AVG(COALESCE(marks, 0))  AS avg_null_as_zero
FROM students;
```

| all_rows | marked | total | avg_ignoring_null | avg_null_as_zero |
|---|---|---|---|---|
| 3 | 2 | 140 | 70.0000 | 46.6667 |

`AVG(marks)` = 140 / 2 = 70 hai, 140 / 3 **nahi**. Agar Bhavna absent thi aur use 0 maanna hai, to pehle NULL ko `COALESCE` ya `IFNULL` se badlo (dekho [NULL handling](../03_Querying_Data/05-null-handling.md)).

### Zero rows pe aggregates

```sql
-- Marketing (dept 40) me koi employee nahi hai
SELECT COUNT(*) AS cnt, SUM(salary) AS total, MAX(salary) AS top
FROM employees
WHERE dept_id = 40;
```

| cnt | total | top |
|---|---|---|
| 0 | NULL | NULL |

Empty set pe `COUNT` 0 deta hai, lekin `SUM`, `AVG`, `MIN`, `MAX` **NULL** dete hain. Agar app ko 0 chahiye to `COALESCE(SUM(salary), 0)` use karo.

> **Interview tip:** "Koi row match na ho to SUM kya return karta hai?" Jawab: NULL, 0 nahi. Sirf COUNT 0 return karta hai.

## GROUP_CONCAT: values ko ek string me jodo

`GROUP_CONCAT` MySQL ka aggregate hai jo ek group ki values ko comma-separated string me jod deta hai. "Har department ke saare employees ek cell me dikhao" jaisi reports ke liye bahut kaam ka hai.

```sql
SELECT dept_id,
       GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS team
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | team |
|---|---|
| NULL | Neha |
| 10 | Sneha |
| 20 | Aarav, Priya |
| 30 | Rohan, Vikram |

Kaam ke options:

| Option | Matlab |
|---|---|
| `DISTINCT` | duplicate values hatao: `GROUP_CONCAT(DISTINCT city)` |
| `ORDER BY` | string ke andar order |
| `SEPARATOR` | delimiter, default `,` hai |

> **Note:** Result `group_concat_max_len` (default 1024 bytes) pe bina error ke kat jaata hai, sirf warning aati hai. Lambi list ke liye `SET SESSION group_concat_max_len = 100000;` chalao.

## Dusre aggregates ke andar DISTINCT

`SUM(DISTINCT col)` aur `AVG(DISTINCT col)` pehle duplicates hatate hain, phir aggregate karte hain. Example: agar salaries 50000, 50000, 60000 hon, to `SUM(salary)` = 160000 lekin `SUM(DISTINCT salary)` = 110000. Isse kam aur soch samajh kar use karo — aksar ye duplicate-row bug ko chhupa deta hai.

## Aggregates kahan use kar sakte hain?

| Clause | Aggregate allowed? |
|---|---|
| `SELECT` | Haan |
| `HAVING` | Haan |
| `ORDER BY` | Haan |
| `WHERE` | **Nahi** — WHERE grouping se pehle chalta hai |

```sql
SELECT name FROM employees WHERE salary > AVG(salary);
-- ERROR 1111 (HY000): Invalid use of group function
```

Isse subquery se fix karo (dekho [subqueries](../07_Subqueries_and_CTEs/01-subqueries.md)):

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

| name | salary |
|---|---|
| Aarav | 90000 |
| Priya | 75000 |

## Common mistakes

- Rows ginni thi lekin `COUNT(col)` use kar liya — NULLs chupchap gayab ho jaate hain.
- Ye sochna ki `AVG` NULL ko 0 maanega. Wo NULL skip karta hai; zarurat ho to `AVG(COALESCE(col, 0))` use karo.
- Ye sochna ki kuch match na ho to `SUM` 0 dega — wo NULL deta hai.
- `WHERE` me aggregate likhna (error 1111). `HAVING` ya subquery use karo.
- Bina `GROUP BY` ke aggregate ke saath plain column likhna, jaise `SELECT name, MAX(salary)` — ye `ONLY_FULL_GROUP_BY` me fail hota hai aur top earner ka naam bhi **nahi** deta.
- `group_concat_max_len` limit bhool jaana aur kati hui list paana.

## Interview questions

**Q1. COUNT(*), COUNT(col) aur COUNT(DISTINCT col) me kya fark hai?**
COUNT(*) saari rows ginta hai; COUNT(col) col ki non-NULL values ginta hai; COUNT(DISTINCT col) unique non-NULL values ginta hai.

**Q2. Kya aggregate functions NULL ko consider karte hain?**
Nahi. COUNT(*) ko chhod kar saare aggregates NULL ignore karte hain; COUNT(*) rows ginta hai.

**Q3. Kya COUNT(1), COUNT(*) se fast hai?**
Nahi. MySQL dono ko same treat karta hai. COUNT(*) prefer karo.

**Q4. Empty table pe SUM aur COUNT kya return karte hain?**
COUNT 0 return karta hai; SUM (aur AVG, MIN, MAX) NULL return karte hain.

**Q5. WHERE me aggregate kyun use nahi kar sakte?**
WHERE groups banne se pehle single rows filter karta hai, us waqt aggregate value exist hi nahi karti. HAVING ya subquery use karo.

**Q6. Ek department ke saare naam ek row me kaise dikhayein?**
`GROUP BY dept_id` ke saath `GROUP_CONCAT(name ORDER BY name SEPARATOR ', ')` use karo.

## Quick recap

- Aggregates bahut rows ko ek value me collapse karte hain: COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT.
- `COUNT(*)` rows ginta hai; `COUNT(col)` NULLs skip karta hai; `COUNT(DISTINCT col)` unique values ginta hai.
- `COUNT(*)` ke alawa saare aggregates NULL ignore karte hain; `AVG` sirf non-NULL count se divide karta hai.
- Zero rows pe COUNT 0 deta hai, baaki NULL dete hain.
- `MIN`/`MAX` numbers, text aur dates pe kaam karte hain.
- Aggregates SELECT, HAVING, ORDER BY me allowed hain — WHERE me kabhi nahi.
- `GROUP_CONCAT` list wali string banata hai; `group_concat_max_len` ka dhyan rakho.
