# MySQL mein Constraints samjho

Constraints columns par rules hain jo galat data ko table mein aane se rokte hain. NOT NULL, UNIQUE, CHECK, DEFAULT, AUTO_INCREMENT, ALTER aur integrity types seekho.

## Constraints kya hain aur kyun use karein

Jab aap bank account kholte ho, form khaali naam, kisi aur ka PAN number, ya 18 se kam age accept nahi karta. Ye validation rules hain. Database mein inhi rules ko **constraints** kehte hain: aisi conditions jo har row ko satisfy karni hi padti hain, aur jinhe MySQL khud enforce karta hai.

Sirf application mein validate kyun nahi?

| Fayda | Explanation |
|---|---|
| Data accuracy | Galat ya adhoora data source par hi reject ho jata hai |
| Rules ek jagah | DB ko hit karne wala har app, script aur admin same rules follow karta hai |
| Consistency | Related tables sync mein rehte hain (foreign keys se) |
| Safety net | Application code ke bugs data corrupt nahi kar sakte |
| Self-documenting | Table definition padhkar business rules samajh aate hain |
| Performance help | PRIMARY KEY aur UNIQUE indexes banate hain jo lookups fast karte hain |

## MySQL mein constraints ke types

| Constraint | Rule | Todne par error |
|---|---|---|
| `NOT NULL` | column NULL nahi ho sakta | 1048 / 1364 |
| `UNIQUE` | do rows ki same value nahi ho sakti (NULLs allowed) | 1062 |
| `PRIMARY KEY` | UNIQUE + NOT NULL, ek table mein ek | 1062 / 1048 |
| `FOREIGN KEY` | value parent table mein exist karni chahiye | 1452 / 1451 |
| `CHECK` | value ko condition satisfy karni chahiye (8.0.16 se enforced) | 3819 |
| `DEFAULT` | value na di ho to ye use hoti hai | koi nahi (khud bhar deta hai) |
| `AUTO_INCREMENT` | automatic sequence number (column attribute) | koi nahi |

PRIMARY KEY aur FOREIGN KEY ka apna topic hai: [Primary and foreign keys](02-primary-and-foreign-keys.md).

## Saare constraints wala ek table

```sql
CREATE TABLE students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,         -- column-level
  name       VARCHAR(50)  NOT NULL,
  email      VARCHAR(100) UNIQUE,
  age        INT          NOT NULL,
  city       VARCHAR(30)  DEFAULT 'Delhi',
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_age CHECK (age >= 18)                -- table-level, naam ke saath
);
```

- **Column-level**: column ke turant baad likha jata hai.
- **Table-level**: saare columns ke baad likha jata hai; kai columns wale constraints ke liye zaroori (jaise `UNIQUE (first_name, phone)`).
- **Naam dena** (`CONSTRAINT chk_age`) errors ko readable banata hai aur baad mein drop karna aasaan karta hai.

Valid inserts:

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

Column mein hamesha value honi chahiye.

```sql
INSERT INTO students (name, email, age) VALUES (NULL, 'x@mail.com', 20);
-- ERROR 1048 (23000): Column 'name' cannot be null

INSERT INTO students (email, age) VALUES ('x@mail.com', 20);
-- ERROR 1364 (HY000): Field 'name' doesn't have a default value   (strict mode)
```

> **Note:** NOT NULL empty string ko nahi rokta. `''` ek value hai. Use rokna ho to `CHECK (name <> '')` add karo.

## UNIQUE

Column (ya columns ke combination) mein duplicates allowed nahi.

```sql
INSERT INTO students (name, email, age) VALUES ('Riya S', 'riya@mail.com', 23);
-- ERROR 1062 (23000): Duplicate entry 'riya@mail.com' for key 'students.email'
```

Pooja aur Arjun dono ka `email = NULL` hai aur ye allowed hai: **UNIQUE multiple NULLs allow karta hai** kyunki NULL, NULL ke barabar nahi hota.

```sql
-- Composite UNIQUE: alag classes mein same roll number chalega, same class mein nahi
CREATE TABLE enrolments (
  class_id INT,
  roll_no  INT,
  UNIQUE (class_id, roll_no)
);
```

