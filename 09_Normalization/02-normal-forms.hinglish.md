# Normal Forms: 1NF, 2NF, 3NF, BCNF samjho

Normalization ek table ko chhote related tables mein todta hai taaki redundancy aur anomalies hatein, step by step 1NF, 2NF, 3NF aur BCNF se.

## Normalization ki zaroorat kyun hai?

Socho ek college office sab kuch ek badi Excel sheet mein rakhta hai: student name, course, instructor, instructor phone. Instructor ka phone number us course ke har student ki row mein dobara type hota hai. Phone change hua toh kisi ko 200 rows theek karni padengi. Ek bhi miss hui toh data khud se hi disagree karne lagta hai.

Normalization columns aur tables ko aise organise karne ka process hai ki **har fact sirf ek jagah store ho**. Ye [functional dependencies](01-functional-dependency.md) par based hai.

## Teen anomalies

Hamara starting table, `enrollment_raw`:

| student_id | student_name | course_id | course_name | instructor | instructor_phone |
|---|---|---|---|---|---|
| 1 | Aman | C1 | DBMS | Mehta | 98100 |
| 1 | Aman | C2 | OS | Kapoor | 98200 |
| 2 | Riya | C1 | DBMS | Mehta | 98100 |
| 3 | Kabir | C3 | CN | Mehta | 98100 |

| Anomaly | Yahan kya galat hota hai |
|---|---|
| Insert | Naya course C4 tab tak add nahi kar sakte jab tak koi student enrol na kare (student_id key ka part hai). |
| Update | Mehta ka phone 3 baar hai; ek row update karo toh baaki purani reh jaati hain. |
| Delete | Agar Riya (kisi course ki akeli student) chali jaaye, toh course aur instructor ki info bhi chali jaati hai. |

## Unnormalized form (UNF)

Repeating groups ya multi-valued cells wala data:

| student_id | student_name | courses |
|---|---|---|
| 1 | Aman | DBMS, OS |
| 2 | Riya | DBMS |

"OS kaun padhta hai?" ye bina string hacks ke query karna mushkil hai.

## First Normal Form (1NF)

**Rule:** har cell mein ek single **atomic** value, koi repeating group nahi, har row unique (key ho).

List ko har course ke liye ek row mein todo. Isse upar wala `enrollment_raw` table milta hai, key `{student_id, course_id}` ke saath.

```sql
-- Bad (not 1NF): searching inside a comma list
SELECT * FROM students_unf WHERE courses LIKE '%OS%';
```

> **Note:** `LIKE '%OS%'` search "MongOS" ya "POS" ko bhi match kar dega. Atomic values aise bugs se bachati hain aur indexes use karne deti hain.

## Second Normal Form (2NF)

**Rule:** 1NF mein ho **aur** koi partial dependency na ho, yaani koi non-prime attribute composite key ke sirf ek part par depend na kare.

`enrollment_raw` ki FDs:

- `student_id → student_name` (partial)
- `course_id → course_name, instructor, instructor_phone` (partial)
- `instructor → instructor_phone`

Partially dependent columns ko unke apne tables mein move karke decompose karo:

**students**

| student_id | student_name |
|---|---|
| 1 | Aman |
| 2 | Riya |
| 3 | Kabir |

**courses**

| course_id | course_name | instructor | instructor_phone |
|---|---|---|---|
| C1 | DBMS | Mehta | 98100 |
| C2 | OS | Kapoor | 98200 |
| C3 | CN | Mehta | 98100 |

**enrollments**

| student_id | course_id |
|---|---|
| 1 | C1 |
| 1 | C2 |
| 2 | C1 |
| 3 | C3 |

> **Tip:** Jis table ki primary key single column hai, wo (agar 1NF mein hai) automatically 2NF mein hota hai.

## Third Normal Form (3NF)

**Rule:** 2NF mein ho **aur** koi transitive dependency na ho: non-prime attributes key par, poori key par, aur sirf key par depend karein.

`courses` mein `course_id → instructor → instructor_phone` transitive hai. Mehta ka phone abhi bhi repeat ho raha hai. Phir se todo:

**courses**

| course_id | course_name | instructor |
|---|---|---|
| C1 | DBMS | Mehta |
| C2 | OS | Kapoor |
| C3 | CN | Mehta |

**instructors**

| instructor | instructor_phone |
|---|---|
| Mehta | 98100 |
| Kapoor | 98200 |

Formal 3NF test: har non-trivial FD X → A ke liye, ya toh X super key ho **ya** A prime attribute ho.

### MySQL mein final schema

```sql
CREATE TABLE students (
  student_id   INT PRIMARY KEY,
  student_name VARCHAR(50) NOT NULL
);

CREATE TABLE instructors (
  instructor       VARCHAR(50) PRIMARY KEY,
  instructor_phone VARCHAR(15)
);

CREATE TABLE courses (
  course_id   CHAR(3) PRIMARY KEY,
  course_name VARCHAR(50) NOT NULL,
  instructor  VARCHAR(50),
  FOREIGN KEY (instructor) REFERENCES instructors(instructor)
);

CREATE TABLE enrollments (
  student_id INT,
  course_id  CHAR(3),
  PRIMARY KEY (student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (course_id)  REFERENCES courses(course_id)
);

-- Joins se original view wapas banao (lossless)
SELECT s.student_name, c.course_name, i.instructor, i.instructor_phone
FROM enrollments e
JOIN students s    ON s.student_id = e.student_id
JOIN courses c     ON c.course_id  = e.course_id
JOIN instructors i ON i.instructor = c.instructor
ORDER BY s.student_id, c.course_id;
```

