# MySQL mein Indexes ko samjho

Index ek sorted data structure hai jo MySQL ko poori table scan kiye bina rows jaldi dhoondhne mein help karta hai. B-Tree, index types, clustered index aur EXPLAIN seekho.

## Index kya hai aur kyun chahiye?

Databases par 1000 pages ki ek kitaab socho. "Deadlock" dhoondhne ke liye tum har page padh sakte ho (slow), ya peeche wala **index** kholo, "deadlock ... page 742" dekho aur seedha wahan jao. Database index bilkul aise hi kaam karta hai.

- Index ke bina MySQL **full table scan** karta hai: match dhoondhne ke liye har row padhta hai.
- Index ke saath MySQL value ko sorted structure mein dhoondhta hai aur seedha matching rows par jump karta hai.
- Indexes `WHERE`, `JOIN ... ON`, `ORDER BY`, `GROUP BY`, `MIN()/MAX()` ko fast karte hain.
- Keemat: extra disk space aur slow `INSERT`, `UPDATE`, `DELETE` (har index ko bhi update karna padta hai).

## B-Tree basics

MySQL ka InnoDB engine indexes ko **B+Tree** (aam taur par sirf B-Tree kehte hain) ki tarah store karta hai. Ye balanced tree hai, isliye har lookup mein same chhote number of steps lagte hain.

```
                   [ 50000 | 70000 ]                 <- root
                  /        |        \
     [40000 | 45000]  [60000 | 65000]  [75000 | 90000]   <- leaf pages (sorted)
         <-> linked list between leaves <->
```

- Values **sorted** rehti hain, isliye equality (`=`), ranges (`BETWEEN`, `>`), prefix `LIKE 'abc%'` aur sorting sab fast hain.
- Sirf leaves mein asli entries hoti hain; leaves aapas mein linked hain, jisse range scan easy hota hai.
- Lakhon rows ke saath bhi tree sirf 3 se 4 levels deep hota hai, isliye lookup kuch hi pages padhta hai.

## CREATE INDEX, SHOW INDEX, DROP INDEX

```sql
-- index banane ke teen tarike
CREATE INDEX idx_name ON employees (name);
ALTER TABLE employees ADD INDEX idx_hire_date (hire_date);
CREATE TABLE students (
    student_id INT PRIMARY KEY,
    email      VARCHAR(100),
    city       VARCHAR(50),
    INDEX idx_city (city)
);

-- composite index (iske baare mein neeche aur)
CREATE INDEX idx_dept_salary ON employees (dept_id, salary);

SHOW INDEX FROM employees;
```

| Table     | Non_unique | Key_name        | Seq_in_index | Column_name |
|-----------|------------|-----------------|--------------|-------------|
| employees | 0          | PRIMARY         | 1            | emp_id      |
| employees | 1          | idx_name        | 1            | name        |
| employees | 1          | idx_hire_date   | 1            | hire_date   |
| employees | 1          | idx_dept_salary | 1            | dept_id     |
| employees | 1          | idx_dept_salary | 2            | salary      |

(Output ko sabse useful columns tak chhota kiya gaya hai.)

```sql
DROP INDEX idx_hire_date ON employees;
-- ya
ALTER TABLE employees DROP INDEX idx_hire_date;
```

> **Note:** MySQL har `PRIMARY KEY`, `UNIQUE` constraint aur `FOREIGN KEY` column ke liye apne aap index bana deta hai. Dekho [Primary and foreign keys](../04_Constraints_and_Keys/02-primary-and-foreign-keys.md).

## Unique index

Unique index lookups fast karta hai **aur** duplicate values block karta hai (NULL allowed hai, aur multiple NULLs bhi allowed hain).

```sql
CREATE UNIQUE INDEX uq_students_email ON students (email);

INSERT INTO students VALUES (1, 'a@x.com', 'Pune');
INSERT INTO students VALUES (2, 'a@x.com', 'Delhi');
```

```
ERROR 1062 (23000): Duplicate entry 'a@x.com' for key 'students.uq_students_email'
```

## Composite index aur leftmost-prefix rule

Composite (multi-column) index pehle column se sorted hota hai, phir uske andar dusre column se, jaise phone directory surname se, phir first name se sorted hoti hai.

`INDEX idx_dept_salary (dept_id, salary)` ke liye:

| Query condition | Index use hoga? | Kyun |
|---|---|---|
| `WHERE dept_id = 2` | haan | leftmost column |
| `WHERE dept_id = 2 AND salary > 60000` | haan, dono columns | poora prefix |
| `WHERE salary > 60000 AND dept_id = 2` | haan | WHERE ke andar order se fark nahi padta |
| `WHERE dept_id = 2 ORDER BY salary` | haan, sorting bhi bachti hai | dept ke andar data pehle se salary se ordered hai |
| `WHERE salary > 60000` | usually nahi | leftmost column skip ho gaya |

