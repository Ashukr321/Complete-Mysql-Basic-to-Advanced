# MySQL में Users, Privileges और DCL

DCL commands (GRANT, REVOKE) तय करते हैं कि MySQL में कौन login कर सकता है और क्या कर सकता है। Users, privilege levels, roles और least privilege सीखें।

## क्या और क्यों

एक bank branch के बारे में सोचिए। Cashier cash drawer खोल सकता है, लेकिन main vault नहीं। Manager vault खोल सकता है, लेकिन head office का software नहीं बदल सकता। हर कर्मचारी के पास एक **login (ID card)** और **permissions का एक set** होता है।

MySQL भी बिल्कुल इसी तरह काम करता है:

- **User account** तय करता है कि *कौन* connect कर सकता है (`'user'@'host'`)।
- **Privileges** तय करते हैं कि वह user *क्या* कर सकता है (SELECT, INSERT, CREATE, DROP...)।
- **DCL (Data Control Language)** SQL commands का वह समूह है जो इसे manage करता है: `GRANT` और `REVOKE`। User management commands (`CREATE USER`, `ALTER USER`, `DROP USER`) आमतौर पर इसी के साथ पढ़े जाते हैं।

यह क्यों ज़रूरी है:

| Access control के बिना | Access control के साथ |
|---|---|
| हर app `root` से connect करती है | हर app का अपना सीमित user होता है |
| एक bug या SQL injection `DROP DATABASE` कर सकता है | नुकसान उतना ही होगा जितना उस user को allowed है |
| पता ही नहीं कि किसने क्या बदला | हर action एक named account से जुड़ा होता है |

> **Note:** DCL, SQL के चार command groups (DDL, DML, DCL, TCL) में से एक है। देखें [SQL command types](../02_SQL_Basics/02-sql-command-types.md)।

## User accounts: 'user'@'host'

MySQL account का मतलब है **user name + host** की जोड़ी। `'ravi'@'localhost'` और `'ravi'@'%'` दो *अलग* accounts हैं।

| Host part | मतलब |
|---|---|
| `'localhost'` | सिर्फ़ उसी machine से |
| `'10.0.0.5'` | सिर्फ़ उस IP से |
| `'10.0.0.%'` | 10.0.0.x range का कोई भी IP |
| `'%'` | किसी भी host से (सावधानी से इस्तेमाल करें) |

## CREATE USER

```sql
-- ऐसा application user बनाएँ जो सिर्फ़ app server subnet से connect कर सके
CREATE USER 'shop_app'@'10.0.0.%' IDENTIFIED BY 'Str0ng#Pass2026';

-- local इस्तेमाल के लिए read-only reporting user बनाएँ
CREATE USER IF NOT EXISTS 'report_user'@'localhost' IDENTIFIED BY 'R3port#Pass';

-- सभी accounts देखें
SELECT user, host FROM mysql.user WHERE user IN ('shop_app', 'report_user');
```

| user | host |
|---|---|
| report_user | localhost |
| shop_app | 10.0.0.% |

नया user login तो कर सकता है, लेकिन उसके पास अभी **कोई privilege नहीं** होता (सिर्फ़ `USAGE`, जिसका मतलब है "कुछ नहीं")।

## ALTER USER: password बदलना और भी बहुत कुछ

```sql
-- user का password बदलें
ALTER USER 'shop_app'@'10.0.0.%' IDENTIFIED BY 'N3w#Strong#Pass';

-- अगले login पर user को नया password सेट करने के लिए मजबूर करें
ALTER USER 'report_user'@'localhost' PASSWORD EXPIRE;

-- account lock करें (जैसे कर्मचारी ने company छोड़ दी)
ALTER USER 'report_user'@'localhost' ACCOUNT LOCK;

-- अपना खुद का password बदलें
ALTER USER USER() IDENTIFIED BY 'My#New#Pass1';
```

> **Tip:** `RENAME USER 'old'@'localhost' TO 'new'@'localhost';` account का नाम बदल देता है, grants नहीं जाते।

## DROP USER

```sql
-- account और उसके सभी privileges हटा दें
DROP USER IF EXISTS 'report_user'@'localhost';
```

## GRANT: privileges देना

Syntax: `GRANT privilege_list ON object TO account;`

### Privilege levels

| Level | ON clause | उदाहरण का मतलब |
|---|---|---|
| Global | `*.*` | सभी databases (admin-level, apps के लिए न दें) |
| Database | `shop.*` | `shop` की सभी tables |
| Table | `shop.orders` | सिर्फ़ `orders` table |
| Column | `SELECT (name, dept_id) ON hr.employees` | सिर्फ़ बताए गए columns |
| Routine | `EXECUTE ON PROCEDURE shop.place_order` | सिर्फ़ वह procedure |

### Common privileges

