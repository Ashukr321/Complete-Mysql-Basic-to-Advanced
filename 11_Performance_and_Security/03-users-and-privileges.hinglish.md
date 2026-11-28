# MySQL me Users, Privileges aur DCL

DCL commands (GRANT, REVOKE) decide karte hain ki MySQL me kaun login kar sakta hai aur kya kar sakta hai. Users, privilege levels, roles aur least privilege seekho.

## Kya aur kyun

Ek bank branch socho. Cashier cash drawer khol sakta hai par main vault nahi. Manager vault khol sakta hai par head office ka software change nahi kar sakta. Har employee ke paas ek **login (ID card)** aur **permissions ka set** hota hai.

MySQL bhi bilkul aise hi kaam karta hai:

- **User account** decide karta hai *kaun* connect kar sakta hai (`'user'@'host'`).
- **Privileges** decide karte hain ki woh user *kya* kar sakta hai (SELECT, INSERT, CREATE, DROP...).
- **DCL (Data Control Language)** SQL commands ka woh group hai jo yeh manage karta hai: `GRANT` aur `REVOKE`. User management commands (`CREATE USER`, `ALTER USER`, `DROP USER`) usually iske saath hi padhe jaate hain.

Yeh kyun zaroori hai:

| Access control ke bina | Access control ke saath |
|---|---|
| Har app `root` se connect karti hai | Har app ka apna limited user hota hai |
| Ek bug ya SQL injection `DROP DATABASE` kar sakta hai | Damage utna hi hoga jitna us user ko allowed hai |
| Pata hi nahi kisne kya change kiya | Har action ek named account se map hota hai |

> **Note:** DCL SQL ke chaar command groups (DDL, DML, DCL, TCL) me se ek hai. Dekho [SQL command types](../02_SQL_Basics/02-sql-command-types.md).

## User accounts: 'user'@'host'

MySQL account ka matlab hai **user name + host** ka pair. `'ravi'@'localhost'` aur `'ravi'@'%'` do *alag* accounts hain.

| Host part | Matlab |
|---|---|
| `'localhost'` | Sirf usi machine se |
| `'10.0.0.5'` | Sirf us IP se |
| `'10.0.0.%'` | 10.0.0.x range ka koi bhi IP |
| `'%'` | Kisi bhi host se (dhyan se use karo) |

## CREATE USER

```sql
-- Application user banao jo sirf app server subnet se connect kar sake
CREATE USER 'shop_app'@'10.0.0.%' IDENTIFIED BY 'Str0ng#Pass2026';

-- Local use ke liye read-only reporting user banao
CREATE USER IF NOT EXISTS 'report_user'@'localhost' IDENTIFIED BY 'R3port#Pass';

-- Saare accounts dekho
SELECT user, host FROM mysql.user WHERE user IN ('shop_app', 'report_user');
```

| user | host |
|---|---|
| report_user | localhost |
| shop_app | 10.0.0.% |

Naya user login to kar sakta hai par uske paas abhi **koi privilege nahi** hota (sirf `USAGE`, jiska matlab hai "kuch nahi").

## ALTER USER: password change aur bahut kuch

```sql
-- User ka password change karo
ALTER USER 'shop_app'@'10.0.0.%' IDENTIFIED BY 'N3w#Strong#Pass';

-- Agle login par user ko naya password set karne par majboor karo
ALTER USER 'report_user'@'localhost' PASSWORD EXPIRE;

-- Account lock karo (jaise employee company chhod gaya)
ALTER USER 'report_user'@'localhost' ACCOUNT LOCK;

-- Apna khud ka password change karo
ALTER USER USER() IDENTIFIED BY 'My#New#Pass1';
```

> **Tip:** `RENAME USER 'old'@'localhost' TO 'new'@'localhost';` account ka naam badal deta hai, grants nahi jaate.

## DROP USER

```sql
-- Account aur uske saare privileges hata do
DROP USER IF EXISTS 'report_user'@'localhost';
```

## GRANT: privileges dena

Syntax: `GRANT privilege_list ON object TO account;`

### Privilege levels

| Level | ON clause | Example matlab |
|---|---|---|
| Global | `*.*` | Saare databases (admin-level, apps ke liye avoid karo) |
| Database | `shop.*` | `shop` ki saari tables |
| Table | `shop.orders` | Sirf `orders` table |
| Column | `SELECT (name, dept_id) ON hr.employees` | Sirf listed columns |
| Routine | `EXECUTE ON PROCEDURE shop.place_order` | Sirf woh procedure |

