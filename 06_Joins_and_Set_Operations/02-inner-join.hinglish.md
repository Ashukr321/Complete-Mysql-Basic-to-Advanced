# INNER JOIN ko detail mein samjho

INNER JOIN sirf wahi rows return karta hai jinki matching value dono tables mein ho. Real projects aur interviews dono mein ye sabse zyada use hone wala join hai.

## INNER JOIN kya hai aur iski zarurat kyon hai?

Ek school socho. Office ke paas ek **student register** hai (roll number, name, class_id) aur ek alag **class register** hai (class_id, class teacher). "Student name + class teacher" print karne ke liye tum har student ka class_id class register mein dhoondhte ho. Jis student ka class_id class register mein nahi mila, wo printout mein aata hi nahi.

Yahi lookup INNER JOIN hai: **sirf wo rows rakho jahan key dono side match kare**.

Data ko repetition se bachane ke liye hum alag-alag tables mein rakhte hain (normalised). Padhte waqt JOINs usse wapas jodte hain. Saare join types ke liye [joins overview](../06_Joins_and_Set_Operations/01-joins-overview.md) dekho.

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

Dhyan do: Neha ka koi department nahi hai, aur Marketing mein koi employee nahi hai.

## Basic syntax

```sql
SELECT columns
FROM table_a AS a
INNER JOIN table_b AS b
    ON a.key = b.key;
```

- `INNER` optional hai: MySQL mein sirf `JOIN` likhna matlab `INNER JOIN`.
- `ON` mein join condition hoti hai (aam taur par primary key = foreign key).
- Table aliases (`e`, `d`) query ko chhota rakhte hain aur ambiguity hata dete hain.

## Tumhara pehla INNER JOIN

```sql
-- Employee ka naam uske department ke naam ke saath
SELECT e.emp_id, e.name, d.dept_name
FROM employees AS e
INNER JOIN departments AS d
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

Sirf 5 rows aayi:

- **Neha** gayab hai kyunki uska `dept_id` NULL hai. `NULL = kuch bhi` kabhi true nahi hota, isliye wo kisi se match nahi karti.
- **Marketing** gayab hai kyunki kisi employee ka `dept_id = 40` nahi hai.

> **Note:** Agar unmatched rows bhi chahiye, to LEFT/RIGHT join use karo. [Outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) dekho.

## MySQL ise kaise sochta hai (step by step)

1. `employees` ki har row lo.
2. `departments` mein wo rows dhoondho jahan `e.dept_id = d.dept_id` ho.
3. Har match ke liye ek combined row output karo.
4. Match nahi mila to us row ka koi output nahi.

Logically, INNER JOIN ek cartesian product hai jise ON condition se filter kiya gaya hai. Practically optimizer indexes use karta hai, isliye wo sach mein saare combinations nahi banata.

## ON vs USING

Jab join column ka **naam dono tables mein same** ho, tab `USING` ek shortcut hai.

```sql
-- ON version jaisa hi result
SELECT emp_id, name, dept_id, dept_name
FROM employees
JOIN departments USING (dept_id)
ORDER BY emp_id;
```

| emp_id | name | dept_id | dept_name |
|---|---|---|---|
| 1 | Aarav | 20 | Engineering |
| 2 | Priya | 20 | Engineering |
| 3 | Rohan | 30 | Sales |
| 4 | Sneha | 10 | HR |
| 5 | Vikram | 30 | Sales |

| Point | `ON` | `USING` |
|---|---|---|
| Column names | Alag ho sakte hain (`e.dept = d.id`) | Bilkul same hone chahiye |
| Extra conditions | Haan (`ON a.x = b.x AND b.active = 1`) | Nahi, sirf listed columns par equality |
| `SELECT *` mein join column | Do baar aata hai (`e.dept_id`, `d.dept_id`) | Ek baar aata hai, bina prefix ke |
| Readability | Explicit, har jagah chalta hai | Chhota aur clean |

> **Tip:** `USING` ke saath shared column ko bina table prefix ke likho (`dept_id`). Zyada teams phir bhi `ON` pasand karti hain kyunki wo explicit hai.

## 3 ya usse zyada tables join karna

Ek aur table add karte hain: **projects** (har department ke projects hote hain).

| project_id | project_name | dept_id |
|---|---|---|
| 101 | Payroll System | 10 |
| 102 | Mobile App | 20 |
| 103 | Search Engine | 20 |
| 104 | CRM Rollout | 30 |

Bas joins ko chain kar do. Har `JOIN ... ON` naye table ko query mein pehle se maujood kisi table se jodta hai.

```sql
-- Kaun employee kis department mein kis project par kaam karta hai
SELECT e.name, d.dept_name, p.project_name
FROM employees AS e
JOIN departments AS d ON e.dept_id = d.dept_id
JOIN projects    AS p ON p.dept_id = d.dept_id
ORDER BY e.emp_id, p.project_id;
```

| name | dept_name | project_name |
|---|---|---|
| Aarav | Engineering | Mobile App |
| Aarav | Engineering | Search Engine |
| Priya | Engineering | Mobile App |
| Priya | Engineering | Search Engine |
| Rohan | Sales | CRM Rollout |
| Sneha | HR | Payroll System |
| Vikram | Sales | CRM Rollout |

> **Note:** N tables ke liye normally N-1 join conditions chahiye. Ek bhi miss hui to us table ke liye cartesian product ban jaata hai.

## One-to-many joins se duplicates

Upar wale result mein Aarav **do baar** aaya kyunki Engineering ke do projects hain. Join "one" side ko "many" side ki har matching row ke liye repeat karta hai. Ye sahi behaviour hai, lekin isse aggregates galat ho jaate hain.

```sql
-- WRONG: salary har project ke liye ek baar count ho rahi hai
SELECT d.dept_name, SUM(e.salary) AS total_salary
FROM departments AS d
JOIN employees AS e ON e.dept_id = d.dept_id
JOIN projects  AS p ON p.dept_id = d.dept_id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | total_salary |
|---|---|
| Engineering | 330000 |
| HR | 45000 |
| Sales | 105000 |

