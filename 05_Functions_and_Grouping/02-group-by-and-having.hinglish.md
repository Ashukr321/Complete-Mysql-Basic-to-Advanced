# MySQL me GROUP BY aur HAVING

GROUP BY rows ko groups me baant-ta hai taaki aggregates har group pe chalein, aur HAVING un groups ko filter karta hai. ONLY_FULL_GROUP_BY aur WITH ROLLUP bhi.

## GROUP BY kya hai aur kyun use karte hain?

Flipkart ki sales team socho. Manager ko ek grand total nahi chahiye; use **har city ki total sales** chahiye. Tum saari order slips uthaate ho, city ke hisaab se dher (piles) banaate ho, phir har dher ko jodte ho. Dher banana `GROUP BY` hai; har dher ko jodna [aggregate function](01-aggregate-functions.md) hai.

- `GROUP BY col` same `col` value wali saari rows ko ek group me daal deta hai.
- Phir `SELECT` ka har aggregate **har group ke liye ek baar** calculate hota hai.
- Result me **har group ki ek row** aati hai.

## Sample data

In notes me same tables:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

`departments`: (10, HR), (20, Engineering), (30, Sales), (40, Marketing).

## Ek column pe GROUP BY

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

Dhyan dene wali baatein:

- Saari NULL values milkar **apna ek group** banati hain (Neha).
- Marketing (40) nahi dikhta — `employees` me uski koi row hi nahi hai. Zero-employee departments dikhane ke liye [LEFT JOIN](../06_Joins_and_Set_Operations/03-outer-joins.md) chahiye.
- MySQL 8 `GROUP BY` output ko automatically sort **nahi** karta. Order zaruri ho to hamesha `ORDER BY` lagao.

[INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) se department names dikhana:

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

## Kai columns pe GROUP BY

Do columns ho to har **unique combination** ek group hota hai.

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

Rohan aur Vikram dono (30, 2021) hain, isliye ek hi group me aaye. `YEAR(hire_date)` jaise expressions pe bhi group kar sakte ho.

## HAVING: groups ko filter karo

`WHERE` rows filter karta hai. `HAVING` **groups** filter karta hai, aggregation ke baad, isliye wo aggregates use kar sakta hai.

