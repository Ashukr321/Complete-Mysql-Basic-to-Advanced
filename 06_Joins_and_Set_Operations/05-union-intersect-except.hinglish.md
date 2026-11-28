# UNION, INTERSECT aur EXCEPT samjho

Set operations do SELECT queries ke results ko upar-neeche jodte hain: UNION dono milata hai, INTERSECT common rows rakhta hai aur EXCEPT sirf pehle wali rows.

## Set operations kya hote hain

Joins tables ko **side by side** rakhte hain (zyada columns). Set operations query results ko **ek ke neeche ek** rakhte hain (zyada rows).

Analogy: ek college ke paas students ki list hai aur employees ki list hai. Principal poochta hai:

| Sawaal | Operation |
|---|---|
| "Dono mein se kisi bhi list mein jo hai, sab do" | UNION |
| "Kaun dono lists mein hai?" (student jo yahan kaam bhi karta hai) | INTERSECT |
| "Kaun student hai par employee nahi?" | EXCEPT |

```
   student        emp
  +-------+    +-------+
  | 1  2 [| 3 4 |] 5  6 |
  +-------+    +-------+
UNION     = 1 2 3 4 5 6
INTERSECT = 3 4
student EXCEPT emp = 1 2
```

## Owner ka flow diagram

![Union and intersect notes](../union%20and%20intersect%20.png)

Diagram poora practice flow dikhata hai:

1. **create database** aur **use database**.
2. Wahan se do branches: **create student table** aur **create emp table**.
3. Har table se same shape ka data select karo: `student id, name` aur `emp id, name`.
4. Dono results **union** (ya **intersect**) mein jaate hain.
5. Output ek **naya result table** hota hai.

Left side ke notes rules batate hain: columns ki ginti same honi chahiye, data types match hone chahiye, column order same hona chahiye, column names pehle SELECT se aate hain, UNION duplicates hata deta hai, aur result ka order guaranteed nahi hai.

> **Note:** Diagram mein likha hai ki intersect wo rows deta hai jo "table mein present nahi hain". Asal mein ye **EXCEPT** ki definition hai. **INTERSECT** sirf wo rows deta hai jo **dono** results mein present hain.

## Practice setup

```sql
CREATE DATABASE college;
USE college;

CREATE TABLE student (id INT, name VARCHAR(50));
CREATE TABLE emp     (id INT, name VARCHAR(50));

INSERT INTO student VALUES (1,'Aman'), (2,'Riya'), (3,'Karan'), (4,'Pooja');
INSERT INTO emp     VALUES (3,'Karan'), (4,'Pooja'), (5,'Suresh'), (6,'Meena');
```

Karan aur Pooja dono tables mein hain (padhte bhi hain aur part-time kaam bhi karte hain).

## UNION

UNION dono results ko milata hai aur **duplicate rows hata deta hai** (`UNION` = `UNION DISTINCT`).

```sql
SELECT id, name FROM student
UNION
SELECT id, name FROM emp
ORDER BY id;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Karan |
| 4 | Pooja |
| 5 | Suresh |
| 6 | Meena |

## UNION ALL

UNION ALL **har row rakhta hai, duplicates ke saath**. Ye fast hai kyunki MySQL ko duplicates hatane nahi padte.

```sql
SELECT id, name FROM student
UNION ALL
SELECT id, name FROM emp
ORDER BY id;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Karan |
| 3 | Karan |
| 4 | Pooja |
| 4 | Pooja |
| 5 | Suresh |
| 6 | Meena |

| | UNION | UNION ALL |
|---|---|---|
| Duplicates | Hat jaate hain | Rehte hain |
| Speed | Slow (extra dedup step) | Fast |
| Yahan row count | 6 | 8 |
| Kab use karein | Jab unique rows chahiye | Jab data overlap nahi kar sakta, ya saari rows chahiye (jaise totals) |

> **Tip:** Har row kahan se aayi, ye jaanne ke liye ek label column add karo:

```sql
SELECT id, name, 'student' AS source FROM student
UNION ALL
SELECT id, name, 'emp' FROM emp
ORDER BY id, source;
```

| id | name | source |
|---|---|---|
| 1 | Aman | student |
| 2 | Riya | student |
| 3 | Karan | emp |
| 3 | Karan | student |
| 4 | Pooja | emp |
| 4 | Pooja | student |
| 5 | Suresh | emp |
| 6 | Meena | emp |

## UNION ke rules (aur saare set operations ke)

1. Har SELECT mein **columns ki ginti same**. Warna: `ERROR 1222: The used SELECT statements have a different number of columns`.
2. Matching positions par **compatible data types**. MySQL lenient hai aur convert kar deta hai (jaise INT + VARCHAR = VARCHAR), to mismatch par error na aaye par data ajeeb aa sakta hai.
3. **Same column order**. Columns position se match hote hain, naam se nahi.
4. **Column names pehle SELECT se aate hain**.
5. **Order guaranteed nahi hai** jab tak sabse end mein ek `ORDER BY` na lagao.

```sql
-- rule 4: result column ka naam student_id hoga
SELECT id AS student_id, name FROM student
UNION
SELECT id, name FROM emp
ORDER BY student_id
LIMIT 2;
```

| student_id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

```sql
-- rule 3 toda: error nahi, par data mix ho gaya
SELECT id, name FROM student WHERE id = 1
UNION
SELECT name, id FROM emp WHERE id = 5;
```

| id | name |
|---|---|
| 1 | Aman |
| Suresh | 5 |

> **Note:** Kisi ek SELECT ko alag se sort ya limit karna ho to use brackets mein rakho: `(SELECT ... ORDER BY id LIMIT 2) UNION (SELECT ...)`. Final `ORDER BY` poore combined result par lagta hai.