| Privilege | क्या करने देता है |
|---|---|
| `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Rows पढ़ना और बदलना (DML) |
| `CREATE`, `ALTER`, `DROP`, `INDEX` | Structure बदलना (DDL) |
| `EXECUTE` | Stored procedures/functions चलाना |
| `CREATE VIEW`, `TRIGGER` | Views / triggers बनाना |
| `ALL PRIVILEGES` | उस level पर सब कुछ, `GRANT OPTION` को छोड़कर |
| `GRANT OPTION` | अपने privileges दूसरों को आगे देना |

```sql
-- Database level: app shop में data पढ़/लिख सकती है, structure नहीं बदल सकती
GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'shop_app'@'10.0.0.%';

-- Table level: reporting user सिर्फ़ orders पढ़ सकता है
GRANT SELECT ON shop.orders TO 'report_user'@'localhost';

-- Column level: HR intern नाम और department देख सकता है, salary नहीं
CREATE USER 'hr_intern'@'localhost' IDENTIFIED BY 'Intern#Pass1';
GRANT SELECT (emp_id, name, dept_id) ON hr.employees TO 'hr_intern'@'localhost';

-- Global level: DBA account (सिर्फ़ असली admins के लिए)
CREATE USER 'dba_amit'@'localhost' IDENTIFIED BY 'Dba#Strong#Pass';
GRANT ALL PRIVILEGES ON *.* TO 'dba_amit'@'localhost' WITH GRANT OPTION;
```

जब intern salary column पढ़ने की कोशिश करता है:

```sql
-- hr_intern के रूप में logged in
SELECT name, salary FROM hr.employees;
```

| Result |
|---|
| ERROR 1143 (42000): SELECT command denied to user 'hr_intern'@'localhost' for column 'salary' in table 'employees' |

> **Note:** MySQL 8 में `GRANT` अब users नहीं बनाता। पहले `CREATE USER` चलाएँ, फिर `GRANT`।

## SHOW GRANTS

```sql
SHOW GRANTS FOR 'shop_app'@'10.0.0.%';
```

| Grants for shop_app@10.0.0.% |
|---|
| GRANT USAGE ON \*.\* TO \`shop_app\`@\`10.0.0.%\` |
| GRANT SELECT, INSERT, UPDATE, DELETE ON \`shop\`.\* TO \`shop_app\`@\`10.0.0.%\` |

`SHOW GRANTS;` (बिना FOR के) आपके अपने privileges दिखाता है।

## REVOKE: privileges वापस लेना

```sql
-- app को कभी orders delete नहीं करने चाहिए; DELETE वापस लें
REVOKE DELETE ON shop.* FROM 'shop_app'@'10.0.0.%';

-- user से सब कुछ हटा दें (account बना रहेगा)
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'hr_intern'@'localhost';

SHOW GRANTS FOR 'shop_app'@'10.0.0.%';
```

| Grants for shop_app@10.0.0.% |
|---|
| GRANT USAGE ON \*.\* TO \`shop_app\`@\`10.0.0.%\` |
| GRANT SELECT, INSERT, UPDATE ON \`shop\`.\* TO \`shop_app\`@\`10.0.0.%\` |

> **Note:** REVOKE उसी level पर होना चाहिए जिस level पर grant हुआ था। `shop.*` पर दिया गया privilege `ON shop.orders` से revoke नहीं होगा।

## Roles (MySQL 8)

**Role** privileges का एक named bundle है। Company में job title की तरह: "Cashier" title के साथ तय permissions आती हैं; नए cashier को बस title दे दीजिए।

```sql
-- 1. roles बनाएँ
CREATE ROLE 'app_read', 'app_write';

-- 2. roles को privileges दें
GRANT SELECT ON shop.* TO 'app_read';
GRANT INSERT, UPDATE, DELETE ON shop.* TO 'app_write';

-- 3. users को roles दें
CREATE USER 'priya'@'localhost' IDENTIFIED BY 'Priya#Pass1';
GRANT 'app_read', 'app_write' TO 'priya'@'localhost';

-- 4. login पर roles अपने-आप active करें
SET DEFAULT ROLE ALL TO 'priya'@'localhost';

