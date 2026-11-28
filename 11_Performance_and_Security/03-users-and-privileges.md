# Users, Privileges and DCL in MySQL

DCL commands (GRANT, REVOKE) control who can log in to MySQL and what each user is allowed to do. Learn users, privilege levels, roles and least privilege.

## What and why

Think of a bank branch. The cashier can open the cash drawer but not the main vault. The manager can open the vault but cannot change the head office's software. Every employee has a **login (ID card)** and a **set of permissions**.

MySQL works the same way:

- A **user account** decides *who* can connect (`'user'@'host'`).
- **Privileges** decide *what* that user can do (SELECT, INSERT, CREATE, DROP...).
- **DCL (Data Control Language)** is the group of SQL commands that manage this: `GRANT` and `REVOKE`. User management commands (`CREATE USER`, `ALTER USER`, `DROP USER`) usually go with it.

Why it matters:

| Without access control | With access control |
|---|---|
| Every app connects as `root` | Each app has its own limited user |
| A bug or SQL injection can `DROP DATABASE` | Damage is limited to what that user may do |
| No idea who changed what | Actions map to named accounts |

> **Note:** DCL is one of the four SQL command groups (DDL, DML, DCL, TCL). See [SQL command types](../02_SQL_Basics/02-sql-command-types.md).

## User accounts: 'user'@'host'

A MySQL account is the pair **user name + host**. `'ravi'@'localhost'` and `'ravi'@'%'` are two *different* accounts.

| Host part | Meaning |
|---|---|
| `'localhost'` | Only from the same machine |
| `'10.0.0.5'` | Only from that IP |
| `'10.0.0.%'` | Any IP in 10.0.0.x |
| `'%'` | From any host (be careful) |

## CREATE USER

```sql
-- Create an application user that can connect only from the app server subnet
CREATE USER 'shop_app'@'10.0.0.%' IDENTIFIED BY 'Str0ng#Pass2026';

-- Create a read-only reporting user for local use
CREATE USER IF NOT EXISTS 'report_user'@'localhost' IDENTIFIED BY 'R3port#Pass';

-- See all accounts
SELECT user, host FROM mysql.user WHERE user IN ('shop_app', 'report_user');
```

| user | host |
|---|---|
| report_user | localhost |
| shop_app | 10.0.0.% |

A new user can log in but has **no privileges** yet (only `USAGE`, which means "nothing").

## ALTER USER: change password and more

```sql
-- Change a user's password
ALTER USER 'shop_app'@'10.0.0.%' IDENTIFIED BY 'N3w#Strong#Pass';

-- Force the user to set a new password at next login
ALTER USER 'report_user'@'localhost' PASSWORD EXPIRE;

-- Lock an account (e.g. an employee left)
ALTER USER 'report_user'@'localhost' ACCOUNT LOCK;

-- Change your own password
ALTER USER USER() IDENTIFIED BY 'My#New#Pass1';
```

> **Tip:** `RENAME USER 'old'@'localhost' TO 'new'@'localhost';` renames an account without losing its grants.

## DROP USER

```sql
-- Remove an account and all of its privileges
DROP USER IF EXISTS 'report_user'@'localhost';
```

## GRANT: giving privileges

Syntax: `GRANT privilege_list ON object TO account;`

### Privilege levels

| Level | ON clause | Example meaning |
|---|---|---|
| Global | `*.*` | All databases (admin-level, avoid for apps) |
| Database | `shop.*` | All tables in `shop` |
| Table | `shop.orders` | Only the `orders` table |
| Column | `SELECT (name, dept_id) ON hr.employees` | Only listed columns |
| Routine | `EXECUTE ON PROCEDURE shop.place_order` | Only that procedure |

### Common privileges

| Privilege | Allows |
|---|---|
| `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Read and change rows (DML) |
| `CREATE`, `ALTER`, `DROP`, `INDEX` | Change structure (DDL) |
| `EXECUTE` | Run stored procedures/functions |
| `CREATE VIEW`, `TRIGGER` | Create views / triggers |
| `ALL PRIVILEGES` | Everything at that level except `GRANT OPTION` |
| `GRANT OPTION` | Pass your own privileges on to others |

```sql
-- Database level: app can read and write data in shop, but not change structure
GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'shop_app'@'10.0.0.%';

-- Table level: reporting user can only read orders
GRANT SELECT ON shop.orders TO 'report_user'@'localhost';

-- Column level: HR intern sees names and departments, not salary
CREATE USER 'hr_intern'@'localhost' IDENTIFIED BY 'Intern#Pass1';
GRANT SELECT (emp_id, name, dept_id) ON hr.employees TO 'hr_intern'@'localhost';

-- Global level: a DBA account (only for real admins)
CREATE USER 'dba_amit'@'localhost' IDENTIFIED BY 'Dba#Strong#Pass';
GRANT ALL PRIVILEGES ON *.* TO 'dba_amit'@'localhost' WITH GRANT OPTION;
```

What happens when the intern tries the salary column:

```sql
-- Logged in as hr_intern
SELECT name, salary FROM hr.employees;
```

| Result |
|---|
| ERROR 1143 (42000): SELECT command denied to user 'hr_intern'@'localhost' for column 'salary' in table 'employees' |

> **Note:** In MySQL 8, `GRANT` no longer creates users. Run `CREATE USER` first, then `GRANT`.

## SHOW GRANTS

```sql
SHOW GRANTS FOR 'shop_app'@'10.0.0.%';
```

| Grants for shop_app@10.0.0.% |
|---|
| GRANT USAGE ON \*.\* TO \`shop_app\`@\`10.0.0.%\` |
| GRANT SELECT, INSERT, UPDATE, DELETE ON \`shop\`.\* TO \`shop_app\`@\`10.0.0.%\` |

`SHOW GRANTS;` (no FOR) shows your own privileges.

## REVOKE: taking privileges back

```sql
-- App should never delete orders; take DELETE away
REVOKE DELETE ON shop.* FROM 'shop_app'@'10.0.0.%';