UNIQUE constraint background mein ek unique **index** banata hai.

## CHECK

Value ko condition TRUE karni chahiye (ya UNKNOWN, note dekho).

```sql
INSERT INTO students (name, email, age) VALUES ('Dev', 'dev@mail.com', 16);
-- ERROR 3819 (HY000): Check constraint 'chk_age' is violated.
```

Aur examples:

```sql
CREATE TABLE products (
  product_id INT PRIMARY KEY,
  price      DECIMAL(10,2) CHECK (price > 0),
  discount   INT           CHECK (discount BETWEEN 0 AND 90),
  status     VARCHAR(10)   CHECK (status IN ('active', 'inactive')),
  mrp        DECIMAL(10,2),
  CONSTRAINT chk_price_mrp CHECK (price <= mrp)      -- do columns compare karta hai
);
```

> **Note:** CHECK **sirf MySQL 8.0.16 se enforce** hota hai. Purane versions (5.7 aur neeche) mein ye parse hota tha aur chupchaap ignore ho jata tha, ye classic interview question hai.

> **Note:** Result UNKNOWN ho to CHECK pass ho jata hai. Isliye `CHECK (age >= 18)` `age = NULL` allow karta hai. Isi wajah se upar `age` `NOT NULL` bhi hai.

CHECK mein subqueries, `NOW()` jaise non-deterministic functions, ya AUTO_INCREMENT columns use nahi kar sakte.

## DEFAULT

Jab INSERT column ka zikr na kare tab ye value use hoti hai. Riya, Pooja aur Arjun ko isi tarah `city = 'Delhi'` mila.

```sql
INSERT INTO students (name, age, city) VALUES ('Meera', 25, DEFAULT);  -- explicit default
```

MySQL 8.0.13 se parentheses mein expression use kar sakte ho:

```sql
CREATE TABLE sessions (
  session_id BINARY(16) DEFAULT (UUID_TO_BIN(UUID())),
  expires_at DATETIME   DEFAULT (CURRENT_TIMESTAMP + INTERVAL 1 DAY)
);
```

> **Tip:** Agar DEFAULT wale nullable column mein explicitly `NULL` insert karo, to NULL hi milega, default nahi.

## AUTO_INCREMENT

MySQL agla number automatically generate karta hai, ID columns ke liye perfect.

| Rule | Detail |
|---|---|
| Ek table mein ek | Sirf ek AUTO_INCREMENT column |
| Indexed hona chahiye | Aam taur par PRIMARY KEY |
| 1 se start | `ALTER TABLE t AUTO_INCREMENT = 1000;` se badlo |
| Gaps normal hain | Deleted rows, failed inserts aur rollbacks numbers kha jaate hain |
| Last value | `SELECT LAST_INSERT_ID();` aapke session ke last insert ki id deta hai |

```sql
-- Upar ke teen failed inserts ne ids use kar li hongi, isliye agli id 5 ki jagah 8 ho sakti hai
INSERT INTO students (name, age) VALUES ('Meera', 25);
SELECT LAST_INSERT_ID();
```

> **Interview tip:** AUTO_INCREMENT values ke continuous hone par kabhi bharosa mat karo. Ye unique hain, gap-free nahi.

## ALTER se constraints add aur drop karna

| Action | Statement |
|---|---|
| NOT NULL add | `ALTER TABLE students MODIFY city VARCHAR(30) NOT NULL DEFAULT 'Delhi';` |
| NOT NULL hatao | `ALTER TABLE students MODIFY city VARCHAR(30) NULL;` |
| UNIQUE add | `ALTER TABLE students ADD CONSTRAINT uq_name_age UNIQUE (name, age);` |
| UNIQUE drop | `ALTER TABLE students DROP INDEX uq_name_age;` |
| CHECK add | `ALTER TABLE students ADD CONSTRAINT chk_city CHECK (city <> '');` |
| CHECK drop | `ALTER TABLE students DROP CHECK chk_city;` |
| DEFAULT set | `ALTER TABLE students ALTER city SET DEFAULT 'Mumbai';` |
| DEFAULT drop | `ALTER TABLE students ALTER city DROP DEFAULT;` |
| PRIMARY KEY drop | `ALTER TABLE t DROP PRIMARY KEY;` |
| FOREIGN KEY drop | `ALTER TABLE t DROP FOREIGN KEY fk_name;` |

