# Normal Forms: 1NF, 2NF, 3NF, BCNF समझें

Normalization एक table को छोटे जुड़े हुए tables में तोड़ता है ताकि redundancy और anomalies हटें, क्रम से 1NF, 2NF, 3NF और BCNF द्वारा।

## Normalization की ज़रूरत क्यों है?

मान लीजिए एक कॉलेज ऑफ़िस सब कुछ एक बड़ी Excel sheet में रखता है: student name, course, instructor, instructor phone। Instructor का phone number उस course के हर छात्र की row में दोबारा लिखा जाता है। Phone बदला तो किसी को 200 rows ठीक करनी होंगी। एक भी छूटी तो data खुद से ही असहमत हो जाता है।

Normalization columns और tables को ऐसे व्यवस्थित करने की प्रक्रिया है कि **हर तथ्य केवल एक जगह store हो**। यह [functional dependencies](01-functional-dependency.md) पर आधारित है।

## तीन anomalies

हमारा शुरुआती table, `enrollment_raw`:

| student_id | student_name | course_id | course_name | instructor | instructor_phone |
|---|---|---|---|---|---|
| 1 | Aman | C1 | DBMS | Mehta | 98100 |
| 1 | Aman | C2 | OS | Kapoor | 98200 |
| 2 | Riya | C1 | DBMS | Mehta | 98100 |
| 3 | Kabir | C3 | CN | Mehta | 98100 |

| Anomaly | यहाँ क्या गलत होता है |
|---|---|
| Insert | नया course C4 तब तक नहीं जोड़ सकते जब तक कोई छात्र enrol न करे (student_id key का हिस्सा है)। |
| Update | Mehta का phone 3 बार है; एक row update करें तो बाकी पुरानी रह जाती हैं। |
| Delete | अगर Riya (किसी course की अकेली छात्रा) चली जाए, तो course और instructor की जानकारी भी चली जाती है। |

## Unnormalized form (UNF)

Repeating groups या multi-valued cells वाला data:

| student_id | student_name | courses |
|---|---|---|
| 1 | Aman | DBMS, OS |
| 2 | Riya | DBMS |

"OS कौन पढ़ता है?" यह string hacks के बिना query करना मुश्किल है।

## First Normal Form (1NF)

**नियम:** हर cell में एक ही **atomic** value, कोई repeating group नहीं, हर row unique (key हो)।

सूची को हर course के लिए एक row में तोड़ें। इससे ऊपर वाला `enrollment_raw` table मिलता है, key `{student_id, course_id}` के साथ।

```sql
-- Bad (not 1NF): searching inside a comma list
SELECT * FROM students_unf WHERE courses LIKE '%OS%';
```

> **Note:** `LIKE '%OS%'` search "MongOS" या "POS" को भी match कर देगा। Atomic values ऐसे bugs से बचाती हैं और indexes इस्तेमाल करने देती हैं।

## Second Normal Form (2NF)

**नियम:** 1NF में हो **और** कोई partial dependency न हो, यानी कोई non-prime attribute composite key के केवल एक हिस्से पर निर्भर न हो।

`enrollment_raw` की FDs:

- `student_id → student_name` (partial)
- `course_id → course_name, instructor, instructor_phone` (partial)
- `instructor → instructor_phone`

Partially dependent columns को उनके अपने tables में ले जाकर decompose करें:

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

> **Tip:** जिस table की primary key एक ही column है, वह (अगर 1NF में है) अपने आप 2NF में होता है।

## Third Normal Form (3NF)

**नियम:** 2NF में हो **और** कोई transitive dependency न हो: non-prime attributes key पर, पूरी key पर, और केवल key पर निर्भर हों।

`courses` में `course_id → instructor → instructor_phone` transitive है। Mehta का phone अब भी दोहराया जा रहा है। फिर से तोड़ें:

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

औपचारिक 3NF जाँच: हर non-trivial FD X → A के लिए, या तो X super key हो **या** A prime attribute हो।

### MySQL में अंतिम schema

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

-- Joins से मूल view दोबारा बनाएँ (lossless)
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

अब Mehta का phone एक ही row में है। तीनों anomalies खत्म। देखें [INNER JOIN](../06_Joins_and_Set_Operations/02-inner-join.md)।

## Boyce-Codd Normal Form (BCNF)

**नियम:** हर non-trivial FD X → Y के लिए **X super key होना चाहिए**। यह 3NF से सख्त है (कोई "A prime है" वाली छूट नहीं)।

उदाहरण `teaching(student, subject, teacher)`; हर teacher एक subject पढ़ाता है, हर छात्र का हर subject में एक teacher है।

