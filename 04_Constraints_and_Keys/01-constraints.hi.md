# MySQL में Constraints समझें

Constraints columns पर नियम हैं जो गलत data को table में आने से रोकते हैं। NOT NULL, UNIQUE, CHECK, DEFAULT, AUTO_INCREMENT, ALTER और integrity के प्रकार सीखें।

## Constraints क्या हैं और क्यों इस्तेमाल करें

जब आप bank account खोलते हैं, form खाली नाम, किसी और का PAN number, या 18 से कम उम्र स्वीकार नहीं करता। ये validation नियम हैं। Database में इन्हीं नियमों को **constraints** कहते हैं: ऐसी शर्तें जो हर row को पूरी करनी ही पड़ती हैं, और जिन्हें MySQL ख़ुद लागू करता है।

सिर्फ़ application में validate क्यों नहीं?

| फ़ायदा | व्याख्या |
|---|---|
| Data की शुद्धता | गलत या अधूरा data स्रोत पर ही reject हो जाता है |
| नियम एक जगह | DB को इस्तेमाल करने वाला हर app, script और admin एक जैसे नियम मानता है |
| Consistency | जुड़े हुए tables sync में रहते हैं (foreign keys से) |
| सुरक्षा कवच | Application code के bugs data खराब नहीं कर सकते |
| स्वयं-दस्तावेज़ | Table definition पढ़कर business नियम समझ आते हैं |
| Performance में मदद | PRIMARY KEY और UNIQUE indexes बनाते हैं जो lookups तेज़ करते हैं |

## MySQL में constraints के प्रकार

| Constraint | नियम | तोड़ने पर error |
|---|---|---|
| `NOT NULL` | column NULL नहीं हो सकता | 1048 / 1364 |
| `UNIQUE` | दो rows की value एक जैसी नहीं हो सकती (NULLs allowed) | 1062 |
| `PRIMARY KEY` | UNIQUE + NOT NULL, एक table में एक | 1062 / 1048 |
| `FOREIGN KEY` | value parent table में मौजूद होनी चाहिए | 1452 / 1451 |
| `CHECK` | value को शर्त पूरी करनी चाहिए (8.0.16 से लागू) | 3819 |
| `DEFAULT` | value न दी हो तो यह इस्तेमाल होती है | कोई नहीं (ख़ुद भर देता है) |
| `AUTO_INCREMENT` | अपने-आप बनने वाला क्रमांक (column attribute) | कोई नहीं |

PRIMARY KEY और FOREIGN KEY का अपना topic है: [Primary and foreign keys](02-primary-and-foreign-keys.md)।

## सभी constraints वाला एक table

```sql
CREATE TABLE students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,         -- column-level
  name       VARCHAR(50)  NOT NULL,
  email      VARCHAR(100) UNIQUE,
  age        INT          NOT NULL,
  city       VARCHAR(30)  DEFAULT 'Delhi',
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_age CHECK (age >= 18)                -- table-level, नाम के साथ
);
```

- **Column-level**: column के तुरंत बाद लिखा जाता है।
- **Table-level**: सभी columns के बाद लिखा जाता है; कई columns वाले constraints के लिए ज़रूरी (जैसे `UNIQUE (first_name, phone)`)।
- **नाम देना** (`CONSTRAINT chk_age`) errors को पढ़ने योग्य बनाता है और बाद में drop करना आसान करता है।

सही inserts:

```sql
INSERT INTO students (name, email, age)       VALUES ('Riya',  'riya@mail.com', 20);
INSERT INTO students (name, email, age, city) VALUES ('Karan', 'karan@mail.com', 22, 'Pune');
INSERT INTO students (name, email, age)       VALUES ('Pooja', NULL, 19);
INSERT INTO students (name, email, age)       VALUES ('Arjun', NULL, 21);

SELECT student_id, name, email, age, city FROM students;
```

| student_id | name | email | age | city |
|---|---|---|---|---|
| 1 | Riya | riya@mail.com | 20 | Delhi |
| 2 | Karan | karan@mail.com | 22 | Pune |
| 3 | Pooja | NULL | 19 | Delhi |
| 4 | Arjun | NULL | 21 | Delhi |

## NOT NULL

Column में हमेशा value होनी चाहिए।

```sql
INSERT INTO students (name, email, age) VALUES (NULL, 'x@mail.com', 20);
-- ERROR 1048 (23000): Column 'name' cannot be null

INSERT INTO students (email, age) VALUES ('x@mail.com', 20);
-- ERROR 1364 (HY000): Field 'name' doesn't have a default value   (strict mode)
```

> **Note:** NOT NULL खाली string को नहीं रोकता। `''` एक value है। उसे रोकना हो तो `CHECK (name <> '')` जोड़ें।

## UNIQUE

Column (या columns के combination) में duplicates की अनुमति नहीं।

