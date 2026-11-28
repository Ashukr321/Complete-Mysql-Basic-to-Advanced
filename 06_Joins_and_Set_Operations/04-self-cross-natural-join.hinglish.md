# SELF, CROSS aur NATURAL JOIN samjho

SELF JOIN ek table ko khud se jodta hai, CROSS JOIN har row ko har row se pair karta hai, aur NATURAL JOIN same naam wale columns par apne aap join karta hai.

## Ye teen joins special kyun hain

Zyada tar joins do alag tables ko ek key se connect karte hain, jaise [INNER JOIN](02-inner-join.md) aur [outer joins](03-outer-joins.md). Ye teen thode alag hain:

| Join | Real-life analogy | Kya karta hai |
|---|---|---|
| SELF JOIN | Office register jisme "reports to" column usi register ke kisi doosre person ko point karta hai | Ek hi table ki rows ko usi table ki doosri rows se compare karta hai |
| CROSS JOIN | Restaurant menu: har pizza size ko har crust ke saath combine karo | A ki har row B ki har row ke saath (Cartesian product) |
| NATURAL JOIN | Ek clerk jo do registers ko "jis column ki heading same hai" uspar match karta hai | Same naam wale saare columns par automatically join |

## Sample data

Hum [joins overview](01-joins-overview.md) wala running example use karenge.

**departments**

| dept_id | dept_name |
|---|---|
| 10 | HR |
| 20 | Engineering |
| 30 | Sales |
| 40 | Marketing |

**employees**

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

`manager_id` ek foreign key hai jo usi table ke `employees.emp_id` ko point karti hai.

## SELF JOIN

`SELF JOIN` naam ka koi keyword nahi hai. Aap normal join likhte ho aur **same table ko do baar, do alag aliases ke saath** use karte ho. Aise socho ki register ki photocopy kar li: ek copy "employee" hai, doosri copy "manager".

### Employee aur manager ka naam

```sql
-- e = employee wali copy, m = manager wali copy
SELECT e.name AS employee, m.name AS manager
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;
```

| employee | manager |
|---|---|
| Priya | Aarav |
| Rohan | Aarav |
| Sneha | Aarav |
| Vikram | Rohan |
| Neha | Aarav |

Aarav missing hai kyunki uska `manager_id` NULL hai, isliye INNER JOIN ko match nahi mila. Top boss ko rakhna hai to LEFT JOIN use karo.

```sql
-- jin employees ka koi manager nahi, unhe bhi rakho
SELECT e.name AS employee, COALESCE(m.name, 'No manager') AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id
ORDER BY e.emp_id;
```

| employee | manager |
|---|---|
| Aarav | No manager |
| Priya | Aarav |
| Rohan | Aarav |
| Sneha | Aarav |
| Vikram | Rohan |
| Neha | Aarav |

### Jo employees apne manager se zyada kamate hain

Ye ek classic interview question hai.

```sql
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary > m.salary;
```

| employee | salary | manager | manager_salary |
|---|---|---|---|
| Vikram | 55000 | Rohan | 50000 |

### Har manager ko kitne log report karte hain

```sql
SELECT m.name AS manager, COUNT(*) AS direct_reports
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
GROUP BY m.emp_id, m.name
ORDER BY direct_reports DESC;
```

| manager | direct_reports |
|---|---|
| Aarav | 4 |
| Rohan | 1 |

> **Tip:** Self join ka use same table ki rows compare karne ke liye bhi hota hai, jaise "same department ke employees ke pairs": `ON a.dept_id = b.dept_id AND a.emp_id < b.emp_id`. `<` lagane se row khud se pair nahi hoti aur (A,B) aur (B,A) jaise duplicate pairs nahi aate.

```sql
SELECT a.name AS emp1, b.name AS emp2, a.dept_id
FROM employees a
JOIN employees b ON a.dept_id = b.dept_id AND a.emp_id < b.emp_id;
```

| emp1 | emp2 | dept_id |
|---|---|---|
| Aarav | Priya | 20 |
| Rohan | Vikram | 30 |

> **Note:** Deep hierarchy (manager ka manager ka manager...) ke liye self join har join mein sirf ek level jaata hai. Uske liye recursive CTE use karo, dekho [Common table expressions](../07_Subqueries_and_CTEs/03-common-table-expressions.md).

## CROSS JOIN

CROSS JOIN **Cartesian product** return karta hai: pehli table ki har row doosri table ki har row ke saath. Agar A mein m rows aur B mein n rows hain, to result mein m x n rows hongi. Isme koi `ON` condition nahi hoti.

Chhota example: ek T-shirt shop jisme sizes aur colours hain.

**sizes**: S, M, L  **colors**: Red, Blue

```sql
CREATE TABLE sizes  (size VARCHAR(5));
CREATE TABLE colors (color VARCHAR(10));
INSERT INTO sizes  VALUES ('S'), ('M'), ('L');
INSERT INTO colors VALUES ('Red'), ('Blue');

SELECT s.size, c.color
FROM sizes s
CROSS JOIN colors c
ORDER BY s.size, c.color;
```

| size | color |
|---|---|
| L | Blue |
| L | Red |
| M | Blue |
| M | Red |
| S | Blue |
| S | Red |

3 sizes x 2 colours = 6 product variants.

```sql
-- 6 employees x 4 departments
SELECT COUNT(*) AS total_rows
FROM employees CROSS JOIN departments;
```

| total_rows |
|---|
| 24 |

### MySQL mein cross join likhne ke tareeke

