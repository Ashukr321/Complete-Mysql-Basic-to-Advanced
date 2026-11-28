# Database Operations

MySQL 8 mein databases create, list, select, drop aur rename karna seekho, aur character set aur collation set karna jo decide karte hain text kaise store aur compare hoga.

## Kya aur kyun

Database (MySQL mein ise **schema** bhi kehte hain) related tables ka ek container hai, jaise ek project ke liye ek almari. School ek almari "Admissions" ke liye rakhta hai, doosri "Exams" ke liye. MySQL mein ek hi server par `school`, `flipkart_clone` aur `company` alag alag databases ho sakte hain.

| Real world | MySQL |
|---|---|
| Office building | MySQL server |
| Almari | Database / schema |
| Almari mein file | Table |
| File ki ek line | Row |

> **Note:** MySQL mein `DATABASE` aur `SCHEMA` synonyms hain. `CREATE SCHEMA company;` aur `CREATE DATABASE company;` ek hi cheez hai.

## CREATE DATABASE

```sql
CREATE DATABASE company;
```

| Result |
|---|
| Query OK, 1 row affected |

Dobara chalane par fail hota hai:

```sql
CREATE DATABASE company;
```

| Result |
|---|
| ERROR 1007 (HY000): Can't create database 'company'; database exists |

### IF NOT EXISTS

```sql
CREATE DATABASE IF NOT EXISTS company;
```

| Result |
|---|
| Query OK, 1 row affected, 1 warning |

Error nahi, sirf warning. Setup scripts jo kai baar chal sakti hain unmein yahi use karte hain.

Naming rules:

- 64 characters tak; letters, digits, `_` aur `$` safe hain.
- Lowercase aur underscores use karo: `school_db`, `School DB` nahi.
- Reserved words avoid karo; zaroori ho to backticks mein: `` `order` ``.

## SHOW DATABASES

```sql
SHOW DATABASES;
```

| Database |
|---|
| company |
| information_schema |
| mysql |
| performance_schema |
| sys |

Chaar system databases MySQL ke saath aate hain. Inhe kabhi drop mat karo.

| System database | Kya rakhta hai |
|---|---|
| mysql | Users, privileges, server settings |
| information_schema | Saare objects ka read-only metadata |
| performance_schema | Performance aur wait statistics |
| sys | performance_schema par friendly views |

LIKE se filter:

```sql
SHOW DATABASES LIKE 'comp%';
```

| Database (comp%) |
|---|
| company |

## USE aur SELECT DATABASE()

`USE` default database set karta hai taaki `company.employees` ki jagah sirf `employees` likh sako.

```sql
USE company;
SELECT DATABASE();
```

| DATABASE() |
|---|
| company |

Kisi `USE` se pehle `SELECT DATABASE();` `NULL` return karta hai. `db.table` form se phir bhi kisi bhi database tak pahunch sakte ho:

```sql
SELECT COUNT(*) FROM company.employees;
```

> **Tip:** Agar "ERROR 1046 (3D000): No database selected" aaye, to aap `USE dbname;` bhool gaye.

## DROP DATABASE

Database **aur uske andar ki har table, view aur routine** delete kar deta hai. Koi undo nahi.

```sql
DROP DATABASE company;
DROP DATABASE IF EXISTS company;   -- pehle se gayab ho to error nahi
```

| Result |
|---|
| Query OK, 3 rows affected |

"3 rows affected" matlab 3 tables drop hui.

> **Note:** DROP DATABASE DDL hai: auto-commit hota hai aur rollback nahi ho sakta. Pehle backup lo (`mysqldump company > company.sql`). Dekho [Database security and backup](../11_Performance_and_Security/04-database-security-and-backup.md).

## Database ka naam badalna

MySQL mein `RENAME DATABASE` command **nahi** hai. Yeh 5.1 mein thodi der tha aur hata diya gaya kyunki data lose ho sakta tha. Workarounds:

### Option 1: RENAME TABLE se tables move karo (fast)

```sql
CREATE DATABASE company_new;
RENAME TABLE company.employees   TO company_new.employees,
             company.departments TO company_new.departments;
DROP DATABASE company;
```

Databases ke beech RENAME TABLE sirf metadata badalta hai, isliye badi tables ke liye bhi instant hai.

> **Note:** Views, stored procedures, events aur grants RENAME TABLE ke saath move nahi hote, aur jin tables par triggers hain unhe is tarah move nahi kar sakte. Unhe naye database mein dobara banao.