```sql
INSERT INTO students (name, email, age) VALUES ('Riya S', 'riya@mail.com', 23);
-- ERROR 1062 (23000): Duplicate entry 'riya@mail.com' for key 'students.email'
```

Pooja और Arjun दोनों का `email = NULL` है और यह allowed है: **UNIQUE कई NULLs की अनुमति देता है** क्योंकि NULL, NULL के बराबर नहीं होता।

```sql
-- Composite UNIQUE: अलग classes में एक ही roll number चलेगा, एक ही class में नहीं
CREATE TABLE enrolments (
  class_id INT,
  roll_no  INT,
  UNIQUE (class_id, roll_no)
);
```

UNIQUE constraint पीछे से एक unique **index** बनाता है।

## CHECK

Value को शर्त TRUE करनी चाहिए (या UNKNOWN, note देखें)।

```sql
INSERT INTO students (name, email, age) VALUES ('Dev', 'dev@mail.com', 16);
-- ERROR 3819 (HY000): Check constraint 'chk_age' is violated.
```

और उदाहरण:

```sql
CREATE TABLE products (
  product_id INT PRIMARY KEY,
  price      DECIMAL(10,2) CHECK (price > 0),
  discount   INT           CHECK (discount BETWEEN 0 AND 90),
  status     VARCHAR(10)   CHECK (status IN ('active', 'inactive')),
  mrp        DECIMAL(10,2),
  CONSTRAINT chk_price_mrp CHECK (price <= mrp)      -- दो columns compare करता है
);
```

> **Note:** CHECK **सिर्फ़ MySQL 8.0.16 से लागू** होता है। पुराने versions (5.7 और नीचे) में यह parse होता था और चुपचाप ignore हो जाता था, यह classic interview सवाल है।

> **Note:** Result UNKNOWN हो तो CHECK pass हो जाता है। इसलिए `CHECK (age >= 18)` `age = NULL` की अनुमति देता है। इसी वजह से ऊपर `age` `NOT NULL` भी है।

CHECK में subqueries, `NOW()` जैसे non-deterministic functions, या AUTO_INCREMENT columns इस्तेमाल नहीं कर सकते।

## DEFAULT

जब INSERT column का ज़िक्र न करे तब यह value इस्तेमाल होती है। Riya, Pooja और Arjun को इसी तरह `city = 'Delhi'` मिला।

```sql
INSERT INTO students (name, age, city) VALUES ('Meera', 25, DEFAULT);  -- explicit default
```

MySQL 8.0.13 से parentheses में expression इस्तेमाल कर सकते हैं:

```sql
CREATE TABLE sessions (
  session_id BINARY(16) DEFAULT (UUID_TO_BIN(UUID())),
  expires_at DATETIME   DEFAULT (CURRENT_TIMESTAMP + INTERVAL 1 DAY)
);
```

> **Tip:** अगर DEFAULT वाले nullable column में स्पष्ट रूप से `NULL` insert करें, तो NULL ही मिलेगा, default नहीं।

## AUTO_INCREMENT

MySQL अगला number अपने-आप बनाता है, ID columns के लिए एकदम सही।

| नियम | विवरण |
|---|---|
| एक table में एक | सिर्फ़ एक AUTO_INCREMENT column |
| Indexed होना चाहिए | आमतौर पर PRIMARY KEY |
| 1 से शुरू | `ALTER TABLE t AUTO_INCREMENT = 1000;` से बदलें |
| Gaps सामान्य हैं | Deleted rows, failed inserts और rollbacks numbers खा जाते हैं |
| आख़िरी value | `SELECT LAST_INSERT_ID();` आपके session के आख़िरी insert की id देता है |

```sql
-- ऊपर के तीन failed inserts ने ids ले ली होंगी, इसलिए अगली id 5 की जगह 8 हो सकती है
INSERT INTO students (name, age) VALUES ('Meera', 25);
SELECT LAST_INSERT_ID();
```

> **Interview tip:** AUTO_INCREMENT values के लगातार होने पर कभी भरोसा न करें। ये unique हैं, gap-free नहीं।

## ALTER से constraints जोड़ना और हटाना

| काम | Statement |
|---|---|
| NOT NULL जोड़ें | `ALTER TABLE students MODIFY city VARCHAR(30) NOT NULL DEFAULT 'Delhi';` |
| NOT NULL हटाएँ | `ALTER TABLE students MODIFY city VARCHAR(30) NULL;` |
| UNIQUE जोड़ें | `ALTER TABLE students ADD CONSTRAINT uq_name_age UNIQUE (name, age);` |
| UNIQUE हटाएँ | `ALTER TABLE students DROP INDEX uq_name_age;` |
| CHECK जोड़ें | `ALTER TABLE students ADD CONSTRAINT chk_city CHECK (city <> '');` |
| CHECK हटाएँ | `ALTER TABLE students DROP CHECK chk_city;` |
| DEFAULT set करें | `ALTER TABLE students ALTER city SET DEFAULT 'Mumbai';` |
| DEFAULT हटाएँ | `ALTER TABLE students ALTER city DROP DEFAULT;` |
| PRIMARY KEY हटाएँ | `ALTER TABLE t DROP PRIMARY KEY;` |
| FOREIGN KEY हटाएँ | `ALTER TABLE t DROP FOREIGN KEY fk_name;` |

