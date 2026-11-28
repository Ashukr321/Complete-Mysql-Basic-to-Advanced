# Functional Dependency ko samjho

Functional dependency X → Y ka matlab hai X ki value Y ki value decide karti hai. Yahi keys aur normalization ki neev hai.

## Functional dependency kya hoti hai?

School register socho. Agar aapko student ka **roll number** pata hai, toh aap bina doubt ke uska **name** aur **class** bata sakte ho. Roll number name ko *decide* karta hai. DBMS ki language mein:

```
roll_no → name
```

Isse padhte hain "roll_no functionally determines name" ya "name, roll_no par functionally dependent hai".

**Formal definition:** Relation R mein X → Y tab hold karti hai jab koi bhi do rows jinki X value same hai, unki Y value bhi **zaroor** same ho.

| Part | Naam | Example |
|---|---|---|
| X (left side) | Determinant | `roll_no` |
| Y (right side) | Dependent | `name` |

## Data par FD check karna

Ye `students` table lo:

| roll_no | name | dept | hod |
|---|---|---|---|
| 1 | Aman | CSE | Dr. Rao |
| 2 | Riya | ECE | Dr. Sen |
| 3 | Aman | CSE | Dr. Rao |
| 4 | Kabir | CSE | Dr. Rao |

- `roll_no → name` hold karti hai (har roll_no unique hai).
- `dept → hod` hold karti hai (CSE hamesha Dr. Rao se map hota hai).
- `name → roll_no` hold **nahi** karti: "Aman" 1 aur 3 dono se map hai.

FD ko SQL se test kar sakte ho. Agar ye query rows return kare, toh `dept → hod` violate ho rahi hai:

```sql
-- Aise departments dhundo jinke ek se zyada HOD hain
SELECT dept, COUNT(DISTINCT hod) AS hod_count
FROM students
GROUP BY dept
HAVING COUNT(DISTINCT hod) > 1;
```

| dept | hod_count |
|---|---|
| *(no rows)* | |

> **Note:** Data sirf FD ko *galat sabit* kar sakta hai. FD asal mein business ka rule hai ("har dept ka ek HOD"), kuch rows dekh kar discover karne wali cheez nahi.

## Functional dependency ke types

### Trivial vs non-trivial

| Type | Rule | Example |
|---|---|---|
| Trivial | Y ⊆ X | `{roll_no, name} → name` |
| Non-trivial | Y ⊄ X | `roll_no → name` |
| Completely non-trivial | X ∩ Y = ∅ | `roll_no → {name, dept}` |

Trivial FD hamesha true hoti hai, isliye koi nayi info nahi deti.

### Full, partial aur transitive dependency

`enrollment(student_id, course_id, student_name, course_fee, grade)` lo jiski key `{student_id, course_id}` hai.

| Type | Matlab | Example |
|---|---|---|
| Full | Y **poori** composite key par depend kare | `{student_id, course_id} → grade` |
| Partial | Y key ke **ek part** par depend kare | `student_id → student_name` |
| Transitive | Non-key doosre non-key par depend kare: A → B, B → C toh A → C | `emp_id → dept_id → dept_name` |

> **Interview tip:** Partial dependency 2NF hatata hai, transitive dependency 3NF. Dekho [Normal forms](02-normal-forms.md).

## Armstrong's axioms

Ye rules known FDs se nayi FDs derive karne dete hain. Ye **sound** hain (kabhi galat FD nahi dete) aur **complete** hain (saari follow hone wali FDs de dete hain).

### Primary rules

| Axiom | Rule | Example |
|---|---|---|
| Reflexivity | Agar Y ⊆ X toh X → Y | `{id, name} → name` |
| Augmentation | Agar X → Y toh XZ → YZ | `id → name` se `{id, dept} → {name, dept}` |
| Transitivity | Agar X → Y aur Y → Z toh X → Z | `emp_id → dept_id`, `dept_id → dept_name` se `emp_id → dept_name` |

### Derived rules

| Rule | Statement |
|---|---|
| Union | X → Y aur X → Z ⇒ X → YZ |
| Decomposition | X → YZ ⇒ X → Y aur X → Z |
| Pseudo-transitivity | X → Y aur WY → Z ⇒ WX → Z |