> **Interview tip:** Leftmost-prefix rule: (A, B, C) par index A, (A, B) aur (A, B, C) ko serve kar sakta hai, lekin normally sirf B, C ya (B, C) ko nahi. Sabse zyada filter hone wala, equality wala column pehle rakho. (MySQL 8.0.13+ mein "skip scan" kabhi-kabhi help karta hai, lekin uspar bharosa mat karo.)

## Covering index

Agar index mein query ke **saare zaroori columns** hain, to MySQL sirf index se answer de deta hai aur table rows ko chhoota bhi nahi. `EXPLAIN` ke Extra column mein `Using index` dikhta hai.

```sql
EXPLAIN SELECT dept_id, salary FROM employees WHERE dept_id = 2;
```

| type | key             | rows | Extra       |
|------|-----------------|------|-------------|
| ref  | idx_dept_salary | 2    | Using index |

`SELECT *` ko dusre columns bhi chahiye, isliye MySQL har row ke liye table par wapas jaayega. `SELECT *` avoid karne ki ek aur wajah.

## Clustered vs non-clustered (secondary) index

**InnoDB** mein table khud primary key se ordered B+Tree ki tarah store hoti hai. Ye **clustered index** hai: iske leaf pages mein poori rows hoti hain.

- Agar primary key nahi hai, to InnoDB pehla `UNIQUE NOT NULL` index use karta hai; wo bhi nahi to ek hidden 6-byte row id banata hai.
- Baaki har index **secondary (non-clustered) index** hai. Iski leaves mein indexed value **plus primary key** hoti hai, row nahi.
- Isliye secondary index se lookup do steps mein hota hai: secondary index mein PK dhoondho, phir clustered index mein row.

```
Secondary index idx_name            Clustered index (PRIMARY)
name    -> emp_id                   emp_id -> full row
Arjun   -> 6                        1 -> Asha, dept 1, 90000, ...
Asha    -> 1                        2 -> Ravi, dept 1, 60000, ...
Karan   -> 4                        3 -> Neha, dept 2, 75000, ...
Neha    -> 3   ---- lookup ---->    ...
```

| Point | Clustered index | Non-clustered (secondary) index |
|---|---|---|
| Ek table mein kitne | sirf ek | kai |
| Leaf pages mein | poori row | index key + primary key |
| Rows ka physical order | index order jaisa | alag structure |
| InnoDB mein | primary key | baaki har index |
| Lookup cost | ek tree search | do tree searches (covering na ho to) |
| Best for | PK lookups, PK par range scans | dusre columns par search |

> **Tip:** Primary key chhoti rakho (`INT`/`BIGINT` auto-increment). Har secondary index uski copy store karta hai, isliye lambi PK (jaise UUID string) saare indexes bade kar deti hai.

## DBMS theory: dense vs sparse, primary vs secondary indexing

University exams mein ye textbook terms aksar puchhe jaate hain.

| | Dense index | Sparse index |
|---|---|---|
| Entries | **har** search-key value / record ke liye ek entry | sirf **kuch** records ke liye entries (jaise har block ka pehla record) |
| Sorted data file chahiye | nahi | haan |
| Size | bada | chhota |
| Lookup | direct | najdeeki entry dhoondho, phir block scan karo |

| Indexing type | Kis par banta hai | Usually |
|---|---|---|
| Primary index | ordering key field (file primary key par sorted) | sparse, har block ki ek entry |
| Clustering index | ordering **non-key** field (file uspar sorted, values repeat hoti hain) | har distinct value ki ek entry |
| Secondary index | non-ordering field (key ya non-key) | dense |

Jab index khud bada ho jaata hai, to index par index banta hai (multi-level indexing); B+Tree isi idea ka practical roop hai.

## Indexes kab nuksaan karte hain

| Situation | Kyun |
|---|---|
| Write-heavy tables | har INSERT/UPDATE/DELETE ko har index update karna padta hai |
| Low-cardinality columns (gender, status yes/no) | index search ko mushkil se narrow karta hai; scan sasta pad sakta hai |
| Bahut chhoti tables | kuch pages ka scan pehle se fast hai |
| Bahut zyada ya duplicate indexes | space waste, slow writes, confused optimizer |
| Column par function: `WHERE YEAR(hire_date) = 2021` | hire_date ka index use nahi ho sakta |
| Shuru mein wildcard: `LIKE '%sharma'` | sorted order kaam nahi aata |
| Type mismatch: VARCHAR column par `WHERE phone = 98765` | implicit conversion index skip kar deta hai |

Function wale example ko range mein likho taaki index chale:

```sql
SELECT name FROM employees
WHERE hire_date >= '2021-01-01' AND hire_date < '2022-01-01';
```

| name  |
|-------|
| Karan |
| Priya |

## EXPLAIN se index usage check karna

Query se pehle `EXPLAIN` lagao, bina chalaye plan dekho. Lagbhag 100000 employees wali table par sample output:

```sql
EXPLAIN SELECT * FROM employees WHERE name = 'Neha';
```

`idx_name` ke bina:

| type | possible_keys | key  | rows   | Extra       |
|------|---------------|------|--------|-------------|
| ALL  | NULL          | NULL | 100000 | Using where |

`idx_name` ke saath:

| type | possible_keys | key      | rows | Extra |
|------|---------------|----------|------|-------|
| ref  | idx_name      | idx_name | 1    | NULL  |

| `type` value | Matlab (best se worst) |
|---|---|
| `const` / `eq_ref` | PK ya unique index se zyada se zyada ek row |
| `ref` | non-unique index lookup |
| `range` | index range scan (`BETWEEN`, `>`, `IN`) |
| `index` | poore index ka scan |
| `ALL` | full table scan, aksar missing index ka sign |

`EXPLAIN ANALYZE` (MySQL 8.0.18+) query sach mein chalata hai aur real timings dikhata hai. Aur [Query optimization](../11_Performance_and_Security/01-query-optimization.md) mein.

## FULLTEXT index basics

`LIKE '%word%'` normal index use nahi kar sakta. Text ke andar words search karne ke liye (blogs, product descriptions) FULLTEXT index aur `MATCH ... AGAINST` use karo.

`articles`

| id | title                 | body                                  |
|----|-----------------------|---------------------------------------|
| 1  | MySQL index basics    | An index makes lookups fast           |
| 2  | Learning joins        | INNER and OUTER joins explained       |
| 3  | Covering index tricks | Avoid table lookups with a good index |

```sql
CREATE FULLTEXT INDEX ft_articles ON articles (title, body);

SELECT id, title
FROM articles
WHERE MATCH(title, body) AGAINST ('index' IN NATURAL LANGUAGE MODE)
ORDER BY id;
```

| id | title                 |
|----|-----------------------|
| 1  | MySQL index basics    |
| 3  | Covering index tricks |

- `IN BOOLEAN MODE` operators support karta hai: `AGAINST('+index -joins' IN BOOLEAN MODE)`.
- InnoDB 3 characters se chhote words (`innodb_ft_min_token_size`) aur common stopwords ignore karta hai.

> **Tip:** MySQL 8 mein descending indexes, invisible indexes (`ALTER TABLE t ALTER INDEX idx INVISIBLE;` se drop karna safely test karo) aur `INDEX ((YEAR(hire_date)))` jaise functional indexes bhi hain.

## Common mistakes

- "Just in case" har column par index lagana, jisse saare writes slow ho jaate hain.
- Queries A par filter karti hain aur index (B, A) banana, leftmost-prefix rule tootna.
- Indexed columns ko functions mein wrap karna ya galat data type se compare karna.
- Akele low-cardinality columns par index lagana.
- InnoDB primary key ke liye lambi random UUID string use karna, jisse har secondary index phool jaata hai.
- Kabhi `EXPLAIN` check na karna aur maan lena ki index use ho raha hai.

## Interview questions

**Q1. Index kya hai aur performance kaise improve karta hai?**
Ek sorted structure (InnoDB mein B+Tree) jo column values ko rows se map karta hai, taaki MySQL bina full table scan ke rows dhoondh sake.

**Q2. Clustered vs non-clustered index?**
Clustered index table rows ko index order mein store karta hai (InnoDB primary key, ek table mein ek). Non-clustered alag hota hai aur key + PK pointer store karta hai; table mein kai ho sakte hain.

**Q3. Leftmost-prefix rule samjhao.**
(A, B, C) par composite index A, A+B ya A+B+C wali conditions ke liye usable hai, lekin normally sirf B ya C ke liye nahi.

**Q4. Covering index kya hai?**
Aisa index jisme query ke saare columns hon, taaki query sirf index se answer ho (`Using index`).

**Q5. Dense vs sparse index?**
Dense mein har record ki entry hoti hai; sparse mein sirf kuch records (har block) ki entries hoti hain aur sorted file chahiye.

**Q6. Index kab nahi banana chahiye?**
Chhoti tables, low-cardinality columns, write-heavy tables, ya aise columns par jo WHERE/JOIN/ORDER BY mein kam use hote hain.

## Quick recap

- Indexes kitaab ke index jaise hain: full scan ki jagah fast lookup.
- InnoDB B+Tree use karta hai; values sorted hain, isliye equality, ranges aur sorting fast.
- `CREATE INDEX`, `CREATE UNIQUE INDEX`, `SHOW INDEX`, `DROP INDEX`.
- Composite indexes leftmost-prefix rule follow karte hain; covering indexes table lookup bachate hain.
- InnoDB PK = clustered index; secondary indexes PK store karte hain.
- Indexes space lete hain aur writes slow karte hain; low-cardinality ya chhoti tables par avoid karo.
- `EXPLAIN` se verify karo; text mein word search ke liye FULLTEXT use karo.