## INTERSECT (MySQL 8.0.31+)

INTERSECT wo rows deta hai jo **dono** results mein hain (duplicates hata kar).

```sql
SELECT id, name FROM student
INTERSECT
SELECT id, name FROM emp;
```

| id | name |
|---|---|
| 3 | Karan |
| 4 | Pooja |

## EXCEPT (MySQL 8.0.31+)

EXCEPT pehle result ki wo rows deta hai jo doosre mein **nahi** hain. Queries ka order matter karta hai.

```sql
SELECT id, name FROM student
EXCEPT
SELECT id, name FROM emp;
```

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

```sql
SELECT id, name FROM emp
EXCEPT
SELECT id, name FROM student;
```

| id | name |
|---|---|
| 5 | Suresh |
| 6 | Meena |

> **Note:** Oracle mein EXCEPT ko `MINUS` kehte hain. MySQL `MINUS` support nahi karta. MySQL 8.0.31+ mein `INTERSECT` ki precedence `UNION` aur `EXCEPT` se zyada hai; mix karte waqt brackets use karo. `INTERSECT ALL` aur `EXCEPT ALL` duplicates rakhte hain.

## Purane MySQL par INTERSECT aur EXCEPT emulate karna

8.0.31 se pehle (aur bahut saare interviews mein) inhe IN, EXISTS ya JOIN se likhna padta hai.

### INTERSECT emulation

```sql
-- 1) row constructor ke saath IN
SELECT DISTINCT id, name FROM student
WHERE (id, name) IN (SELECT id, name FROM emp);

-- 2) EXISTS
SELECT DISTINCT s.id, s.name FROM student s
WHERE EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id AND e.name = s.name);

-- 3) saare columns par INNER JOIN
SELECT DISTINCT s.id, s.name
FROM student s
JOIN emp e ON e.id = s.id AND e.name = s.name;
```

Teeno ka result:

| id | name |
|---|---|
| 3 | Karan |
| 4 | Pooja |

### EXCEPT emulation

```sql
-- 1) NOT EXISTS (sabse safe)
SELECT DISTINCT s.id, s.name FROM student s
WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id AND e.name = s.name);

-- 2) LEFT JOIN ... IS NULL (anti-join)
SELECT DISTINCT s.id, s.name
FROM student s
LEFT JOIN emp e ON e.id = s.id AND e.name = s.name
WHERE e.id IS NULL;

-- 3) NOT IN
SELECT DISTINCT id, name FROM student
WHERE (id, name) NOT IN (SELECT id, name FROM emp);
```

Teeno ka result:

| id | name |
|---|---|
| 1 | Aman |
| 2 | Riya |

> **Interview tip:** Agar subquery mein ek bhi NULL ho to `NOT IN` **ek bhi row nahi** deta, kyunki `x NOT IN (..., NULL)` kabhi TRUE nahi hota. `NOT EXISTS` prefer karo. Anti-join pattern ke liye [outer joins](03-outer-joins.md) dekho.

> **Note:** Set operations do NULLs ko equal (duplicate) maante hain, par JOIN ya EXISTS mein `=` aisa nahi maanta. Agar columns NULL ho sakte hain to emulation mein null-safe operator `<=>` use karo.

## Set operations vs joins

| | JOIN | UNION / INTERSECT / EXCEPT |
|---|---|---|
| Direction | Horizontal (columns badhte hain) | Vertical (rows badhti/filter hoti hain) |
| Zaroorat | Join condition | Same column count aur compatible types |
| Typical use | Related tables jodna | Alag tables se similar results jodna |

## Common mistakes

- SELECTs mein columns ki ginti alag hona (error 1222).
- Column order badal dena, jisse data chupke se mix ho jaata hai.
- Jab UNION ALL kaafi ho tab bhi UNION use karna, aur bekaar dedup ka cost dena.
- Pehle SELECT mein bina brackets ke `ORDER BY` lagana aur sochna ki sirf wahi part sort hoga.
- `MINUS` use karna, ya 8.0.31 se purane MySQL par INTERSECT/EXCEPT chalana.
- Aisi subquery ke saath `NOT IN` use karna jo NULL return kar sakti hai.

## Interview questions

**Q1. UNION aur UNION ALL mein kya farak hai?**
UNION duplicates hata deta hai; UNION ALL unhe rakhta hai aur fast hai.

**Q2. UNION ke rules kya hain?**
Columns ki ginti same, compatible data types, same column order. Column names pehle SELECT se aate hain, aur sirf final ORDER BY order guarantee karta hai.

**Q3. Kya MySQL INTERSECT aur EXCEPT support karta hai?**
Haan, MySQL 8.0.31 se. Purane versions mein IN/EXISTS/JOIN se emulate karna padta hai.

**Q4. Bina EXCEPT ke wo students kaise nikaloge jo employees nahi hain?**
`SELECT s.* FROM student s WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.id = s.id);` ya LEFT JOIN ke saath `WHERE e.id IS NULL`.

**Q5. JOIN aur UNION mein kya farak hai?**
JOIN related tables ke columns ko side by side jodta hai; UNION similar queries ki rows ko ek ke neeche ek rakhta hai.

## Quick recap

- UNION = dono ki saari rows, duplicates hata kar; UNION ALL duplicates rakhta hai aur fast hai.
- INTERSECT = dono mein jo rows hain; EXCEPT = pehle mein hain par doosre mein nahi.
- Rules: same column count, compatible types, same order; names pehle SELECT se.
- Final ORDER BY lagao; warna result ka order guaranteed nahi hai.
- INTERSECT/EXCEPT MySQL 8.0.31 se native hain; MySQL mein MINUS nahi hai.
- Purane versions par IN/EXISTS/JOIN se emulate karo; NOT IN ki jagah NOT EXISTS prefer karo.
