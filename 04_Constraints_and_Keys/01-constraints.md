# Constraints in MySQL

Constraints are rules on columns that stop bad data from entering a table. Learn NOT NULL, UNIQUE, CHECK, DEFAULT, AUTO_INCREMENT, ALTER and integrity types.

## What are constraints and why use them

When you open a bank account, the form will not accept an empty name, a PAN number that already belongs to someone else, or an age below 18. Those are validation rules. In a database, the same rules are called **constraints**: conditions that every row must satisfy, enforced by MySQL itself.

Why not just validate in the application?

| Benefit | Explanation |
|---|---|
| Data accuracy | Wrong or incomplete data is rejected at the source |
| One place for rules | Every app, script and admin hitting the DB follows the same rules |
| Consistency | Related tables stay in sync (with foreign keys) |
| Safety net | Bugs in application code cannot corrupt data |
| Self-documenting | Reading the table definition tells you the business rules |
| Performance help | PRIMARY KEY and UNIQUE create indexes that speed up lookups |

## Types of constraints in MySQL

| Constraint | Rule | Error when broken |
|---|---|---|
| `NOT NULL` | column cannot be NULL | 1048 / 1364 |
| `UNIQUE` | no two rows have the same value (NULLs allowed) | 1062 |
| `PRIMARY KEY` | UNIQUE + NOT NULL, one per table | 1062 / 1048 |
| `FOREIGN KEY` | value must exist in the parent table | 1452 / 1451 |
| `CHECK` | value must satisfy a condition (enforced from 8.0.16) | 3819 |
| `DEFAULT` | value used when none is given | none (it fills in) |
| `AUTO_INCREMENT` | automatic sequence number (a column attribute) | none |

PRIMARY KEY and FOREIGN KEY get their own topic: [Primary and foreign keys](02-primary-and-foreign-keys.md).

## One table with all constraints

```sql
CREATE TABLE students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,         -- column-level
  name       VARCHAR(50)  NOT NULL,
  email      VARCHAR(100) UNIQUE,
  age        INT          NOT NULL,
  city       VARCHAR(30)  DEFAULT 'Delhi',
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_age CHECK (age >= 18)                -- table-level, named
);
```

- **Column-level**: written right after the column.
- **Table-level**: written after all columns; needed for constraints on several columns (e.g. `UNIQUE (first_name, phone)`).
- **Naming** (`CONSTRAINT chk_age`) makes errors readable and lets you drop it easily later.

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

The column must always have a value.

```sql
INSERT INTO students (name, email, age) VALUES (NULL, 'x@mail.com', 20);
-- ERROR 1048 (23000): Column 'name' cannot be null

INSERT INTO students (email, age) VALUES ('x@mail.com', 20);
-- ERROR 1364 (HY000): Field 'name' doesn't have a default value   (strict mode)
```

> **Note:** NOT NULL does not block empty strings. `''` is a value. Add `CHECK (name <> '')` if you want to block it.

## UNIQUE

No duplicates allowed in the column (or column combination).

```sql
INSERT INTO students (name, email, age) VALUES ('Riya S', 'riya@mail.com', 23);
-- ERROR 1062 (23000): Duplicate entry 'riya@mail.com' for key 'students.email'
```

Pooja and Arjun both have `email = NULL` and that is allowed: **UNIQUE permits multiple NULLs** because NULL is not equal to NULL.

```sql
-- Composite UNIQUE: same roll number allowed in different classes, not in the same class
CREATE TABLE enrolments (
  class_id INT,
  roll_no  INT,
  UNIQUE (class_id, roll_no)
);
```

A UNIQUE constraint creates a unique **index** behind the scenes.

## CHECK

The value must make the condition TRUE (or UNKNOWN, see the note).

```sql
INSERT INTO students (name, email, age) VALUES ('Dev', 'dev@mail.com', 16);
-- ERROR 3819 (HY000): Check constraint 'chk_age' is violated.
```

More examples:

```sql
CREATE TABLE products (
  product_id INT PRIMARY KEY,
  price      DECIMAL(10,2) CHECK (price > 0),
  discount   INT           CHECK (discount BETWEEN 0 AND 90),
  status     VARCHAR(10)   CHECK (status IN ('active', 'inactive')),
  mrp        DECIMAL(10,2),
  CONSTRAINT chk_price_mrp CHECK (price <= mrp)      -- compares two columns
);
```

> **Note:** CHECK is **enforced only from MySQL 8.0.16**. In older versions (5.7 and below) it was parsed and silently ignored, a classic interview question.

> **Note:** A CHECK passes when the result is UNKNOWN. So `CHECK (age >= 18)` allows `age = NULL`. That is why `age` above is also `NOT NULL`.

CHECK cannot use subqueries, non-deterministic functions like `NOW()`, or AUTO_INCREMENT columns.

## DEFAULT

Value used when the INSERT does not mention the column. Riya, Pooja and Arjun got `city = 'Delhi'` this way.

```sql
INSERT INTO students (name, age, city) VALUES ('Meera', 25, DEFAULT);  -- explicit default
```

From MySQL 8.0.13 you can use an expression in parentheses:

```sql
CREATE TABLE sessions (
  session_id BINARY(16) DEFAULT (UUID_TO_BIN(UUID())),
  expires_at DATETIME   DEFAULT (CURRENT_TIMESTAMP + INTERVAL 1 DAY)
);
```

> **Tip:** If you explicitly insert `NULL` into a nullable column with a DEFAULT, you get NULL, not the default.

## AUTO_INCREMENT

MySQL generates the next number automatically, perfect for ID columns.

| Rule | Detail |
|---|---|
| One per table | Only one AUTO_INCREMENT column |
| Must be indexed | Usually the PRIMARY KEY |
| Starts at 1 | Change with `ALTER TABLE t AUTO_INCREMENT = 1000;` |
| Gaps are normal | Deleted rows, failed inserts and rollbacks use up numbers |
| Last value | `SELECT LAST_INSERT_ID();` returns the id from your session's last insert |

```sql
-- The three failed inserts above may have consumed ids, so the next id can be 8, not 5
INSERT INTO students (name, age) VALUES ('Meera', 25);
SELECT LAST_INSERT_ID();
```

> **Interview tip:** Never rely on AUTO_INCREMENT values being continuous. They are unique, not gap-free.

## Adding and dropping constraints with ALTER

| Action | Statement |
|---|---|
| Add NOT NULL | `ALTER TABLE students MODIFY city VARCHAR(30) NOT NULL DEFAULT 'Delhi';` |
| Remove NOT NULL | `ALTER TABLE students MODIFY city VARCHAR(30) NULL;` |
| Add UNIQUE | `ALTER TABLE students ADD CONSTRAINT uq_name_age UNIQUE (name, age);` |
| Drop UNIQUE | `ALTER TABLE students DROP INDEX uq_name_age;` |
| Add CHECK | `ALTER TABLE students ADD CONSTRAINT chk_city CHECK (city <> '');` |
| Drop CHECK | `ALTER TABLE students DROP CHECK chk_city;` |
| Set DEFAULT | `ALTER TABLE students ALTER city SET DEFAULT 'Mumbai';` |
| Drop DEFAULT | `ALTER TABLE students ALTER city DROP DEFAULT;` |
| Drop PRIMARY KEY | `ALTER TABLE t DROP PRIMARY KEY;` |
| Drop FOREIGN KEY | `ALTER TABLE t DROP FOREIGN KEY fk_name;` |

From MySQL 8.0.19 the generic `ALTER TABLE t DROP CONSTRAINT name;` works for any named constraint.

> **Note:** `MODIFY` redefines the whole column, so repeat its type, default and other attributes, or you may lose them.

> **Note:** Adding a constraint fails if existing rows already break it. Clean the data first.

See the constraints on a table:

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

In DBMS theory, constraints are grouped by what they protect:

| Integrity constraint | Protects | MySQL tools | Example |
|---|---|---|---|
| Domain integrity | each value is valid for its column | data types, NOT NULL, CHECK, DEFAULT | age is an INT >= 18 |
| Entity integrity | each row is uniquely identifiable | PRIMARY KEY (unique, never NULL) | every student has a distinct student_id |
| Referential integrity | relationships point to real rows | FOREIGN KEY | an order's customer_id exists in customers |
| Key constraint | no two rows share a key value | PRIMARY KEY, UNIQUE | two students cannot share an email |

See also [Relational model](../01_Database_Fundamentals/07-relational-model.md) and [Types of keys](03-types-of-keys.md).

## Common mistakes

- Using CHECK on MySQL 5.7 and assuming it works.
- Forgetting that CHECK and UNIQUE both let NULL through; add NOT NULL when needed.
- Losing the DEFAULT or NOT NULL when using `ALTER ... MODIFY` without repeating them.
- Trying to drop a UNIQUE constraint with `DROP CONSTRAINT` on versions before 8.0.19 (use `DROP INDEX`).
- Expecting AUTO_INCREMENT ids to have no gaps.
- Leaving constraints unnamed, which gives auto names like `students_chk_1` that are hard to manage.

## Interview questions

**Q1. What is a constraint and why use it?**
A rule enforced by the database on column values. It keeps data accurate and consistent no matter which application writes it.

**Q2. Difference between UNIQUE and NOT NULL?**
UNIQUE blocks duplicates but allows NULLs; NOT NULL blocks NULLs but allows duplicates. Together they behave like a primary key.

**Q3. Does MySQL enforce CHECK constraints?**
Yes, from 8.0.16. Earlier versions parsed and ignored them.

**Q4. Can a UNIQUE column have multiple NULLs?**
Yes, in MySQL. NULLs are not considered equal to each other.

**Q5. What are the types of integrity constraints?**
Domain, entity, referential and key integrity.

**Q6. Is AUTO_INCREMENT a constraint?**
Strictly it is a column attribute that generates values; it needs the column to be indexed, usually as the primary key.

## Quick recap

- Constraints are database-enforced rules that reject bad data.
- NOT NULL forbids NULL; UNIQUE forbids duplicates but allows many NULLs.
- CHECK is enforced from MySQL 8.0.16 and passes on NULL.
- DEFAULT fills missing values; expressions allowed in parentheses from 8.0.13.
- AUTO_INCREMENT generates unique ids, with possible gaps.
- Use ALTER TABLE to add or drop constraints; name them for easy management.
- Integrity types: domain, entity, referential, key.