MySQL 8.0.19 se generic `ALTER TABLE t DROP CONSTRAINT name;` kisi bhi named constraint ke liye chalta hai.

> **Note:** `MODIFY` poora column redefine karta hai, isliye uska type, default aur baaki attributes dobara likho, warna wo kho sakte hain.

> **Note:** Agar existing rows pehle se constraint tod rahi hain to constraint add karna fail hoga. Pehle data saaf karo.

Table ke constraints dekho:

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

DBMS theory mein constraints ko is basis par group kiya jata hai ki wo kya protect karte hain:

| Integrity constraint | Kya protect karta hai | MySQL tools | Example |
|---|---|---|---|
| Domain integrity | har value apne column ke liye valid ho | data types, NOT NULL, CHECK, DEFAULT | age ek INT >= 18 hai |
| Entity integrity | har row uniquely identify ho sake | PRIMARY KEY (unique, kabhi NULL nahi) | har student ka alag student_id |
| Referential integrity | relationships asli rows ko point karein | FOREIGN KEY | order ka customer_id customers mein exist kare |
| Key constraint | do rows ki key value same na ho | PRIMARY KEY, UNIQUE | do students ka email same nahi ho sakta |

[Relational model](../01_Database_Fundamentals/07-relational-model.md) aur [Types of keys](03-types-of-keys.md) bhi dekho.

## Common mistakes

- MySQL 5.7 par CHECK use karke sochna ki kaam kar raha hai.
- Bhool jana ki CHECK aur UNIQUE dono NULL ko jaane dete hain; zaroorat ho to NOT NULL lagao.
- `ALTER ... MODIFY` mein DEFAULT ya NOT NULL dobara na likhkar unhe kho dena.
- 8.0.19 se pehle ke versions par UNIQUE ko `DROP CONSTRAINT` se drop karne ki koshish (`DROP INDEX` use karo).
- AUTO_INCREMENT ids mein koi gap na hone ki ummeed.
- Constraints ko naam na dena, jisse `students_chk_1` jaise auto names milte hain jo manage karna mushkil hai.

## Interview questions

**Q1. Constraint kya hai aur kyun use karein?**
Database dwara column values par lagaya gaya rule. Ye data ko accurate aur consistent rakhta hai, chahe koi bhi application likhe.

**Q2. UNIQUE aur NOT NULL mein fark?**
UNIQUE duplicates rokta hai lekin NULLs allow karta hai; NOT NULL NULLs rokta hai lekin duplicates allow karta hai. Dono milkar primary key jaisa behave karte hain.

**Q3. Kya MySQL CHECK constraints enforce karta hai?**
Haan, 8.0.16 se. Pehle ke versions inhe parse karke ignore kar dete the.

**Q4. Kya UNIQUE column mein multiple NULLs ho sakte hain?**
Haan, MySQL mein. NULLs ko ek doosre ke barabar nahi maana jata.

**Q5. Integrity constraints ke types kya hain?**
Domain, entity, referential aur key integrity.

**Q6. Kya AUTO_INCREMENT ek constraint hai?**
Strictly ye ek column attribute hai jo values generate karta hai; iske liye column indexed hona chahiye, aam taur par primary key.

## Quick recap

- Constraints database-enforced rules hain jo galat data reject karte hain.
- NOT NULL NULL rokta hai; UNIQUE duplicates rokta hai lekin kai NULLs allow karta hai.
- CHECK MySQL 8.0.16 se enforced hai aur NULL par pass hota hai.
- DEFAULT missing values bharta hai; 8.0.13 se parentheses mein expressions allowed.
- AUTO_INCREMENT unique ids banata hai, gaps ho sakte hain.
- Constraints add/drop karne ke liye ALTER TABLE; aasaan management ke liye naam do.
- Integrity types: domain, entity, referential, key.