| Syntax | Result |
|---|---|
| `FROM a CROSS JOIN b` | Cartesian product (sabse clear) |
| `FROM a, b` (bina WHERE) | Cartesian product (purana comma style) |
| `FROM a JOIN b` (bina ON) | MySQL mein bina `ON` ka `JOIN` CROSS JOIN jaisa behave karta hai |

### Real use cases

- Saare combinations banana: sizes x colours, dates x stores, students x subjects.
- Calendar/report grid banana, phir actual data ko LEFT JOIN karna taaki missing days 0 dikhayein.
- Jaldi se test data generate karna.

> **Note:** Do badi tables par CROSS JOIN bahut tezi se phat jaata hai: 10,000 x 10,000 = 10 crore rows. Zyada tar "galti se" bane cross joins comma-style join mein join condition bhoolne se aate hain.

## NATURAL JOIN

NATURAL JOIN do tables ko **un saare columns par join karta hai jinka naam dono mein same hai**, bina `ON` ya `USING` likhe. Common column output mein sirf ek baar aata hai.

```sql
SELECT emp_id, name, dept_id, dept_name
FROM employees
NATURAL JOIN departments
ORDER BY emp_id;
```

| emp_id | name | dept_id | dept_name |
|---|---|---|---|
| 1 | Aarav | 20 | Engineering |
| 2 | Priya | 20 | Engineering |
| 3 | Rohan | 30 | Sales |
| 4 | Sneha | 10 | HR |
| 5 | Vikram | 30 | Sales |

Yahan sirf `dept_id` common column hai, isliye ye `INNER JOIN departments USING (dept_id)` ke barabar hai. Neha (koi dept nahi) aur Marketing (koi employee nahi) drop ho gaye, bilkul inner join ki tarah. MySQL `NATURAL LEFT JOIN` aur `NATURAL RIGHT JOIN` bhi support karta hai.

### NATURAL JOIN risky kyun hai

Join condition column ke naam se decide hoti hai, aapse nahi. Maan lo kisi ne baad mein dono tables mein audit column `created_at` add kar diya, ya `departments` mein `name` column (department head ka naam) add kar diya:

```sql
ALTER TABLE departments ADD COLUMN name VARCHAR(50);

-- ab chupke se ON dept_id AND name par join hoga
SELECT * FROM employees NATURAL JOIN departments;
```

Wahi query ab `dept_id` **aur** `name` dono par match karegi, to 0 rows (ya galat rows) aayengi aur koi error nahi aayega. Jo code kal chal raha tha, aaj toot jaata hai.

> **Interview tip:** Bolo "Main production mein NATURAL JOIN avoid karta hoon kyunki join columns implicit hote hain aur schema change hone par badal sakte hain. Main explicit `ON` ya `USING` prefer karta hoon."

## Kab kaunsa use karein

| Situation | Use |
|---|---|
| Ek hi table ke andar hierarchy (employee/manager, category/parent category) | SELF JOIN |
| Same table ki rows compare karna (pairs, duplicates, previous record) | SELF JOIN |
| Do lists ke saare combinations chahiye | CROSS JOIN |
| Reports mein gaps bharne ke liye grid banana | CROSS JOIN + LEFT JOIN |
| Quick ad-hoc query jahan key names match karte hain aur dono schema pata hain | NATURAL JOIN (kabhi kabhi) |
| Production code | Explicit `INNER/LEFT JOIN ... ON` |

## Common mistakes

- Self join mein aliases bhool jaana: `FROM employees JOIN employees` se error 1066 "Not unique table/alias" aata hai.
- Employee-manager query mein INNER JOIN use karke top boss (manager_id NULL) ko kho dena.
- Pair queries mein `<` ki jagah `a.emp_id <> b.emp_id` likhna, jisse har pair do baar aata hai.
- `FROM a, b` likh kar WHERE condition bhool jaana, jisse bahut bada accidental cross join banta hai.
- Jab tables mein `name`, `status`, `created_at` jaise extra common columns hon, tab NATURAL JOIN par bharosa karna.

## Interview questions

**Q1. Self join kya hai? Kya SELF JOIN keyword hota hai?**
Ek table ka khud ke saath join, do aliases use karke. Koi keyword nahi hai; same table ko do baar INNER ya LEFT JOIN karte hain.

**Q2. Wo employees nikalo jo apne manager se zyada kamate hain.**
`SELECT e.name FROM employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary;`

**Q3. Table A mein 5 rows aur B mein 4 hain, A CROSS JOIN B kitni rows dega?**
5 x 4 = 20 rows.

**Q4. CROSS JOIN aur INNER JOIN mein kya farak hai?**
CROSS JOIN mein koi condition nahi hoti aur saare combinations aate hain. INNER JOIN sirf wo combinations rakhta hai jo ON condition satisfy karte hain (logically cross join ke baad filter).

**Q5. NATURAL JOIN kya hai aur ise kyun avoid karte hain?**
Ye same naam wale saare columns par automatically join karta hai. Avoid isliye karte hain kyunki baad mein same naam ka column add hone par join condition chupke se badal jaati hai.

## Quick recap

- SELF JOIN = same table do baar alag aliases ke saath; employee-manager hierarchy ke liye perfect.
- Bina parent wali rows (top boss) rakhne ke liye LEFT self join use karo.
- CROSS JOIN = Cartesian product, m x n rows, koi ON clause nahi.
- CROSS JOIN combinations aur report grids ke liye useful hai, badi tables par khatarnak.
- NATURAL JOIN same naam wale saare columns par join karta hai aur common column ek hi baar dikhata hai.
- Real code mein NATURAL JOIN ki jagah explicit `ON`/`USING` prefer karo.
