# Functional Dependency समझें

Functional dependency X → Y का मतलब है कि X की value, Y की value तय करती है। यही keys और normalization की नींव है।

## Functional dependency क्या है?

स्कूल का रजिस्टर सोचिए। अगर आपको किसी छात्र का **roll number** पता है, तो आप बिना शक उसका **name** और **class** बता सकते हैं। Roll number नाम को *तय* करता है। DBMS की भाषा में:

```
roll_no → name
```

इसे पढ़ते हैं "roll_no functionally determines name" या "name, roll_no पर functionally dependent है"।

**औपचारिक परिभाषा:** Relation R में X → Y तब लागू होती है जब कोई भी दो rows जिनकी X value समान है, उनकी Y value भी **ज़रूर** समान हो।

| हिस्सा | नाम | उदाहरण |
|---|---|---|
| X (बायाँ भाग) | Determinant | `roll_no` |
| Y (दायाँ भाग) | Dependent | `name` |

## Data पर FD जाँचना

यह `students` table लीजिए:

| roll_no | name | dept | hod |
|---|---|---|---|
| 1 | Aman | CSE | Dr. Rao |
| 2 | Riya | ECE | Dr. Sen |
| 3 | Aman | CSE | Dr. Rao |
| 4 | Kabir | CSE | Dr. Rao |

- `roll_no → name` लागू है (हर roll_no unique है)।
- `dept → hod` लागू है (CSE हमेशा Dr. Rao से जुड़ा है)।
- `name → roll_no` लागू **नहीं** है: "Aman" 1 और 3 दोनों से जुड़ा है।

FD को SQL से जाँच सकते हैं। अगर यह query rows लौटाए, तो `dept → hod` टूट रही है:

```sql
-- ऐसे departments खोजें जिनके एक से ज़्यादा HOD हैं
SELECT dept, COUNT(DISTINCT hod) AS hod_count
FROM students
GROUP BY dept
HAVING COUNT(DISTINCT hod) > 1;
```

| dept | hod_count |
|---|---|
| *(no rows)* | |

> **Note:** Data केवल FD को *गलत साबित* कर सकता है। FD असल में business का नियम है ("हर dept का एक HOD"), कुछ rows देखकर खोजी जाने वाली चीज़ नहीं।

## Functional dependency के प्रकार

### Trivial बनाम non-trivial

| प्रकार | नियम | उदाहरण |
|---|---|---|
| Trivial | Y ⊆ X | `{roll_no, name} → name` |
| Non-trivial | Y ⊄ X | `roll_no → name` |
| Completely non-trivial | X ∩ Y = ∅ | `roll_no → {name, dept}` |

Trivial FD हमेशा सही होती है, इसलिए कोई नई जानकारी नहीं देती।

### Full, partial और transitive dependency

`enrollment(student_id, course_id, student_name, course_fee, grade)` लीजिए जिसकी key `{student_id, course_id}` है।

| प्रकार | मतलब | उदाहरण |
|---|---|---|
| Full | Y **पूरी** composite key पर निर्भर | `{student_id, course_id} → grade` |
| Partial | Y key के **एक हिस्से** पर निर्भर | `student_id → student_name` |
| Transitive | Non-key दूसरे non-key पर निर्भर: A → B, B → C तो A → C | `emp_id → dept_id → dept_name` |

> **Interview tip:** Partial dependency को 2NF हटाता है, transitive dependency को 3NF। देखें [Normal forms](02-normal-forms.md)।

## Armstrong's axioms

ये नियम ज्ञात FDs से नई FDs निकालने देते हैं। ये **sound** हैं (कभी गलत FD नहीं देते) और **complete** हैं (सभी निकलने वाली FDs देते हैं)।

### मुख्य नियम

| Axiom | नियम | उदाहरण |
|---|---|---|
| Reflexivity | अगर Y ⊆ X तो X → Y | `{id, name} → name` |
| Augmentation | अगर X → Y तो XZ → YZ | `id → name` से `{id, dept} → {name, dept}` |
| Transitivity | अगर X → Y और Y → Z तो X → Z | `emp_id → dept_id`, `dept_id → dept_name` से `emp_id → dept_name` |

### व्युत्पन्न (derived) नियम

| नियम | कथन |
|---|---|
| Union | X → Y और X → Z ⇒ X → YZ |
| Decomposition | X → YZ ⇒ X → Y और X → Z |
| Pseudo-transitivity | X → Y और WY → Z ⇒ WX → Z |

> **Tip:** मुख्य तीन के लिए mnemonic "RAT": Reflexivity, Augmentation, Transitivity।