### Common privileges

| Privilege | Kya allow karta hai |
|---|---|
| `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Rows padhna aur badalna (DML) |
| `CREATE`, `ALTER`, `DROP`, `INDEX` | Structure badalna (DDL) |
| `EXECUTE` | Stored procedures/functions chalana |
| `CREATE VIEW`, `TRIGGER` | Views / triggers banana |
| `ALL PRIVILEGES` | Us level par sab kuch, `GRANT OPTION` chhod ke |
| `GRANT OPTION` | Apne privileges dusron ko aage dena |

```sql
-- Database level: app shop me data padh/likh sakti hai, structure nahi badal sakti
GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'shop_app'@'10.0.0.%';

-- Table level: reporting user sirf orders padh sakta hai
GRANT SELECT ON shop.orders TO 'report_user'@'localhost';

-- Column level: HR intern naam aur department dekh sakta hai, salary nahi
CREATE USER 'hr_intern'@'localhost' IDENTIFIED BY 'Intern#Pass1';
GRANT SELECT (emp_id, name, dept_id) ON hr.employees TO 'hr_intern'@'localhost';

-- Global level: DBA account (sirf asli admins ke liye)
CREATE USER 'dba_amit'@'localhost' IDENTIFIED BY 'Dba#Strong#Pass';
GRANT ALL PRIVILEGES ON *.* TO 'dba_amit'@'localhost' WITH GRANT OPTION;
```

Jab intern salary column padhne ki koshish karta hai:

```sql
-- hr_intern ke roop me logged in
SELECT name, salary FROM hr.employees;
```

| Result |
|---|
| ERROR 1143 (42000): SELECT command denied to user 'hr_intern'@'localhost' for column 'salary' in table 'employees' |

> **Note:** MySQL 8 me `GRANT` ab users create nahi karta. Pehle `CREATE USER` chalao, phir `GRANT`.

## SHOW GRANTS

```sql
SHOW GRANTS FOR 'shop_app'@'10.0.0.%';
```

| Grants for shop_app@10.0.0.% |
|---|
| GRANT USAGE ON \*.\* TO \`shop_app\`@\`10.0.0.%\` |
| GRANT SELECT, INSERT, UPDATE, DELETE ON \`shop\`.\* TO \`shop_app\`@\`10.0.0.%\` |

`SHOW GRANTS;` (bina FOR ke) aapke khud ke privileges dikhata hai.

## REVOKE: privileges wapas lena

```sql
-- App ko kabhi orders delete nahi karne chahiye; DELETE wapas lo
REVOKE DELETE ON shop.* FROM 'shop_app'@'10.0.0.%';

-- User se sab kuch hata do (account rahega)
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'hr_intern'@'localhost';

SHOW GRANTS FOR 'shop_app'@'10.0.0.%';
```

| Grants for shop_app@10.0.0.% |
|---|
| GRANT USAGE ON \*.\* TO \`shop_app\`@\`10.0.0.%\` |
| GRANT SELECT, INSERT, UPDATE ON \`shop\`.\* TO \`shop_app\`@\`10.0.0.%\` |

> **Note:** REVOKE usi level par hona chahiye jis level par grant hua tha. `shop.*` par diya gaya privilege `ON shop.orders` se revoke nahi hoga.

## Roles (MySQL 8)

**Role** privileges ka ek named bundle hai. Company me job title jaisa: "Cashier" title ke saath fixed permissions aati hain; naye cashier ko bas title de do.

```sql
-- 1. Roles banao
CREATE ROLE 'app_read', 'app_write';

-- 2. Roles ko privileges do
GRANT SELECT ON shop.* TO 'app_read';
GRANT INSERT, UPDATE, DELETE ON shop.* TO 'app_write';

-- 3. Users ko roles do
CREATE USER 'priya'@'localhost' IDENTIFIED BY 'Priya#Pass1';
GRANT 'app_read', 'app_write' TO 'priya'@'localhost';

-- 4. Login par roles automatically active karo
SET DEFAULT ROLE ALL TO 'priya'@'localhost';