| student_name | course_name | instructor | instructor_phone |
|---|---|---|---|
| Aman | DBMS | Mehta | 98100 |
| Aman | OS | Kapoor | 98200 |
| Riya | DBMS | Mehta | 98100 |
| Kabir | CN | Mehta | 98100 |

Ab Mehta ka phone ek hi row mein hai. Teeno anomalies khatam. Dekho [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md).

## Boyce-Codd Normal Form (BCNF)

**Rule:** har non-trivial FD X → Y ke liye **X super key hona chahiye**. Ye 3NF se strict hai (koi "A prime hai" wala chhoot nahi).

Example `teaching(student, subject, teacher)`; har teacher ek subject padhata hai, har student ka har subject mein ek teacher hai.

| student | subject | teacher |
|---|---|---|
| Aman | DBMS | Mehta |
| Riya | DBMS | Mehta |
| Aman | OS | Kapoor |
| Kabir | OS | Kapoor |

- Candidate key: `{student, subject}` (aur `{student, teacher}` bhi).
- FD `teacher → subject`: teacher super key nahi hai, par subject prime hai, isliye 3NF pass karta hai lekin **BCNF fail karta hai**.

Decompose: `student_teacher(student, teacher)` aur `teacher_subject(teacher, subject)`.

> **Note:** BCNF decomposition hamesha lossless hota hai par har dependency preserve nahi karta (yahan `{student, subject} → teacher` ab ek table ke andar check nahi ho sakti).

## 4NF aur 5NF (short mein)

| Form | Kya hatata hai | Idea |
|---|---|---|
| 4NF | Multi-valued dependency (MVD) | BCNF + koi X →→ Y nahi jahan do independent lists ek key share karein, jaise `teacher(name, subject, hobby)` ko `(name, subject)` aur `(name, hobby)` mein todna chahiye. |
| 5NF (PJNF) | Join dependency | Table ko aur chhote tables mein nahi tod sakte jo losslessly wapas join hon. Practice mein rare. |

## Comparison table

| Normal form | Condition | Kya hatata hai |
|---|---|---|
| 1NF | Atomic values, unique rows | Repeating groups |
| 2NF | 1NF + no partial dependency | Composite key ke part par dependency |
| 3NF | 2NF + no transitive dependency | Non-key → non-key |
| BCNF | Har determinant super key | Overlapping keys se bachi anomalies |
| 4NF | BCNF + no MVD | Independent multi-valued facts |
| 5NF | 4NF + no join dependency | Cyclic joins se redundancy |

## Lossless join aur dependency preservation

R ko R1 aur R2 mein todne wale achhe decomposition ki do properties:

| Property | Matlab | Test |
|---|---|---|
| Lossless join | R1 ⋈ R2 exactly R wapas de, koi spurious row nahi | Common attributes (R1 ∩ R2) R1 ya R2 ki key hon |
| Dependency preservation | Har original FD kisi ek chhote table ke andar check ho sake | R1, R2 ki FDs ka union saari original FDs imply kare |

Lossless **mandatory** hai. Dependency preservation achha hai: 3NF dono hamesha de sakta hai; BCNF sirf lossless guarantee karta hai.

## Common mistakes

- Sochna ki single-column key ke liye 2NF matter karta hai; partial dependency ke liye composite key chahiye.
- Ek column mein comma-separated IDs store karna ("ek table bach jayega").
- Aise columns par tables todna jo key nahi hain, jisse join par spurious rows aati hain.
- Read-heavy reporting database ko over-normalize karna (dekho [Denormalization](03-denormalization.md)).
- 3NF aur BCNF ki definitions mix kar dena.

## Interview questions

**Q1. Insert, update aur delete anomalies kya hain?**
Redundancy se aane wali problems: unrelated data ke bina insert nahi, kai copies update karni padti hain, row delete karne se doosre facts bhi chale jaate hain.

**Q2. 2NF aur 3NF mein fark?**
2NF composite key par partial dependency hatata hai; 3NF non-key columns ke beech transitive dependency hatata hai.

**Q3. 3NF aur BCNF mein fark?**
3NF mein X → A allowed hai agar A prime ho; BCNF mein har determinant X super key hona chahiye.

**Q4. Lossless decomposition kya hai?**
Decomposed tables ko join karne par exactly original rows milti hain; common column kisi ek table ki key hona chahiye.

**Q5. Kya har BCNF table 3NF mein hota hai?**
Haan. BCNF zyada strict hai, isliye BCNF ⇒ 3NF ⇒ 2NF ⇒ 1NF.

## Quick recap

- Normalization = ek fact ek jagah; ye insert/update/delete anomalies khatam karta hai.
- 1NF atomic values, 2NF no partial dependency, 3NF no transitive dependency.
- BCNF: har determinant super key ho.
- 4NF multi-valued dependency hatata hai, 5NF join dependency.
- Decomposition lossless hona chahiye; dependency preservation bonus hai.
- Mnemonic: "the key (1NF), the whole key (2NF), and nothing but the key (3NF)".