Engineering ka asli salary total 90000 + 75000 = 165000 hai, par 330000 dikh raha hai (2 projects ki wajah se double).

```sql
-- RIGHT: join se pehle aggregate karo, ya extra table join hi mat karo
SELECT d.dept_name, SUM(e.salary) AS total_salary
FROM departments AS d
JOIN employees AS e ON e.dept_id = d.dept_id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | total_salary |
|---|---|
| Engineering | 165000 |
| HR | 45000 |
| Sales | 105000 |

> **Interview tip:** "Join ke baad mere totals itne bade kyon aa rahe hain?" Jawab lagbhag hamesha one-to-many fan-out hota hai. Fix: pehle subquery mein aggregate karo, ya count karte waqt `COUNT(DISTINCT ...)` use karo.

## Explicit JOIN vs purana comma join

SQL-92 se pehle log joins comma aur WHERE clause se likhte the:

```sql
-- Old style (implicit join)
SELECT e.name, d.dept_name
FROM employees e, departments d
WHERE e.dept_id = d.dept_id;
```

Ye bhi INNER JOIN wali same 5 rows deta hai. Lekin agar WHERE bhool gaye:

```sql
SELECT COUNT(*) AS row_count
FROM employees e, departments d;
```

| row_count |
|---|
| 24 |

6 employees x 4 departments = 24 rows, yaani cartesian product.

| Point | `JOIN ... ON` | Comma + `WHERE` |
|---|---|---|
| Join logic vs filters | Alag-alag (ON vs WHERE) | Sab WHERE mein mixed |
| Condition bhool jaana | Turant dikh jaata hai | Chupchap cartesian product |
| LEFT JOIN mein badalna | Ek word badlo | Poora rewrite karna padta hai |
| Performance | MySQL mein same plan | MySQL mein same plan |

> **Note:** MySQL mein `JOIN`, `INNER JOIN` aur `CROSS JOIN` syntax ke hisaab se equivalent hain. `ON` ke saath `CROSS JOIN` inner join ki tarah behave karta hai. Wahi naam use karo jo tumhara intent dikhaye.

## INNER JOIN ko filter karna

INNER JOIN mein filter `ON` mein rakho ya `WHERE` mein, result same aata hai:

```sql
SELECT e.name, d.dept_name, e.salary
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE e.salary > 50000
ORDER BY e.salary DESC;
```

| name | dept_name | salary |
|---|---|---|
| Aarav | Engineering | 90000 |
| Priya | Engineering | 75000 |
| Vikram | Sales | 55000 |

Outer joins ke liye ye sach **nahi** hai, jaisa [outer joins](../06_Joins_and_Set_Operations/03-outer-joins.md) mein samjhaya gaya hai. Aadat daalo: join conditions `ON` mein aur row filters `WHERE` mein.

## Common mistakes

- **Ambiguous column**: dono tables mein `dept_id` ho aur tum `SELECT dept_id ...` likho to `Error 1052: Column 'dept_id' in field list is ambiguous` aata hai. Prefix lagao: `e.dept_id`.
- Comma joins mein **join condition bhool jaana**, jisse cartesian product banta hai.
- **NULL keys ke match hone ki ummeed**: join column mein NULL wali rows INNER JOIN mein kabhi match nahi hoti.
- One-to-many table join karne ke baad **galat totals** (fan-out duplicates).
- Jab **"saari rows" chahiye** (jaise saare departments, khaali wale bhi) tab INNER JOIN use karna. Uske liye LEFT JOIN chahiye.
- Bade tables par **non-indexed columns par join**. Foreign key columns par index banao.

## Interview questions

**Q1. INNER JOIN kya return karta hai?**
Sirf wo rows jahan join condition dono tables mein true ho. Dono side ki unmatched rows hata di jaati hain.

**Q2. Kya `JOIN` aur `INNER JOIN` same hain?**
Haan. MySQL mein `JOIN` default roop se `INNER JOIN` hai.

**Q3. ON aur USING mein kya fark hai?**
`ON` koi bhi condition le sakta hai aur alag column names allow karta hai. `USING (col)` ke liye dono tables mein same column name chahiye aur wo column sirf ek baar dikhata hai.

**Q4. Kya join column mein NULL wali row INNER JOIN mein aayegi?**
Nahi. `NULL = NULL` true nahi hota (UNKNOWN hota hai), isliye row ka koi match nahi milta.

**Q5. Join ke baad expected se zyada rows kyon aati hain?**
One-to-many relationship mein "one" side har match ke liye repeat hoti hai, ya missing join condition cartesian product bana deti hai.

**Q6. Kya comma join explicit JOIN se slow hai?**
Nahi, MySQL same plan banata hai. Readability aur safety ke liye explicit JOIN behtar hai.

## Quick recap

- INNER JOIN dono tables ki sirf matching rows rakhta hai; `JOIN` = `INNER JOIN`.
- NULL keys kabhi match nahi karti, isliye aisi rows gayab ho jaati hain.
- Jab column name dono tables mein same ho, tab `USING (col)` shortcut hai.
- 3+ tables ke liye joins chain karo: N tables ko N-1 join conditions chahiye.
- One-to-many joins rows repeat karte hain; inflated totals se bachne ke liye dhyan se aggregate karo.
- Accidental cartesian product se bachne ke liye comma joins ki jagah explicit `JOIN ... ON` use karo.
- Column names ko hamesha table aliases ke saath qualify karo.