| student | subject | teacher |
|---|---|---|
| Aman | DBMS | Mehta |
| Riya | DBMS | Mehta |
| Aman | OS | Kapoor |
| Kabir | OS | Kapoor |

- Candidate key: `{student, subject}` (और `{student, teacher}` भी)।
- FD `teacher → subject`: teacher super key नहीं है, पर subject prime है, इसलिए 3NF पास करता है लेकिन **BCNF फेल करता है**।

Decompose: `student_teacher(student, teacher)` और `teacher_subject(teacher, subject)`।

> **Note:** BCNF decomposition हमेशा lossless होता है पर हर dependency preserve नहीं करता (यहाँ `{student, subject} → teacher` अब एक table के अंदर जाँची नहीं जा सकती)।

## 4NF और 5NF (संक्षेप में)

| Form | क्या हटाता है | विचार |
|---|---|---|
| 4NF | Multi-valued dependency (MVD) | BCNF + कोई X →→ Y नहीं जहाँ दो स्वतंत्र सूचियाँ एक key साझा करें, जैसे `teacher(name, subject, hobby)` को `(name, subject)` और `(name, hobby)` में तोड़ना चाहिए। |
| 5NF (PJNF) | Join dependency | Table को और छोटे tables में नहीं तोड़ सकते जो losslessly वापस join हों। व्यवहार में दुर्लभ। |

## तुलना table

| Normal form | शर्त | क्या हटाता है |
|---|---|---|
| 1NF | Atomic values, unique rows | Repeating groups |
| 2NF | 1NF + no partial dependency | Composite key के हिस्से पर निर्भरता |
| 3NF | 2NF + no transitive dependency | Non-key → non-key |
| BCNF | हर determinant super key | Overlapping keys से बची anomalies |
| 4NF | BCNF + no MVD | स्वतंत्र multi-valued तथ्य |
| 5NF | 4NF + no join dependency | Cyclic joins से redundancy |

## Lossless join और dependency preservation

R को R1 और R2 में तोड़ने वाले अच्छे decomposition के दो गुण:

| गुण | मतलब | जाँच |
|---|---|---|
| Lossless join | R1 ⋈ R2 बिल्कुल R वापस दे, कोई नकली (spurious) row नहीं | Common attributes (R1 ∩ R2) R1 या R2 की key हों |
| Dependency preservation | हर मूल FD किसी एक छोटे table के अंदर जाँची जा सके | R1, R2 की FDs का union सभी मूल FDs imply करे |

Lossless **अनिवार्य** है। Dependency preservation अच्छा है: 3NF दोनों हमेशा दे सकता है; BCNF केवल lossless की गारंटी देता है।

## आम गलतियाँ

- सोचना कि single-column key के लिए 2NF मायने रखता है; partial dependency के लिए composite key चाहिए।
- एक column में comma-separated IDs रखना ("एक table बच जाएगा")।
- ऐसे columns पर tables तोड़ना जो key नहीं हैं, जिससे join पर spurious rows आती हैं।
- Read-heavy reporting database को ज़रूरत से ज़्यादा normalize करना (देखें [Denormalization](03-denormalization.md))।
- 3NF और BCNF की परिभाषाएँ मिला देना।

## Interview questions

**Q1. Insert, update और delete anomalies क्या हैं?**
Redundancy से आने वाली समस्याएँ: असंबंधित data के बिना insert नहीं, कई copies update करनी पड़ती हैं, row delete करने से दूसरे तथ्य भी चले जाते हैं।

**Q2. 2NF और 3NF में अंतर?**
2NF composite key पर partial dependency हटाता है; 3NF non-key columns के बीच transitive dependency हटाता है।

**Q3. 3NF और BCNF में अंतर?**
3NF में X → A की अनुमति है अगर A prime हो; BCNF में हर determinant X super key होना चाहिए।

**Q4. Lossless decomposition क्या है?**
Decomposed tables को join करने पर बिल्कुल मूल rows मिलती हैं; common column किसी एक table की key होना चाहिए।

**Q5. क्या हर BCNF table 3NF में होता है?**
हाँ। BCNF ज़्यादा सख्त है, इसलिए BCNF ⇒ 3NF ⇒ 2NF ⇒ 1NF।

## Quick recap

- Normalization = एक तथ्य एक जगह; यह insert/update/delete anomalies खत्म करता है।
- 1NF atomic values, 2NF no partial dependency, 3NF no transitive dependency।
- BCNF: हर determinant super key हो।
- 4NF multi-valued dependency हटाता है, 5NF join dependency।
- Decomposition lossless होना चाहिए; dependency preservation बोनस है।
- Mnemonic: "the key (1NF), the whole key (2NF), and nothing but the key (3NF)"।