> **Tip:** Primary teen ke liye mnemonic "RAT": Reflexivity, Augmentation, Transitivity.

## Attribute closure (X⁺)

X ka **closure**, X⁺, un saare attributes ka set hai jo X determine kar sakta hai.

**Algorithm:**

1. result = X se shuru karo.
2. Har FD A → B ke liye: agar A ⊆ result, toh B ko result mein add karo.
3. Tab tak repeat karo jab tak kuch change na ho.

### Worked example 1

R(A, B, C, D, E), FDs: `A → B`, `B → C`, `C → D`, `D → E`

A⁺ nikalo:

| Step | FD used | Result |
|---|---|---|
| 0 | start | {A} |
| 1 | A → B | {A, B} |
| 2 | B → C | {A, B, C} |
| 3 | C → D | {A, B, C, D} |
| 4 | D → E | {A, B, C, D, E} |

A⁺ mein saare attributes hain, isliye **A ek candidate key hai**.

## Candidate keys dhundna

**Super key** koi bhi X hai jiska X⁺ = saare attributes. **Candidate key** minimal super key hai (koi bhi attribute hatao toh super key nahi rehti). Dekho [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md).

**Shortcut method:**

1. Jo attributes kisi bhi right side par nahi aate, wo har candidate key mein **zaroor** honge.
2. Us set ka closure nikalo. Agar sab cover ho gaya, toh wahi akeli candidate key hai.
3. Warna baaki attributes ek-ek karke add karo aur check karo.

### Worked example 2

R(A, B, C, D), FDs: `AB → C`, `C → D`, `D → A`

- Right sides: C, D, A. **B** kabhi right par nahi aata, toh B har key mein hoga.
- B⁺ = {B}. Kaafi nahi.
- (AB)⁺ = {A, B, C, D} → key.
- (BC)⁺ = {B, C, D, A} → key.
- (BD)⁺ = {B, D, A, C} → key.

Candidate keys: **AB, BC, BD**. Prime attributes: A, B, C, D (saare).

### Worked example 3 (employees)

`employees(emp_id, name, dept_id, dept_name, salary)` jahan `emp_id → name, dept_id, salary` aur `dept_id → dept_name`.

- emp_id kabhi right par nahi aata.
- emp_id⁺ = {emp_id, name, dept_id, salary, dept_name} = sab.
- Candidate key: **emp_id**. `emp_id → dept_name` transitive hai.

## Common mistakes

- `A → B` ko "B determines A" padhna. Arrow determinant se dependent ki taraf jata hai.
- Sirf current sample data fit hone se maan lena ki FD hold karti hai.
- Minimality bhool jana: `{emp_id, name}` super key hai, candidate key nahi.
- Sochna ki `A → B` se `B → A` bhi milta hai. FDs one-directional hoti hain.
- Closure loop jaldi rok dena; tab tak repeat karo jab tak kuch naya add na ho.

## Interview questions

**Q1. Functional dependency kya hai?**
Ek constraint X → Y jiska matlab hai jo rows X par agree karti hain wo Y par bhi agree karengi.

**Q2. Partial aur transitive dependency mein kya fark hai?**
Partial: non-key attribute composite key ke ek part par depend kare. Transitive: non-key doosre non-key attribute par depend kare.

**Q3. Armstrong's axioms batao.**
Reflexivity, augmentation, transitivity. Derived: union, decomposition, pseudo-transitivity.

**Q4. Candidate key kaise dhundte ho?**
Attribute closures nikalo; jis minimal set ka closure saare attributes contain kare wo candidate key hai.

**Q5. Trivial FD kya hai?**
X → Y jahan Y, X ka subset ho, jaise `{id, name} → id`. Ye hamesha true hoti hai.

## Quick recap

- X → Y: same X ka matlab hamesha same Y. X determinant hai, Y dependent.
- Trivial (Y ⊆ X), non-trivial, completely non-trivial (X ∩ Y = ∅).
- Full, partial (key ka part), transitive (non-key ke through).
- Armstrong: Reflexivity, Augmentation, Transitivity (+ union, decomposition, pseudo-transitivity).
- X⁺ = jo kuch X determine kare; X⁺ = saare attributes toh X super key hai.
- Candidate key = minimal super key; un attributes se shuru karo jo right side par kabhi nahi aate.
