# Outer Joins: LEFT, RIGHT aur FULL

Outer joins unmatched rows ko bhi rakhte hain aur missing side ko NULL se bhar dete hain. LEFT, RIGHT, emulated FULL JOIN, anti-join aur ON vs WHERE trap seekho.

## Outer join kya hai aur iski zarurat kyon hai?

Socho ek teacher attendance le rahi hai. **Class list** mein har student hai. **Submission tray** mein sirf wo homework hai jo jama hua. Agar teacher ko "har student, uske homework ke saath agar hai to" chahiye, to wo un students ko hata nahi sakti jinhone submit nahi kiya. Wo unke aage "not submitted" likh deti hai.

Yahi outer join hai: **ek (ya dono) table ki har row rakho, aur jahan match nahi hai wahan NULL daal do**.

Ek [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md) un students ko chupchap chhupa deta. "Jin customers ne kabhi order nahi kiya" ya "jin departments mein koi employee nahi" jaise sawaalon ka jawab outer joins se hi milta hai.

## Sample data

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

Neha ka koi department nahi hai. Marketing mein koi employee nahi hai. Outer joins inhi dono ko "bachaate" hain.

## Types ek nazar mein

| Join | Kis table ki saari rows rakhta hai | Unmatched side mein kya bharta hai | MySQL support |
|---|---|---|---|
| `LEFT [OUTER] JOIN` | Left table | Right columns mein NULL | Haan |
| `RIGHT [OUTER] JOIN` | Right table | Left columns mein NULL | Haan |
| `FULL [OUTER] JOIN` | Dono tables | Jo side missing ho usme NULL | Nahi, UNION se emulate karo |

`OUTER` word optional hai: `LEFT JOIN` = `LEFT OUTER JOIN`.

## LEFT JOIN

"Mujhe **saare employees** do, aur unka department agar hai to."

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d
    ON e.dept_id = d.dept_id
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

Saare 6 employees maujood hain. Neha ka match nahi mila, isliye `dept_name` NULL hai. Marketing nahi dikha kyunki wo right side par hai aur kisi ne usse match nahi kiya.

> **Tip:** NULL ki jagah friendly text dikhane ke liye `COALESCE(d.dept_name, 'No department')` use karo.

## RIGHT JOIN

"Mujhe **saare departments** do, aur unke employees agar hain to."

```sql
SELECT d.dept_id, d.dept_name, e.name
FROM employees AS e
RIGHT JOIN departments AS d
    ON e.dept_id = d.dept_id
ORDER BY d.dept_id, e.emp_id;
```

| dept_id | dept_name | name |
|---|---|---|
| 10 | HR | Sneha |
| 20 | Engineering | Aarav |
| 20 | Engineering | Priya |
| 30 | Sales | Rohan |
| 30 | Sales | Vikram |
| 40 | Marketing | NULL |

Har department maujood hai; Marketing ke employee ki jagah NULL hai. Neha gayab hai kyunki wo left side par hai aur uska koi match nahi.

> **Note:** `A RIGHT JOIN B` bilkul `B LEFT JOIN A` jaisa hai. Zyada teams sirf LEFT JOIN likhti hain aur table order badal deti hain, kyunki "sab rakho" wala table pehle ho to query padhne mein aasaan hoti hai.

## FULL OUTER JOIN (MySQL mein emulate karna)

MySQL mein `FULL OUTER JOIN` nahi hai. Likhoge to syntax error aayega. Ise LEFT JOIN aur RIGHT JOIN ko jodkar emulate karo:

```sql
-- Saare employees aur saare departments, jahan possible ho wahan matched
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
UNION
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.dept_id = d.dept_id;
```

| emp_id | name | dept_name |
|---|---|---|
| 1 | Aarav | Engineering |
| 2 | Priya | Engineering |
| 3 | Rohan | Sales |
| 4 | Sneha | HR |
| 5 | Vikram | Sales |
| 6 | Neha | NULL |
| NULL | NULL | Marketing |