-- जाँचें कि priya के पास असल में क्या है
SHOW GRANTS FOR 'priya'@'localhost' USING 'app_read', 'app_write';
```

| Grants for priya@localhost |
|---|
| GRANT USAGE ON \*.\* TO \`priya\`@\`localhost\` |
| GRANT SELECT, INSERT, UPDATE, DELETE ON \`shop\`.\* TO \`priya\`@\`localhost\` |
| GRANT \`app_read\`@\`%\`,\`app_write\`@\`%\` TO \`priya\`@\`localhost\` |

> **Tip:** `SET DEFAULT ROLE` के बिना granted role तब तक inactive रहता है जब तक user `SET ROLE ...` न चलाए। बहुत लोग यहीं अटक जाते हैं।

Role हटाना: `REVOKE 'app_write' FROM 'priya'@'localhost';` और `DROP ROLE 'app_write';`।

## FLUSH PRIVILEGES: कब ज़रूरी है?

`FLUSH PRIVILEGES` grant tables को disk से memory में फिर से load करता है।

| Privileges किससे बदले... | FLUSH ज़रूरी? |
|---|---|
| `CREATE USER`, `ALTER USER`, `GRANT`, `REVOKE`, `DROP USER` | नहीं, तुरंत लागू होते हैं |
| `mysql.user` आदि पर सीधे `INSERT`/`UPDATE` (सलाह नहीं दी जाती) | हाँ |

> **Interview tip:** "क्या GRANT के बाद हमेशा FLUSH PRIVILEGES चाहिए?" जवाब: नहीं। सिर्फ़ तब जब grant tables को DML से सीधे edit किया गया हो।

## Principle of least privilege

हर account को उतने ही **न्यूनतम** privileges दें जितने उसके काम के लिए ज़रूरी हैं, उससे ज़्यादा नहीं।

| Account | क्या मिलता है | कभी नहीं मिलता |
|---|---|---|
| Web app | अपने DB पर SELECT/INSERT/UPDATE | DROP, GRANT, global privileges |
| Reporting / BI | ज़रूरी tables या views पर SELECT | कोई भी write privilege |
| Migration tool | अपने DB पर CREATE/ALTER/INDEX, सिर्फ़ deploy के समय | दूसरे DBs का access |
| DBA | Global privileges, localhost या bastion host से | Shared password |

व्यावहारिक नियम:

- Applications को कभी `root` से connect न करने दें।
- हर application/service का एक user, ताकि अलग से audit और revoke कर सकें।
- Host part सीमित करें (`'10.0.0.%'`, `'%'` नहीं)।
- Sensitive data को [views](../08_Database_Objects/01-views.md) के ज़रिए दिखाएँ और सिर्फ़ view पर SELECT दें।
- `SHOW GRANTS` से नियमित review करें; बेकार accounts को lock या drop करें।

## Common mistakes

- Application user के लिए `root` या `ALL PRIVILEGES ON *.*` इस्तेमाल करना।
- भूल जाना कि `'user'@'localhost'` और `'user'@'%'` अलग accounts हैं, फिर सोचना कि grants "काम नहीं कर रहे"।
- उम्मीद करना कि `GRANT ... IDENTIFIED BY` user बना देगा (MySQL 8 में हटा दिया गया)।
- Role grant करना लेकिन default सेट न करना, जिससे user को "access denied" मिले।
- आदत से हर GRANT के बाद `FLUSH PRIVILEGES` चलाना (नुकसान नहीं, पर concept साफ़ नहीं है यह दिखाता है)।
- Grant के level से अलग level पर revoke करना (जैसे table level बनाम database level)।

## Interview questions

**Q1. DCL क्या है? इसके commands बताइए।**
Data Control Language data के access को नियंत्रित करती है। Commands: `GRANT` और `REVOKE`।

**Q2. GRANT और REVOKE में अंतर?**
GRANT user या role को privileges देता है; REVOKE उन्हें वापस ले लेता है।

**Q3. MySQL 8 में role क्या है?**
Privileges का named collection जो कई users को दिया जा सकता है, इससे permission management आसान होता है।

**Q4. WITH GRANT OPTION क्या करता है?**
यह user को अपने privileges दूसरे users को देने देता है। सिर्फ़ admins को दें।

**Q5. FLUSH PRIVILEGES कब ज़रूरी है?**
सिर्फ़ तब जब grant tables को INSERT/UPDATE/DELETE से सीधे बदला गया हो। Account-management statements तुरंत लागू होते हैं।

**Q6. Principle of least privilege क्या है?**
हर user या program को सिर्फ़ उतनी permissions जितनी उसके काम के लिए ज़रूरी हैं, इससे bugs, leaks या [SQL injection](02-sql-injection.md) जैसे attacks का नुकसान सीमित रहता है।

## Quick recap

- Account का मतलब `'user'@'host'`; `CREATE USER` से बनाएँ, `ALTER USER` से बदलें, `DROP USER` से हटाएँ।
- `GRANT privileges ON level TO account` global (`*.*`), database (`db.*`), table, column या routine level पर।
- `REVOKE ... FROM ...` privileges हटाता है; `SHOW GRANTS FOR` उन्हें list करता है।
- MySQL 8 roles privileges को bundle करते हैं; `SET DEFAULT ROLE` याद रखें।
- `FLUSH PRIVILEGES` सिर्फ़ grant tables के सीधे edit के बाद चाहिए।
- Least privilege: हर app का एक सीमित user, root नहीं, सीमित hosts।
