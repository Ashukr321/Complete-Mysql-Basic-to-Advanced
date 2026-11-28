# Functional Dependency

A functional dependency X → Y means the value of X decides the value of Y. It is the foundation of keys and normalization.

## What is a functional dependency?

Think of a school register. If you know a student's **roll number**, you can tell their **name** and **class** without any doubt. Roll number *decides* name. In DBMS language:

```
roll_no → name
```

This is read as "roll_no functionally determines name" or "name is functionally dependent on roll_no".

**Formal definition:** In a relation R, X → Y holds if any two rows that have the same value of X **must** also have the same value of Y.

| Part | Name | Example |
|---|---|---|
| X (left side) | Determinant | `roll_no` |
| Y (right side) | Dependent | `name` |

## Checking an FD on data

Take this `students` table:

| roll_no | name | dept | hod |
|---|---|---|---|
| 1 | Aman | CSE | Dr. Rao |
| 2 | Riya | ECE | Dr. Sen |
| 3 | Aman | CSE | Dr. Rao |
| 4 | Kabir | CSE | Dr. Rao |

- `roll_no → name` holds (every roll_no is unique).
- `dept → hod` holds (CSE always maps to Dr. Rao).
- `name → roll_no` does **not** hold: "Aman" maps to 1 and 3.

You can test an FD with SQL. If this query returns rows, `dept → hod` is violated:

```sql
-- Find departments that map to more than one HOD
SELECT dept, COUNT(DISTINCT hod) AS hod_count
FROM students
GROUP BY dept
HAVING COUNT(DISTINCT hod) > 1;
```

| dept | hod_count |
|---|---|
| *(no rows)* | |

> **Note:** Data can only *disprove* an FD. An FD is really a rule of the business ("each dept has one HOD"), not something you discover from a few rows.

## Types of functional dependency

### Trivial vs non-trivial

| Type | Rule | Example |
|---|---|---|
| Trivial | Y ⊆ X | `{roll_no, name} → name` |
| Non-trivial | Y ⊄ X | `roll_no → name` |
| Completely non-trivial | X ∩ Y = ∅ | `roll_no → {name, dept}` |

A trivial FD is always true, so it tells us nothing new.

### Full, partial and transitive dependency

Consider `enrollment(student_id, course_id, student_name, course_fee, grade)` with key `{student_id, course_id}`.

| Type | Meaning | Example |
|---|---|---|
| Full | Y depends on the **whole** composite key | `{student_id, course_id} → grade` |
| Partial | Y depends on **part** of the key | `student_id → student_name` |
| Transitive | Non-key depends on another non-key: A → B, B → C so A → C | `emp_id → dept_id → dept_name` |

> **Interview tip:** Partial dependency is removed by 2NF, transitive dependency by 3NF. See [Normal forms](02-normal-forms.md).

## Armstrong's axioms

These rules let us derive new FDs from known ones. They are **sound** (never produce wrong FDs) and **complete** (produce all FDs that follow).

### Primary rules

| Axiom | Rule | Example |
|---|---|---|
| Reflexivity | If Y ⊆ X then X → Y | `{id, name} → name` |
| Augmentation | If X → Y then XZ → YZ | `id → name` gives `{id, dept} → {name, dept}` |
| Transitivity | If X → Y and Y → Z then X → Z | `emp_id → dept_id`, `dept_id → dept_name` gives `emp_id → dept_name` |

### Derived rules

| Rule | Statement |
|---|---|
| Union | X → Y and X → Z ⇒ X → YZ |
| Decomposition | X → YZ ⇒ X → Y and X → Z |
| Pseudo-transitivity | X → Y and WY → Z ⇒ WX → Z |

> **Tip:** Mnemonic "RAT" for the primary three: Reflexivity, Augmentation, Transitivity.

## Attribute closure (X⁺)

The **closure** of X, written X⁺, is the set of all attributes X can determine.

**Algorithm:**

1. Start with result = X.
2. For each FD A → B: if A ⊆ result, add B to result.
3. Repeat until nothing changes.

### Worked example 1

R(A, B, C, D, E), FDs: `A → B`, `B → C`, `C → D`, `D → E`

Find A⁺:

| Step | FD used | Result |
|---|---|---|
| 0 | start | {A} |
| 1 | A → B | {A, B} |
| 2 | B → C | {A, B, C} |
| 3 | C → D | {A, B, C, D} |
| 4 | D → E | {A, B, C, D, E} |

A⁺ contains all attributes, so **A is a candidate key**.

## Finding candidate keys

A **super key** is any X with X⁺ = all attributes. A **candidate key** is a minimal super key (remove any attribute and it stops being a super key). See [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md).

**Shortcut method:**

1. Attributes that never appear on any right side **must** be in every candidate key.
2. Compute the closure of that set. If it covers everything, it is the only candidate key.
3. Otherwise add other attributes one at a time and check.

### Worked example 2

R(A, B, C, D), FDs: `AB → C`, `C → D`, `D → A`

- Right sides: C, D, A. **B** never appears on the right, so B is in every key.
- B⁺ = {B}. Not enough.
- (AB)⁺ = {A, B, C, D} → key.
- (BC)⁺ = {B, C, D, A} → key.
- (BD)⁺ = {B, D, A, C} → key.

Candidate keys: **AB, BC, BD**. Prime attributes: A, B, C, D (all of them).

### Worked example 3 (employees)

`employees(emp_id, name, dept_id, dept_name, salary)` with `emp_id → name, dept_id, salary` and `dept_id → dept_name`.

- emp_id never appears on the right.
- emp_id⁺ = {emp_id, name, dept_id, salary, dept_name} = all.
- Candidate key: **emp_id**. `emp_id → dept_name` is transitive.

## Common mistakes

- Reading `A → B` as "B determines A". The arrow goes from determinant to dependent.
- Concluding an FD holds just because current sample data fits it.
- Forgetting minimality: `{emp_id, name}` is a super key, not a candidate key.
- Thinking `A → B` implies `B → A`. FDs are one-directional.
- Stopping the closure loop too early; always repeat until nothing new is added.

## Interview questions

**Q1. What is a functional dependency?**
A constraint X → Y meaning rows that agree on X must agree on Y.

**Q2. Difference between partial and transitive dependency?**
Partial: a non-key attribute depends on part of a composite key. Transitive: a non-key depends on another non-key attribute.

**Q3. List Armstrong's axioms.**
Reflexivity, augmentation, transitivity. Derived: union, decomposition, pseudo-transitivity.

**Q4. How do you find a candidate key?**
Compute attribute closures; a minimal set whose closure contains all attributes is a candidate key.

**Q5. What is a trivial FD?**
X → Y where Y is a subset of X, e.g. `{id, name} → id`. It is always true.

## Quick recap

- X → Y: same X always means same Y. X is the determinant, Y the dependent.
- Trivial (Y ⊆ X), non-trivial, completely non-trivial (X ∩ Y = ∅).
- Full, partial (part of key), transitive (via a non-key).
- Armstrong: Reflexivity, Augmentation, Transitivity (+ union, decomposition, pseudo-transitivity).
- X⁺ = everything X can determine; X⁺ = all attributes means X is a super key.
- Candidate key = minimal super key; start with attributes never on a right side.