-- Remove everything from a user (account stays)
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'hr_intern'@'localhost';

SHOW GRANTS FOR 'shop_app'@'10.0.0.%';
```

| Grants for shop_app@10.0.0.% |
|---|
| GRANT USAGE ON \*.\* TO \`shop_app\`@\`10.0.0.%\` |
| GRANT SELECT, INSERT, UPDATE ON \`shop\`.\* TO \`shop_app\`@\`10.0.0.%\` |

> **Note:** REVOKE must match the level it was granted at. A privilege granted on `shop.*` cannot be revoked with `ON shop.orders`.

## Roles (MySQL 8)

A **role** is a named bundle of privileges. Like a job title in a company: "Cashier" comes with a fixed set of permissions; new cashiers just get the title.

```sql
-- 1. Create roles
CREATE ROLE 'app_read', 'app_write';

-- 2. Give privileges to roles
GRANT SELECT ON shop.* TO 'app_read';
GRANT INSERT, UPDATE, DELETE ON shop.* TO 'app_write';

-- 3. Give roles to users
CREATE USER 'priya'@'localhost' IDENTIFIED BY 'Priya#Pass1';
GRANT 'app_read', 'app_write' TO 'priya'@'localhost';

-- 4. Make roles active automatically at login
SET DEFAULT ROLE ALL TO 'priya'@'localhost';

-- Check what priya effectively has
SHOW GRANTS FOR 'priya'@'localhost' USING 'app_read', 'app_write';
```

| Grants for priya@localhost |
|---|
| GRANT USAGE ON \*.\* TO \`priya\`@\`localhost\` |
| GRANT SELECT, INSERT, UPDATE, DELETE ON \`shop\`.\* TO \`priya\`@\`localhost\` |
| GRANT \`app_read\`@\`%\`,\`app_write\`@\`%\` TO \`priya\`@\`localhost\` |

> **Tip:** Without `SET DEFAULT ROLE`, a granted role is inactive until the user runs `SET ROLE ...`. This surprises many people.

Remove a role: `REVOKE 'app_write' FROM 'priya'@'localhost';` and `DROP ROLE 'app_write';`.

## FLUSH PRIVILEGES: when is it needed?

`FLUSH PRIVILEGES` reloads the grant tables from disk into memory.

| You changed privileges with... | FLUSH needed? |
|---|---|
| `CREATE USER`, `ALTER USER`, `GRANT`, `REVOKE`, `DROP USER` | No, applied immediately |
| Direct `INSERT`/`UPDATE` on `mysql.user` etc. (not recommended) | Yes |

> **Interview tip:** "Do you always need FLUSH PRIVILEGES after GRANT?" Answer: No. Only after editing grant tables directly with DML.

## Principle of least privilege

Give every account the **minimum** privileges it needs, nothing more.

| Account | Gets | Never gets |
|---|---|---|
| Web app | SELECT/INSERT/UPDATE on its own DB | DROP, GRANT, global privileges |
| Reporting / BI | SELECT on needed tables or views | Any write privilege |
| Migration tool | CREATE/ALTER/INDEX on its DB, only during deploys | Access to other DBs |
| DBA | Global privileges, from localhost or a bastion host | Shared password |

Practical rules:

- Never let applications connect as `root`.
- One user per application/service, so you can audit and revoke separately.
- Restrict the host part (`'10.0.0.%'`, not `'%'`).
- Expose sensitive data through [views](../08_Database_Objects/01-views.md) and grant SELECT on the view only.
- Review with `SHOW GRANTS` regularly; lock or drop unused accounts.

## Common mistakes

- Using `root` or `ALL PRIVILEGES ON *.*` for the application user.
- Forgetting that `'user'@'localhost'` and `'user'@'%'` are separate accounts, then wondering why grants "don't work".
- Expecting `GRANT ... IDENTIFIED BY` to create a user (removed in MySQL 8).
- Granting a role but not setting it as default, so the user sees "access denied".
- Running `FLUSH PRIVILEGES` after every GRANT out of habit (harmless, but shows a misunderstanding).
- Revoking at a different level than the grant (e.g. table level vs database level).

## Interview questions

**Q1. What is DCL? Name its commands.**
Data Control Language controls access to data. Commands: `GRANT` and `REVOKE`.

**Q2. Difference between GRANT and REVOKE?**
GRANT gives privileges to a user or role; REVOKE takes them away.

**Q3. What is a role in MySQL 8?**
A named collection of privileges that can be granted to many users, making permission management easier.

**Q4. What does WITH GRANT OPTION do?**
It lets the user pass on the privileges they hold to other users. Give it only to admins.

**Q5. When is FLUSH PRIVILEGES required?**
Only when grant tables are modified directly with INSERT/UPDATE/DELETE. Account-management statements take effect immediately.

**Q6. What is the principle of least privilege?**
Each user or program gets only the permissions needed for its job, which limits damage from bugs, leaks or attacks like [SQL injection](02-sql-injection.md).

## Quick recap

- An account is `'user'@'host'`; create with `CREATE USER`, change with `ALTER USER`, remove with `DROP USER`.
- `GRANT privileges ON level TO account` at global (`*.*`), database (`db.*`), table, column or routine level.
- `REVOKE ... FROM ...` removes privileges; `SHOW GRANTS FOR` lists them.
- MySQL 8 roles bundle privileges; remember `SET DEFAULT ROLE`.
- `FLUSH PRIVILEGES` is needed only after direct edits to grant tables.
- Least privilege: one limited user per app, no root, restricted hosts.