-- Check karo priya ke paas effectively kya hai
SHOW GRANTS FOR 'priya'@'localhost' USING 'app_read', 'app_write';
```

| Grants for priya@localhost |
|---|
| GRANT USAGE ON \*.\* TO \`priya\`@\`localhost\` |
| GRANT SELECT, INSERT, UPDATE, DELETE ON \`shop\`.\* TO \`priya\`@\`localhost\` |
| GRANT \`app_read\`@\`%\`,\`app_write\`@\`%\` TO \`priya\`@\`localhost\` |

> **Tip:** `SET DEFAULT ROLE` ke bina granted role tab tak inactive rehta hai jab tak user `SET ROLE ...` na chalaye. Bahut log yahan atak jaate hain.

Role hatana: `REVOKE 'app_write' FROM 'priya'@'localhost';` aur `DROP ROLE 'app_write';`.

## FLUSH PRIVILEGES: kab chahiye?

`FLUSH PRIVILEGES` grant tables ko disk se memory me reload karta hai.

| Privileges kisse badle... | FLUSH chahiye? |
|---|---|
| `CREATE USER`, `ALTER USER`, `GRANT`, `REVOKE`, `DROP USER` | Nahi, turant apply hote hain |
| `mysql.user` wagairah par direct `INSERT`/`UPDATE` (recommended nahi) | Haan |

> **Interview tip:** "Kya GRANT ke baad hamesha FLUSH PRIVILEGES chahiye?" Jawab: Nahi. Sirf tab jab grant tables ko DML se directly edit kiya ho.

## Principle of least privilege

Har account ko **minimum** privileges do jitne uske kaam ke liye chahiye, usse zyada nahi.

| Account | Kya milta hai | Kabhi nahi milta |
|---|---|---|
| Web app | Apne DB par SELECT/INSERT/UPDATE | DROP, GRANT, global privileges |
| Reporting / BI | Zaroori tables ya views par SELECT | Koi bhi write privilege |
| Migration tool | Apne DB par CREATE/ALTER/INDEX, sirf deploy ke time | Dusre DBs ka access |
| DBA | Global privileges, localhost ya bastion host se | Shared password |

Practical rules:

- Applications ko kabhi `root` se connect mat karne do.
- Har application/service ka ek user, taaki alag se audit aur revoke kar sako.
- Host part restrict karo (`'10.0.0.%'`, `'%'` nahi).
- Sensitive data [views](../08_Database_Objects/01-views.md) ke through expose karo aur sirf view par SELECT do.
- `SHOW GRANTS` se regular review karo; unused accounts lock ya drop karo.

## Common mistakes

- Application user ke liye `root` ya `ALL PRIVILEGES ON *.*` use karna.
- Bhool jaana ki `'user'@'localhost'` aur `'user'@'%'` alag accounts hain, phir sochna grants "kaam nahi kar rahe".
- Umeed karna ki `GRANT ... IDENTIFIED BY` user bana dega (MySQL 8 me removed).
- Role grant karna par default set na karna, phir user ko "access denied" milna.
- Aadat se har GRANT ke baad `FLUSH PRIVILEGES` chalana (harmless hai, par concept clear nahi hai yeh dikhata hai).
- Grant ke level se alag level par revoke karna (jaise table level vs database level).

## Interview questions

**Q1. DCL kya hai? Iske commands batao.**
Data Control Language data ka access control karti hai. Commands: `GRANT` aur `REVOKE`.

**Q2. GRANT aur REVOKE me difference?**
GRANT user ya role ko privileges deta hai; REVOKE unhe wapas le leta hai.

**Q3. MySQL 8 me role kya hai?**
Privileges ka named collection jo bahut saare users ko diya ja sakta hai, isse permission management aasaan hota hai.

**Q4. WITH GRANT OPTION kya karta hai?**
User ko apne privileges dusre users ko dene deta hai. Sirf admins ko do.

**Q5. FLUSH PRIVILEGES kab zaroori hai?**
Sirf tab jab grant tables ko INSERT/UPDATE/DELETE se directly modify kiya ho. Account-management statements turant effect lete hain.

**Q6. Principle of least privilege kya hai?**
Har user ya program ko sirf utni permissions jitni uske kaam ke liye chahiye, isse bugs, leaks ya [SQL injection](02-sql-injection.md) jaise attacks ka damage limited rehta hai.

## Quick recap

- Account matlab `'user'@'host'`; `CREATE USER` se banao, `ALTER USER` se badlo, `DROP USER` se hatao.
- `GRANT privileges ON level TO account` global (`*.*`), database (`db.*`), table, column ya routine level par.
- `REVOKE ... FROM ...` privileges hatata hai; `SHOW GRANTS FOR` unhe list karta hai.
- MySQL 8 roles privileges ko bundle karte hain; `SET DEFAULT ROLE` yaad rakho.
- `FLUSH PRIVILEGES` sirf grant tables ke direct edit ke baad chahiye.
- Least privilege: har app ka ek limited user, root nahi, restricted hosts.
