# SQL Joins ka Overview

JOIN do ya zyada tables ki rows ko ek related column ke through jodta hai. Is page par har join type ek nazar mein, aur saare 7 Venn diagrams ki MySQL queries hain.

![SQL joins cheat sheet](../sql%20join.jpg)

## Joins kyun chahiye

Ek school socho. Class register mein students ke saath class code likha hai, aur alag notice board par likha hai ki kaunsa teacher kaunsa class code sambhalta hai. "Rohan ka class teacher kaun hai?" jaanne ke liye aap dono dekhte ho aur class code match karte ho. Yahi matching JOIN hai.

Databases bhi aise hi kaam karte hain kyunki data **normalised** hota hai: har employee row mein "Engineering" repeat karne ki jagah, departments ek baar store karte hain aur `employees` mein sirf `dept_id` rakhte hain. Isse space bachta hai aur update anomalies nahi hoti (dekho [Normal forms](../09_Normalization/02-normal-forms.md)). Keemat ye hai: employee ke saath department ka naam dekhne ke liye [foreign key](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md) se tables ko wapas jodna padta hai.

## Sample tables

```sql
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  dept_name VARCHAR(50)
);

CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(50),
  dept_id    INT,
  salary     INT,
  manager_id INT,
  hire_date  DATE,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

INSERT INTO departments VALUES
(10,'HR'),(20,'Engineering'),(30,'Sales'),(40,'Marketing');

INSERT INTO employees VALUES
(1,'Aarav',20,90000,NULL,'2019-04-10'),
(2,'Priya',20,75000,1,'2020-06-15'),
(3,'Rohan',30,50000,1,'2021-01-20'),
(4,'Sneha',10,45000,1,'2022-03-01'),
(5,'Vikram',30,55000,3,'2021-08-11'),
(6,'Neha',NULL,40000,1,'2023-02-14');
```

**employees** (table A, left table)

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Aarav | 20 | 90000 | NULL | 2019-04-10 |
| 2 | Priya | 20 | 75000 | 1 | 2020-06-15 |
| 3 | Rohan | 30 | 50000 | 1 | 2021-01-20 |
| 4 | Sneha | 10 | 45000 | 1 | 2022-03-01 |
| 5 | Vikram | 30 | 55000 | 3 | 2021-08-11 |
| 6 | Neha | NULL | 40000 | 1 | 2023-02-14 |

**departments** (table B, right table)

| dept_id | dept_name |
|---|---|
| 10 | HR |
| 20 | Engineering |
| 30 | Sales |
| 40 | Marketing |

Do "edge" rows joins ko interesting banati hain:

- **Neha** ka koi department nahi hai (`dept_id` NULL hai) — wo sirf A mein hai.
- **Marketing** mein koi employee nahi hai — wo sirf B mein hai.

## Join ki anatomy

```sql
SELECT e.name, d.dept_name
FROM employees AS e
INNER JOIN departments AS d
  ON e.dept_id = d.dept_id;
```

- `FROM employees` **left** table (A) hai, `JOIN departments` **right** table (B) hai.
- `e` aur `d` table aliases hain, taaki `employees.name` ki jagah `e.name` likh sako.
- `ON` mein match condition hoti hai. Cheat sheet mein ye `A.KEY = B.KEY` likha hai; yahan KEY `dept_id` hai.

## 7 Venn diagrams, ek-ek karke

Har picture mein pink area wo hai jo query return karti hai.

### 1. Inner join (sirf overlap)

Wo rows jinka match **dono** tables mein hai.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |

Neha (dept nahi) aur Marketing (employees nahi) dono hat gaye. Details [INNER JOIN](02-inner-join.md) mein.

### 2. Left inclusive (poora A)

A ki har row, saath mein matching B data. Jahan B mein match nahi, wahan B ke columns NULL.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

### 3. Right inclusive (poora B)

B ki har row, saath mein matching A data.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY d.dept_id, e.emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 4 | Sneha | HR |
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 5 | Vikram | Sales |
| NULL | NULL | Marketing |

> **Tip:** `A RIGHT JOIN B` wahi rows deta hai jo `B LEFT JOIN A`. Zyaadatar teams readability ke liye sirf LEFT JOIN likhti hain.

### 4. Left exclusive (sirf A, B mein match nahi)

LEFT JOIN karo, phir sirf wo rows rakho jahan B side NULL aayi. Ise **anti-join** kehte hain.

```sql
SELECT e.emp_id, e.name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;
```

| emp_id | name |
|---|---|
| 6 | Neha |

Real use: "jo employees kisi department mein nahi hain", "jin customers ne kabhi order nahi kiya".

### 5. Right exclusive (sirf B, A mein match nahi)

```sql
SELECT d.dept_id, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL;
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

Real use: "jin departments mein koi employee nahi", "jo products kabhi nahi bike".

> **Tip:** `IS NULL` check mein *doosri* table ka aisa column test karo jo real match mein kabhi NULL na ho: uski primary key ya join column. `salary` jaise nullable column ko test karoge toh galat answer milega.

### 6. Full outer inclusive (A aur B dono ka sab kuch)

Cheat sheet mein `A FULL OUTER JOIN B` likha hai. **MySQL `FULL OUTER JOIN` support nahi karta** (syntax error aata hai). Ise LEFT JOIN aur RIGHT JOIN ko `UNION` se jodkar emulate karo:

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
ORDER BY emp_id;
```

| emp_id | name | dept_name |
|---|---|---|
| NULL | NULL | Marketing |
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |

`UNION` un 5 matched rows ko hata deta hai jo dono halves do baar laati hain. MySQL mein ascending order mein NULL pehle aata hai, isliye Marketing sabse upar hai.

