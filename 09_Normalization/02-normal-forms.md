# Normal Forms: 1NF, 2NF, 3NF, BCNF

Normalization splits a table into smaller related tables to remove redundancy and anomalies, step by step through 1NF, 2NF, 3NF and BCNF.

## Why do we need normalization?

Imagine a college office that keeps everything in one giant Excel sheet: student name, course, instructor, instructor phone. The instructor's phone number is typed again on every row of every student in that course. When the phone changes, someone must fix 200 rows. Miss one and the data now disagrees with itself.

Normalization is the process of organising columns and tables so that **each fact is stored in exactly one place**. It is driven by [functional dependencies](01-functional-dependency.md).

## The three anomalies

Our starting table, `enrollment_raw`:

| student_id | student_name | course_id | course_name | instructor | instructor_phone |
|---|---|---|---|---|---|
| 1 | Aman | C1 | DBMS | Mehta | 98100 |
| 1 | Aman | C2 | OS | Kapoor | 98200 |
| 2 | Riya | C1 | DBMS | Mehta | 98100 |
| 3 | Kabir | C3 | CN | Mehta | 98100 |

| Anomaly | What goes wrong here |
|---|---|
| Insert | Cannot add a new course C4 until some student enrols (student_id is part of the key). |
| Update | Mehta's phone appears 3 times; updating one row leaves the others stale. |
| Delete | If Riya (the only student in some course) leaves, we lose the course and instructor info too. |

## Unnormalized form (UNF)

Data with repeating groups or multi-valued cells:

| student_id | student_name | courses |
|---|---|---|
| 1 | Aman | DBMS, OS |
| 2 | Riya | DBMS |

You cannot easily query "who studies OS?" without string hacks.

## First Normal Form (1NF)

**Rule:** every cell holds a single **atomic** value, no repeating groups, each row unique (has a key).

Split the list into one row per course. This gives the `enrollment_raw` table above, with key `{student_id, course_id}`.

```sql
-- Bad (not 1NF): searching inside a comma list
SELECT * FROM students_unf WHERE courses LIKE '%OS%';
```

> **Note:** A `LIKE '%OS%'` search would also match "MongOS" or "POS". Atomic values avoid such bugs and allow indexes.

## Second Normal Form (2NF)

**Rule:** in 1NF **and** no partial dependency, i.e. no non-prime attribute depends on only part of a composite key.

FDs in `enrollment_raw`:

- `student_id → student_name` (partial)
- `course_id → course_name, instructor, instructor_phone` (partial)
- `instructor → instructor_phone`

Decompose by moving partially dependent columns to their own tables:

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

> **Tip:** A table whose primary key is a single column is automatically in 2NF (if it is in 1NF).

## Third Normal Form (3NF)

**Rule:** in 2NF **and** no transitive dependency: non-prime attributes must depend on the key, the whole key, and nothing but the key.

In `courses`, `course_id → instructor → instructor_phone` is transitive. Mehta's phone is still repeated. Split again:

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

Formal 3NF test: for every non-trivial FD X → A, either X is a super key **or** A is a prime attribute.

### Final schema in MySQL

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

-- Rebuild the original view with joins (lossless)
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

Now Mehta's phone lives in one row. All three anomalies are gone. See [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md).

## Boyce-Codd Normal Form (BCNF)

**Rule:** for every non-trivial FD X → Y, **X must be a super key**. Stricter than 3NF (no "A is prime" escape).

Example `teaching(student, subject, teacher)`; each teacher teaches one subject, each student has one teacher per subject.

| student | subject | teacher |
|---|---|---|
| Aman | DBMS | Mehta |
| Riya | DBMS | Mehta |
| Aman | OS | Kapoor |
| Kabir | OS | Kapoor |

- Candidate key: `{student, subject}` (also `{student, teacher}`).
- FD `teacher → subject`: teacher is not a super key, but subject is prime, so it passes 3NF yet **fails BCNF**.

Decompose: `student_teacher(student, teacher)` and `teacher_subject(teacher, subject)`.

> **Note:** BCNF decomposition is always lossless but may not preserve every dependency (here `{student, subject} → teacher` can no longer be checked inside one table).

## 4NF and 5NF (brief)

| Form | Removes | Idea |
|---|---|---|
| 4NF | Multi-valued dependency (MVD) | BCNF + no X →→ Y where two independent lists share a key, e.g. `teacher(name, subject, hobby)` should split into `(name, subject)` and `(name, hobby)`. |
| 5NF (PJNF) | Join dependency | Table cannot be split further into smaller tables that join back losslessly. Rare in practice. |

## Comparison table

| Normal form | Condition | Removes |
|---|---|---|
| 1NF | Atomic values, unique rows | Repeating groups |
| 2NF | 1NF + no partial dependency | Dependency on part of composite key |
| 3NF | 2NF + no transitive dependency | Non-key → non-key |
| BCNF | Every determinant is a super key | Remaining anomalies from overlapping keys |
| 4NF | BCNF + no MVD | Independent multi-valued facts |
| 5NF | 4NF + no join dependency | Redundancy from cyclic joins |

## Lossless join and dependency preservation

Two properties of a good decomposition of R into R1 and R2:

| Property | Meaning | Test |
|---|---|---|
| Lossless join | R1 ⋈ R2 gives back exactly R, no spurious rows | Common attributes (R1 ∩ R2) must be a key of R1 or R2 |
| Dependency preservation | Every original FD can be checked inside a single smaller table | Union of FDs in R1, R2 implies all original FDs |

Lossless is **mandatory**. Dependency preservation is desirable: 3NF can always achieve both; BCNF guarantees only lossless.

## Common mistakes

- Thinking 2NF matters for single-column keys; partial dependency needs a composite key.
- Storing comma-separated IDs in a column ("it saves a table").
- Splitting tables on columns that are not keys, causing spurious rows on join.
- Over-normalizing a reporting database where reads dominate (see [Denormalization](03-denormalization.md)).
- Mixing up 3NF and BCNF definitions.

## Interview questions

**Q1. What are insert, update and delete anomalies?**
Problems from redundancy: can't insert without unrelated data, must update many copies, deleting a row loses other facts.

**Q2. Difference between 2NF and 3NF?**
2NF removes partial dependency on a composite key; 3NF removes transitive dependency between non-key columns.

**Q3. Difference between 3NF and BCNF?**
3NF allows X → A when A is prime; BCNF requires every determinant X to be a super key.

**Q4. What is a lossless decomposition?**
Joining the decomposed tables returns exactly the original rows; the common column must be a key in one table.

**Q5. Is every BCNF table in 3NF?**
Yes. BCNF is stricter, so BCNF ⇒ 3NF ⇒ 2NF ⇒ 1NF.

## Quick recap

- Normalization = one fact in one place; it kills insert/update/delete anomalies.
- 1NF atomic values, 2NF no partial dependency, 3NF no transitive dependency.
- BCNF: every determinant is a super key.
- 4NF removes multi-valued dependency, 5NF removes join dependency.
- Decomposition must be lossless; dependency preservation is a bonus.
- Mnemonic: "the key (1NF), the whole key (2NF), and nothing but the key (3NF)".