7 rows: 5 matched, plus Neha (department nahi) aur Marketing (employee nahi). `ORDER BY` ke bina row order guaranteed nahi hai.

`UNION` un matched rows ko hata deta hai jo dono halves banate hain. Lekin wo genuine duplicate rows bhi hata deta hai. Ek safe aur fast version `UNION ALL` use karta hai aur second half mein sirf unmatched rows rakhta hai:

```sql
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
UNION ALL
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

Wahi 7 rows. Details ke liye [UNION vs UNION ALL](../06_Joins_and_Set_Operations/05-union-intersect-except.md) dekho.

## Unmatched rows dhoondhna (anti-join)

**Anti-join** ek table ki wo rows deta hai jinka doosre table mein **koi match nahi**. Pattern: LEFT JOIN karo, phir wo rows rakho jahan right side ki key NULL hai.

```sql
-- Bina department wale employees
SELECT e.emp_id, e.name
FROM employees AS e
LEFT JOIN departments AS d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;
```

| emp_id | name |
|---|---|
| 6 | Neha |

```sql
-- Bina employees wale departments
SELECT d.dept_id, d.dept_name
FROM departments AS d
LEFT JOIN employees AS e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

> **Tip:** IS NULL check hamesha right table ki **primary key** (ya NOT NULL column) par karo. Nullable column par check karne se galat result aa sakta hai.

Yahi anti-join `NOT EXISTS` se, jo utna hi achha hai aur aksar zyada clear hota hai:

```sql
SELECT d.dept_id, d.dept_name
FROM departments AS d
WHERE NOT EXISTS (
    SELECT 1 FROM employees AS e WHERE e.dept_id = d.dept_id
);
```

| dept_id | dept_name |
|---|---|
| 40 | Marketing |

> **Interview tip:** Yahan `NOT IN` se bacho. `WHERE d.dept_id NOT IN (SELECT dept_id FROM employees)` **koi row nahi** deta, kyunki Neha ka NULL har comparison ko UNKNOWN bana deta hai. LEFT JOIN ... IS NULL aur NOT EXISTS mein ye trap nahi hai.

## LEFT JOIN ke saath counting

"Har department mein kitne employees hain, khaali departments ko milakar?"

```sql
SELECT d.dept_name,
       COUNT(e.emp_id) AS emp_count,
       COUNT(*)        AS wrong_count
FROM departments AS d
LEFT JOIN employees AS e ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name
ORDER BY d.dept_id;
```

| dept_name | emp_count | wrong_count |
|---|---|---|
| HR | 1 | 1 |
| Engineering | 2 | 2 |
| Sales | 2 | 2 |
| Marketing | 0 | 1 |

`COUNT(*)` NULL se bhari row ko bhi ginta hai, isliye Marketing 1 dikhata hai. `COUNT(e.emp_id)` NULLs ko skip karta hai aur sahi 0 dikhata hai.

## ON vs WHERE gotcha

INNER JOIN mein filter ON mein ho ya WHERE mein, result same aata hai. Outer joins mein **aisa nahi** hai.

**Filter ON mein**: matching ke time lagta hai. Unmatched left rows phir bhi rehti hain.

```sql
-- Saare departments, sirf > 50000 kamane wale employees dikhao
SELECT d.dept_name, e.name, e.salary
FROM departments AS d
LEFT JOIN employees AS e
    ON e.dept_id = d.dept_id
   AND e.salary > 50000
ORDER BY d.dept_id, e.emp_id;
```

| dept_name | name | salary |
|---|---|---|
| HR | NULL | NULL |
| Engineering | Aarav | 90000 |
| Engineering | Priya | 75000 |
| Sales | Vikram | 55000 |
| Marketing | NULL | NULL |

**Filter WHERE mein**: join ke baad lagta hai. NULL wali rows `e.salary > 50000` mein fail hoti hain aur gayab ho jaati hain.