### Option 2: dump aur restore (safe, slow)

```sql
-- terminal mein, mysql ke andar nahi:
-- mysqldump -u root -p --routines --triggers company > company.sql
-- mysql -u root -p -e "CREATE DATABASE company_new"
-- mysql -u root -p company_new < company.sql
DROP DATABASE company;   -- company_new check karne ke baad hi
```

| Method | Speed | Views/routines/triggers move? | Best for |
|---|---|---|---|
| RENAME TABLE | Instant | Nahi | Badi tables, simple schemas |
| mysqldump + restore | Bade data par slow | Haan | Chhote/medium databases, poori copy |

## Character set aur collation basics

- **Character set**: kaunse characters store ho sakte hain aur woh bytes kaise bante hain (`utf8mb4` poora Unicode support karta hai, Hindi aur emojis bhi).
- **Collation**: un characters ko compare aur sort karne ke rules (case sensitive ya nahi, accent sensitive ya nahi).

Analogy: character set woh alphabet hai jo register accept karta hai; collation naamon ko alphabetical order mein lagane ka rule hai.

MySQL 8 defaults: character set `utf8mb4`, collation `utf8mb4_0900_ai_ci`.

| Collation suffix | Matlab |
|---|---|
| `_ai` | accent insensitive (`e` = `é`) |
| `_as` | accent sensitive |
| `_ci` | case insensitive (`a` = `A`) |
| `_cs` | case sensitive |
| `_bin` | raw bytes compare |

```sql
CREATE DATABASE shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

SELECT DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
FROM information_schema.SCHEMATA
WHERE SCHEMA_NAME = 'shop';
```

| DEFAULT_CHARACTER_SET_NAME | DEFAULT_COLLATION_NAME |
|---|---|
| utf8mb4 | utf8mb4_0900_ai_ci |

Baad mein badalna (sirf nayi tables par asar):

```sql
ALTER DATABASE shop CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs;
```

Comparison par collation ka asar:

```sql
SELECT 'Ravi' = 'ravi' COLLATE utf8mb4_0900_ai_ci AS ci_result,
       'Ravi' = 'ravi' COLLATE utf8mb4_0900_as_cs AS cs_result;
```

| ci_result | cs_result |
|---|---|
| 1 | 0 |

> **Interview tip:** MySQL ka purana `utf8` asal mein `utf8mb3` hai: har character max 3 bytes, isliye emojis store nahi kar sakta. Hamesha `utf8mb4` use karo.

## Common mistakes

- `RENAME DATABASE` ke chalne ki umeed karna.
- Bina backup ke database drop karna, ya `USE` check na karke galat database drop kar dena.
- `USE` bhoolna aur "No database selected" milna.
- Purana `utf8` use karna aur phir review mein emoji save na hona.
- Database names mein spaces ya capitals, jo Linux par toot-te hain ya har jagah backticks maangte hain.

## Interview questions

**Q1. MySQL mein database aur schema mein kya fark hai?**
Koi fark nahi. MySQL mein dono synonyms hain (Oracle ya PostgreSQL ki tarah nahi).

**Q2. MySQL mein database rename kaise karte ho?**
RENAME DATABASE nahi hai. Naya database banao aur RENAME TABLE se tables move karo, ya mysqldump se dump aur restore karo, phir purana drop karo.

**Q3. IF NOT EXISTS kya karta hai?**
Agar object pehle se hai to error ki jagah warning ke saath creation skip kar deta hai, jisse scripts dobara chalana safe hota hai.

**Q4. Collation kya hai?**
Ek character set mein strings ko compare aur sort karne ke rules ka set, jaise case ya accent sensitivity.

**Q5. utf8 vs utf8mb4?**
utf8 (utf8mb3) har character max 3 bytes store karta hai aur emojis aur kuch symbols miss karta hai; utf8mb4 poora Unicode store karta hai aur MySQL 8 ka default hai.

## Quick recap

- MySQL mein DATABASE = SCHEMA.
- Safe scripts ke liye `CREATE DATABASE IF NOT EXISTS`, `DROP DATABASE IF EXISTS`.
- `SHOW DATABASES`, `USE db`, `SELECT DATABASE()`.
- mysql, information_schema, performance_schema, sys kabhi drop mat karo.
- RENAME DATABASE nahi hai: RENAME TABLE se tables move karo ya dump aur restore.
- utf8mb4 ke saath sahi collation; `_ci` case ignore karta hai, `_cs` respect karta hai.