## Attribute closure (X⁺)

X का **closure**, X⁺, उन सभी attributes का set है जिन्हें X तय कर सकता है।

**Algorithm:**

1. result = X से शुरू करें।
2. हर FD A → B के लिए: अगर A ⊆ result, तो B को result में जोड़ें।
3. तब तक दोहराएँ जब तक कुछ न बदले।

### उदाहरण 1

R(A, B, C, D, E), FDs: `A → B`, `B → C`, `C → D`, `D → E`

A⁺ निकालें:

| Step | FD used | Result |
|---|---|---|
| 0 | start | {A} |
| 1 | A → B | {A, B} |
| 2 | B → C | {A, B, C} |
| 3 | C → D | {A, B, C, D} |
| 4 | D → E | {A, B, C, D, E} |

A⁺ में सभी attributes हैं, इसलिए **A एक candidate key है**।

## Candidate keys खोजना

**Super key** कोई भी X है जिसका X⁺ = सभी attributes। **Candidate key** न्यूनतम (minimal) super key है (कोई भी attribute हटाने पर वह super key नहीं रहती)। देखें [Types of keys](../04_Constraints_and_Keys/03-types-of-keys.md)।

**Shortcut तरीका:**

1. जो attributes किसी भी दाएँ भाग में नहीं आते, वे हर candidate key में **ज़रूर** होंगे।
2. उस set का closure निकालें। अगर सब cover हो गया, तो वही अकेली candidate key है।
3. नहीं तो बाकी attributes एक-एक करके जोड़ें और जाँचें।

### उदाहरण 2

R(A, B, C, D), FDs: `AB → C`, `C → D`, `D → A`

- दाएँ भाग: C, D, A। **B** कभी दाएँ नहीं आता, इसलिए B हर key में होगा।
- B⁺ = {B}। काफ़ी नहीं।
- (AB)⁺ = {A, B, C, D} → key।
- (BC)⁺ = {B, C, D, A} → key।
- (BD)⁺ = {B, D, A, C} → key।

Candidate keys: **AB, BC, BD**। Prime attributes: A, B, C, D (सभी)।

### उदाहरण 3 (employees)

`employees(emp_id, name, dept_id, dept_name, salary)` जहाँ `emp_id → name, dept_id, salary` और `dept_id → dept_name`।

- emp_id कभी दाएँ नहीं आता।
- emp_id⁺ = {emp_id, name, dept_id, salary, dept_name} = सभी।
- Candidate key: **emp_id**। `emp_id → dept_name` transitive है।

## आम गलतियाँ

- `A → B` को "B determines A" पढ़ना। तीर determinant से dependent की ओर जाता है।
- सिर्फ़ मौजूदा sample data फिट होने से मान लेना कि FD लागू है।
- Minimality भूल जाना: `{emp_id, name}` super key है, candidate key नहीं।
- सोचना कि `A → B` से `B → A` भी मिलता है। FDs एक-दिशा वाली होती हैं।
- Closure loop जल्दी रोक देना; तब तक दोहराएँ जब तक कुछ नया न जुड़े।

## Interview questions

**Q1. Functional dependency क्या है?**
एक constraint X → Y जिसका मतलब है कि जो rows X पर सहमत हैं वे Y पर भी सहमत होंगी।

**Q2. Partial और transitive dependency में क्या अंतर है?**
Partial: non-key attribute composite key के एक हिस्से पर निर्भर। Transitive: non-key किसी दूसरे non-key attribute पर निर्भर।

**Q3. Armstrong's axioms बताइए।**
Reflexivity, augmentation, transitivity। Derived: union, decomposition, pseudo-transitivity।

**Q4. Candidate key कैसे खोजते हैं?**
Attribute closures निकालें; जिस minimal set का closure सभी attributes रखे, वह candidate key है।

**Q5. Trivial FD क्या है?**
X → Y जहाँ Y, X का subset हो, जैसे `{id, name} → id`। यह हमेशा सही होती है।

## Quick recap

- X → Y: समान X का मतलब हमेशा समान Y। X determinant है, Y dependent।
- Trivial (Y ⊆ X), non-trivial, completely non-trivial (X ∩ Y = ∅)।
- Full, partial (key का हिस्सा), transitive (non-key के ज़रिए)।
- Armstrong: Reflexivity, Augmentation, Transitivity (+ union, decomposition, pseudo-transitivity)।
- X⁺ = जो कुछ X तय करे; X⁺ = सभी attributes तो X super key है।
- Candidate key = minimal super key; उन attributes से शुरू करें जो दाएँ कभी नहीं आते।