> **Note:** `UNION` aapke data ki genuinely identical rows bhi hata deta hai. Agar ye matter karta hai, toh `LEFT JOIN ... UNION ALL` + right-exclusive query (step 5) use karo. Aur jaankari [UNION, INTERSECT, EXCEPT](05-union-intersect-except.md) mein.

### 7. Full outer exclusive (sirf A + sirf B, overlap nahi)

Jo kuch match **nahi** hua: dono anti-joins ek ke upar ek. Kyunki dono halves overlap nahi kar sakti, `UNION ALL` safe hai aur fast bhi.

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL
UNION ALL
SELECT e.emp_id, e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.dept_id IS NULL;
```

| emp_id | name | dept_name |
|---|---|---|
| 6 | Neha | NULL |
| NULL | NULL | Marketing |

Real use: data reconciliation, jaise "kaunse records do systems mein se sirf ek mein hain?"

### Cheat sheet ka summary

| Diagram | MySQL query | Yahan rows |
|---|---|---|
| Inner join | `A INNER JOIN B ON ...` | 5 |
| Left inclusive | `A LEFT JOIN B ON ...` | 6 |
| Right inclusive | `A RIGHT JOIN B ON ...` | 6 |
| Left exclusive | `A LEFT JOIN B ON ... WHERE B.key IS NULL` | 1 |
| Right exclusive | `A RIGHT JOIN B ON ... WHERE A.key IS NULL` | 1 |
| Full outer inclusive | `LEFT JOIN ... UNION ... RIGHT JOIN` | 7 |
| Full outer exclusive | left exclusive `UNION ALL` right exclusive | 2 |

## Saare join types ek nazar mein

| Join | Kya return karta hai | MySQL support | Notes |
|---|---|---|---|
| `INNER JOIN` (ya `JOIN`) | sirf matching rows | Haan | default join, dekho [INNER JOIN](02-inner-join.md) |
| `LEFT [OUTER] JOIN` | poora left + matching right | Haan | dekho [Outer joins](03-outer-joins.md) |
| `RIGHT [OUTER] JOIN` | poora right + matching left | Haan | clarity ke liye LEFT JOIN mein likho |
| `FULL OUTER JOIN` | dono ki saari rows | **Nahi** | `UNION` se emulate karo |
| `CROSS JOIN` | har row × har row | Haan | yahan 6 × 4 = 24 rows |
| Self join | table khud se join | Haan | employee → manager |
| `NATURAL JOIN` | same naam wale columns par apne aap join | Haan | risky, avoid karo |

Self, cross aur natural joins [Self, cross aur natural join](04-self-cross-natural-join.md) mein cover hain.

> **Interview tip:** MySQL mein `JOIN`, `INNER JOIN` aur `CROSS JOIN` syntactically equivalent hain; `ON` clause ke saath `CROSS JOIN` inner join jaisa behave karta hai. Standard SQL mein ye alag hain, isliye hamesha wahi likho jo matlab hai.

## Common mistakes

- MySQL mein `FULL OUTER JOIN` likhna aur error 1064 paana. `UNION` wala emulation use karo.
- `ON` condition bhool jaana, jisse chupchaap cartesian product ban jaata hai (5 ki jagah 24 rows).
- LEFT JOIN ke baad right table ka filter `WHERE` mein daalna, jo use wapas inner join bana deta hai. Dekho [Outer joins](03-outer-joins.md).
- Full outer inclusive emulation mein `UNION ALL` use karna aur matched rows do baar paana.
- Anti-join mein nullable non-key column par `IS NULL` check karna.
- Joined tables se `*` select karna aur do `dept_id` columns paana; jo columns chahiye wahi likho.

## Interview questions

**Q1. Joins ki zaroorat kyun hai?**
Normalised databases redundancy se bachne ke liye data ko alag tables mein todte hain. Joins query time par keys ki madad se unhe wapas jodte hain.

**Q2. INNER JOIN aur LEFT JOIN mein fark?**
INNER sirf wo rows deta hai jo dono tables mein match hon. LEFT left table ki saari rows deta hai, aur jahan right table mein match nahi wahan NULLs.

**Q3. Kya MySQL FULL OUTER JOIN support karta hai? Kaise banaoge?**
Nahi. `LEFT JOIN` aur `RIGHT JOIN` ko `UNION` se jodo (ya `LEFT JOIN UNION ALL` right-exclusive rows).

**Q4. A ki wo rows kaise dhoondhoge jinka B mein match nahi?**
`A LEFT JOIN B ON ... WHERE B.key IS NULL` (anti-join). `NOT EXISTS` bhi chalta hai.

**Q5. A mein 6 rows aur B mein 4. CROSS JOIN kitni rows dega?**
6 × 4 = 24.

**Q6. Kya RIGHT JOIN aur LEFT JOIN interchangeable hain?**
Haan, `A RIGHT JOIN B` = `B LEFT JOIN A`; sirf `SELECT *` mein column order alag hota hai.

## Quick recap

- Joins key column match karke normalised data ko wapas jodte hain, usually PK = FK.
- INNER = overlap; LEFT/RIGHT = ek side poori plus matches; gaps mein NULLs.
- Exclusive variants = outer join + `WHERE other_side.key IS NULL` (anti-join).
- MySQL mein `FULL OUTER JOIN` nahi hai: `LEFT JOIN UNION RIGHT JOIN` use karo.
- Full outer exclusive = left anti-join `UNION ALL` right anti-join.
- `ON` missing = cartesian product; hamesha row counts check karo.