```sql
SELECT d.dept_name, e.name, e.salary
FROM departments AS d
LEFT JOIN employees AS e
    ON e.dept_id = d.dept_id
WHERE e.salary > 50000
ORDER BY d.dept_id, e.emp_id;
```

| dept_name | name | salary |
|---|---|---|
| Engineering | Aarav | 90000 |
| Engineering | Priya | 75000 |
| Sales | Vikram | 55000 |

HR aur Marketing gayab ho gaye. Right table par WHERE condition ne LEFT JOIN ko INNER JOIN bana diya.

| Filter kahan hai | LEFT JOIN par asar |
|---|---|
| `ON` (right-table condition) | Kaunsi right rows match hon ye limit karta hai; saari left rows rehti hain |
| `WHERE` (right-table condition) | Join ke baad rows hatata hai; INNER JOIN jaisa behave karta hai |
| `WHERE right.key IS NULL` | Jaan-boojhkar: anti-join |
| `WHERE` (left-table condition) | Left rows ki normal filtering |

## Common mistakes

- **MySQL mein `FULL OUTER JOIN` likhna**: supported nahi hai, LEFT JOIN + UNION + RIGHT JOIN use karo.
- **Right-table filter WHERE mein** rakhna, jo chupchap LEFT JOIN ko INNER JOIN bana deta hai.
- LEFT JOIN ke baad **`COUNT(*)` use karna**, jo NULL row ko 1 gin leta hai.
- Aise subquery column ke saath **`NOT IN` use karna** jisme NULL ho sakta hai.
- Ek hi query mein **LEFT aur RIGHT joins mix karna**, jo padhne mein mushkil ho jaati hai. LEFT JOIN par hi tike raho.
- LEFT JOIN ke baad right table par **INNER JOIN chain karna**, jo wahi rows hata deta hai jinhe tum rakhna chahte the.

## Interview questions

**Q1. INNER JOIN aur LEFT JOIN mein kya fark hai?**
INNER JOIN sirf matching rows rakhta hai. LEFT JOIN left table ki saari rows rakhta hai aur jahan match nahi wahan right columns mein NULL daalta hai.

**Q2. Kya MySQL FULL OUTER JOIN support karta hai?**
Nahi. Ise `LEFT JOIN ... UNION ... RIGHT JOIN` se emulate karo (ya `UNION ALL` ke saath second part mein `WHERE left.key IS NULL`).

**Q3. Jin customers ne kabhi order nahi kiya unhe kaise dhoondhoge?**
`customers LEFT JOIN orders ON ... WHERE orders.order_id IS NULL`, ya `NOT EXISTS`.

**Q4. Mera LEFT JOIN INNER JOIN jaisi hi rows kyon de raha hai?**
Shayad right table par WHERE mein koi condition hai. Use ON clause mein le jao.

**Q5. Kya RIGHT JOIN kabhi zaruri hota hai?**
Nahi. Koi bhi RIGHT JOIN tables swap karke LEFT JOIN mein likha ja sakta hai.

**Q6. Anti-join ke liye NOT IN khatarnaak kyon hai?**
Agar subquery ek bhi NULL return kare, to `NOT IN` koi row return nahi karta.

## Quick recap

- Outer joins unmatched rows rakhte hain aur doosri side ko NULL se bharte hain.
- LEFT JOIN saari left rows rakhta hai; RIGHT JOIN saari right rows; `A RIGHT JOIN B` = `B LEFT JOIN A`.
- MySQL mein FULL OUTER JOIN nahi hai: LEFT JOIN UNION RIGHT JOIN use karo.
- Anti-join: LEFT JOIN ... WHERE right.pk IS NULL, ya NOT EXISTS; NULLs ke saath NOT IN se bacho.
- Khaali groups ke liye 0 paane ke liye `COUNT(*)` nahi, `COUNT(right.col)` use karo.
- Right-table filters ON mein daalo taaki saari left rows rahein; WHERE mein daaloge to join INNER JOIN ban jaayega.