MySQL 8.0.19 से generic `ALTER TABLE t DROP CONSTRAINT name;` किसी भी नाम वाले constraint के लिए चलता है।

> **Note:** `MODIFY` पूरा column फिर से define करता है, इसलिए उसका type, default और बाकी attributes दोबारा लिखें, वरना वे खो सकते हैं।

> **Note:** अगर मौजूदा rows पहले से constraint तोड़ रही हैं तो constraint जोड़ना fail होगा। पहले data साफ़ करें।

Table के constraints देखें:

```sql
SHOW CREATE TABLE students;

SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_schema = DATABASE() AND table_name = 'students';
```

| constraint_name | constraint_type |
|---|---|
| PRIMARY | PRIMARY KEY |
| email | UNIQUE |
| chk_age | CHECK |

## Integrity constraints (DBMS theory)

DBMS theory में constraints को इस आधार पर बाँटा जाता है कि वे क्या सुरक्षित रखते हैं:

| Integrity constraint | क्या सुरक्षित रखता है | MySQL tools | उदाहरण |
|---|---|---|---|
| Domain integrity | हर value अपने column के लिए सही हो | data types, NOT NULL, CHECK, DEFAULT | age एक INT >= 18 है |
| Entity integrity | हर row को अलग पहचाना जा सके | PRIMARY KEY (unique, कभी NULL नहीं) | हर student का अलग student_id |
| Referential integrity | relationships असली rows की ओर इशारा करें | FOREIGN KEY | order का customer_id customers में मौजूद हो |
| Key constraint | दो rows की key value एक न हो | PRIMARY KEY, UNIQUE | दो students का email एक नहीं हो सकता |

[Relational model](../01_Database_Fundamentals/07-relational-model.md) और [Types of keys](03-types-of-keys.md) भी देखें।

## Common mistakes

- MySQL 5.7 पर CHECK इस्तेमाल करके सोचना कि यह काम कर रहा है।
- भूल जाना कि CHECK और UNIQUE दोनों NULL को जाने देते हैं; ज़रूरत हो तो NOT NULL लगाएँ।
- `ALTER ... MODIFY` में DEFAULT या NOT NULL दोबारा न लिखकर उन्हें खो देना।
- 8.0.19 से पहले के versions पर UNIQUE को `DROP CONSTRAINT` से हटाने की कोशिश (`DROP INDEX` इस्तेमाल करें)।
- AUTO_INCREMENT ids में कोई gap न होने की उम्मीद।
- Constraints को नाम न देना, जिससे `students_chk_1` जैसे auto नाम मिलते हैं जिन्हें संभालना मुश्किल है।

## Interview questions

**Q1. Constraint क्या है और क्यों इस्तेमाल करें?**
Database द्वारा column values पर लगाया गया नियम। यह data को सही और consistent रखता है, चाहे कोई भी application लिखे।

**Q2. UNIQUE और NOT NULL में फ़र्क?**
UNIQUE duplicates रोकता है लेकिन NULLs की अनुमति देता है; NOT NULL NULLs रोकता है लेकिन duplicates की अनुमति देता है। दोनों मिलकर primary key जैसा व्यवहार करते हैं।

**Q3. क्या MySQL CHECK constraints लागू करता है?**
हाँ, 8.0.16 से। पहले के versions इन्हें parse करके ignore कर देते थे।

**Q4. क्या UNIQUE column में कई NULLs हो सकते हैं?**
हाँ, MySQL में। NULLs को एक-दूसरे के बराबर नहीं माना जाता।

**Q5. Integrity constraints के प्रकार क्या हैं?**
Domain, entity, referential और key integrity।

**Q6. क्या AUTO_INCREMENT एक constraint है?**
सख़्ती से यह एक column attribute है जो values बनाता है; इसके लिए column indexed होना चाहिए, आमतौर पर primary key।

## Quick recap

- Constraints database द्वारा लागू नियम हैं जो गलत data reject करते हैं।
- NOT NULL NULL रोकता है; UNIQUE duplicates रोकता है लेकिन कई NULLs की अनुमति देता है।
- CHECK MySQL 8.0.16 से लागू है और NULL पर pass होता है।
- DEFAULT खाली values भरता है; 8.0.13 से parentheses में expressions allowed।
- AUTO_INCREMENT unique ids बनाता है, gaps हो सकते हैं।
- Constraints जोड़ने/हटाने के लिए ALTER TABLE; आसान प्रबंधन के लिए नाम दें।
- Integrity के प्रकार: domain, entity, referential, key।