```sql
-- kam se kam 2 employees wale departments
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

### WHERE aur HAVING ek saath

```sql
-- 2020 ke baad hire hue logon me se, kis department me 2+ hain?
SELECT dept_id, COUNT(*) AS recent_hires
FROM employees
WHERE hire_date >= '2020-01-01'   -- row filter: Aarav hat gaya
GROUP BY dept_id
HAVING COUNT(*) >= 2               -- group filter
ORDER BY dept_id;
```

| dept_id | recent_hires |
|---|---|
| 30 | 2 |

Engineering bahar ho gaya: `WHERE` ne Aarav ko hataya, to wahan sirf Priya bachi.

> **Tip:** MySQL HAVING me SELECT alias use karne deta hai, jaise `HAVING headcount >= 2`. Ye MySQL ka extension hai; standard SQL poora expression maangta hai.

## WHERE vs HAVING

| Point | WHERE | HAVING |
|---|---|---|
| Filter karta hai | individual rows | groups |
| Kab chalta hai | GROUP BY se pehle | GROUP BY ke baad |
| Aggregates allowed? | Nahi (error 1111) | Haan |
| GROUP BY ke bina chalega? | Haan | Haan (poori table ek group), lekin rare |
| Performance | indexes use kar sakta hai, kaam jaldi kam karta hai | already grouped data pe chalta hai |
| Example | `WHERE salary > 50000` | `HAVING AVG(salary) > 50000` |

> **Interview tip:** Agar condition ko aggregate ki zarurat nahi hai, to use `WHERE` me daalo, `HAVING` me nahi. Jaldi filter karoge to group karne ke liye kam rows bachengi.

## Logical execution order

Query tum ek order me likhte ho, lekin MySQL logically use dusre order me process karta hai:

| Step | Clause | Kya hota hai |
|---|---|---|
| 1 | `FROM` / `JOIN ... ON` | rows ka working set banta hai |
| 2 | `WHERE` | rows hatati hain |
| 3 | `GROUP BY` | groups bante hain |
| 4 | `HAVING` | groups hatate hain |
| 5 | `SELECT` | columns aur aliases compute hote hain |
| 6 | `DISTINCT` | duplicate result rows hatati hain |
| 7 | `ORDER BY` | sort |
| 8 | `LIMIT` / `OFFSET` | result kaata jaata hai |

Ye order zyada tar errors samjha deta hai: `WHERE` me aggregate nahi chala sakte (groups abhi bane hi nahi), lekin `ORDER BY` me SELECT alias chala sakte ho (SELECT pehle hi chal chuka).

## ONLY_FULL_GROUP_BY aur error 1055

MySQL 8 me `ONLY_FULL_GROUP_BY` default se ON hota hai. Rule: `SELECT`, `HAVING` ya `ORDER BY` ka har column ya to

1. `GROUP BY` me ho, ya
2. kisi aggregate ke andar ho, ya
3. GROUP BY columns pe functionally dependent ho (jaise tumne primary key pe group kiya).

"Har department ka top earner" nikalne ki ek classic galat koshish:

```sql
SELECT dept_id, name, MAX(salary)
FROM employees
GROUP BY dept_id;
-- ERROR 1055 (42000): Expression #2 of SELECT list is not in GROUP BY clause
-- and contains nonaggregated column 'company.employees.name' which is not
-- functionally dependent on columns in GROUP BY clause; this is incompatible
-- with sql_mode=only_full_group_by
```

Kyun? Ek department me do naam hain; MySQL ko nahi pata tumhe kaunsa chahiye. Purane MySQL (5.6) me wo chupchap koi bhi naam utha leta tha — aksar galat wala.

### Fixes

| Fix | Kab use karein |
|---|---|
| Column ko `GROUP BY` me add karo | tumhe sach me chhote groups chahiye |
| Aggregate me wrap karo (`MIN(name)`, `GROUP_CONCAT(name)`) | koi bhi value / list chalegi |
| `ANY_VALUE(name)` | tumhe pata hai group me saari values same hain |
| Primary key pe group karo | phir us table ke baaki columns allowed hain |
| Join back / window function | tumhe wo row chahiye jisme max hai |

Har department ka top earner nikalne ka sahi tareeka:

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

Neha missing hai kyunki join me `NULL = NULL` true nahi hota. Ek saaf modern option `ROW_NUMBER()` hai — dekho [window functions](../07_Subqueries_and_CTEs/04-window-functions.md).

> **Note:** `sql_mode` se `ONLY_FULL_GROUP_BY` band karne se error chala jaata hai lekin results unpredictable ho jaate hain. Query theek karo.

## WITH ROLLUP: subtotals aur grand total

`WITH ROLLUP` extra summary rows jodta hai: har upar wale level ka subtotal aur ek grand total. Summary row me rolled-up column NULL dikhata hai; un rows pe `GROUPING(col)` 1 return karta hai taaki tum unhe label kar sako.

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

Total 315000 hai (355000 nahi) kyunki inner join ne Neha ko hata diya.

Do GROUP BY columns ke saath, `GROUP BY a, b WITH ROLLUP` har (a, b) ki rows, har `a` ka subtotal, aur ek grand total deta hai.

> **Note:** `GROUPING()` aur `WITH ROLLUP` ke saath `ORDER BY` ke liye MySQL 8.0.12 ya usse naya chahiye.

## Common mistakes

- Aisa column select karna jo na grouped hai na aggregated → error 1055.
- Row conditions ke liye `HAVING` use karna, jaise `HAVING dept_id = 20` — chalta hai, lekin ye `WHERE` me hona chahiye.
- `WHERE` me aggregates daalna → error 1111.
- Ye sochna ki groups sorted aayenge — MySQL 8 me explicit `ORDER BY` chahiye.
- Bhool jaana ki NULLs apna alag group banate hain (aur ROLLUP ki total row bhi NULL hoti hai — `GROUPING()` use karo).
- Ye umeed karna ki zero rows wale groups (Marketing) dikhenge — `departments` se LEFT JOIN karo.

## Interview questions

**Q1. WHERE aur HAVING me kya fark hai?**
WHERE grouping se pehle rows filter karta hai aur aggregates use nahi kar sakta; HAVING grouping ke baad groups filter karta hai aur aggregates use kar sakta hai.

**Q2. SELECT query ka logical order kya hai?**
FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.

**Q3. Error 1055 kyun aata hai aur kaise fix karein?**
ONLY_FULL_GROUP_BY: koi selected column na grouped hai na aggregated. Use GROUP BY me daalo, aggregate karo, ANY_VALUE use karo, ya join/window function se rewrite karo.

**Q4. Kya GROUP BY ke bina HAVING use kar sakte hain?**
Haan; poori table ek group ban jaati hai, jaise `SELECT COUNT(*) FROM employees HAVING COUNT(*) > 5`.

**Q5. GROUP BY me NULLs kaise handle hote hain?**
Saare NULLs ek hi group me jaate hain.

**Q6. WITH ROLLUP kya karta hai?**
Subtotal aur grand-total rows jodta hai; GROUPING() batata hai kaunsi rows super-aggregate hain.

## Quick recap

- `GROUP BY` har unique value (ya combination) ka ek group banata hai; aggregates har group pe chalte hain.
- `HAVING` groups filter karta hai; `WHERE` rows — jab aggregate ki zarurat na ho to WHERE use karo.
- Order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
- `ONLY_FULL_GROUP_BY` me har selected column grouped, aggregated ya functionally dependent hona chahiye.
- NULLs ek group banate hain; MySQL 8 groups ko tab tak sort nahi karta jab tak ORDER BY na ho.
- `WITH ROLLUP` subtotals/grand total jodta hai; unhe `GROUPING()` se label karo.
