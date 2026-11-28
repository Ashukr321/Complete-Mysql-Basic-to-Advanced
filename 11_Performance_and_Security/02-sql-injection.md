# SQL Injection and How to Prevent It

SQL injection is an attack where user input is glued into a SQL string and changes the query. Prepared statements with placeholders stop it.

## What and why

Imagine a bank clerk who reads a withdrawal slip aloud to the cashier exactly as written. A customer writes: "Give me 500 rupees, and also open the vault." If the clerk reads everything without thinking, the vault opens. SQL injection is the same: the application pastes user text into a SQL command, and the database executes whatever that text says.

It has been in the OWASP Top 10 for years because it is easy to exploit and the damage is huge: data theft, data deletion, admin login without a password.

## How it happens

The root cause is **string concatenation** of user input into SQL. A typical vulnerable login (Node.js):

```js
// VULNERABLE - never do this
const sql = "SELECT * FROM users WHERE username = '" + username +
            "' AND password = '" + password + "'";
```

Sample `users` table:

| user_id | username | password_hash | role |
|---|---|---|---|
| 1 | admin | $2b$10$Xa... | admin |
| 2 | ravi | $2b$10$Qe... | user |

### Attack 1: login bypass with `' OR '1'='1`

The attacker types `admin` as username and `' OR '1'='1` as password. The final SQL becomes:

```sql
SELECT * FROM users
WHERE username = 'admin' AND password = '' OR '1'='1';
```

| user_id | username | password_hash | role |
|---|---|---|---|
| 1 | admin | $2b$10$Xa... | admin |
| 2 | ravi | $2b$10$Qe... | user |

Because `AND` binds tighter than `OR`, the condition is `(... AND ...) OR TRUE`, which is true for every row. The app sees rows returned and logs the attacker in, often as the first user — admin.

Another classic: username `admin' -- ` comments out the rest of the query, so the password check disappears.

```sql
SELECT * FROM users WHERE username = 'admin' -- ' AND password = 'anything';
```

### Attack 2: UNION-based injection

A product page builds `SELECT name, price FROM products WHERE product_id = ` + id. The attacker sends `id = 0 UNION SELECT username, password_hash FROM users`:

```sql
SELECT name, price FROM products WHERE product_id = 0
UNION SELECT username, password_hash FROM users;
```

| name | price |
|---|---|
| admin | $2b$10$Xa... |
| ravi | $2b$10$Qe... |

The page now displays usernames and password hashes. The attacker first guesses the column count with `ORDER BY 1`, `ORDER BY 2`... until an error appears. See [UNION](../06_Joins_and_Set_Operations/05-union-intersect-except.md) for how `UNION` combines results.

### Attack 3: blind injection

When the page shows no data and no errors, the attacker asks yes/no questions:

- **Boolean-based:** `id = 5 AND SUBSTRING((SELECT password_hash FROM users WHERE user_id=1),1,1) = '$'` — the page looks normal if true, empty if false.
- **Time-based:** `id = 5 AND IF(SUBSTRING(DATABASE(),1,1)='s', SLEEP(5), 0)` — a 5-second delay means "yes".

Slow, but automated tools like sqlmap extract the whole database this way.

### Other dangerous payloads

```sql
-- Stacked query (works only if the driver allows multiple statements)
1; DROP TABLE orders; --
```

> **Note:** Node's mysql2 and most drivers disable multiple statements by default (`multipleStatements: false`). Keep it that way.

## Real impact

| Impact | Example |
|---|---|
| Authentication bypass | Log in as admin without a password |
| Data theft | Dump customers, card data, password hashes |
| Data tampering | `UPDATE accounts SET balance = 1000000` |
| Data loss | `DROP TABLE`, `DELETE FROM` |
| Server takeover | `SELECT ... INTO OUTFILE` to write files if the DB user has `FILE` privilege |
| Legal and business | Fines under data-protection laws, lost customer trust |

## Prevention 1: prepared statements (parameterized queries)

This is the real fix. The SQL text and the data are sent **separately**. The database compiles the query first, then treats the input purely as a value, never as SQL code. `' OR '1'='1` simply becomes a password string that matches nobody.

### In MySQL itself: PREPARE / EXECUTE

```sql
PREPARE stmt FROM 'SELECT user_id, username, role FROM users WHERE username = ? AND password_hash = ?';
SET @u = 'admin';
SET @p = ''' OR ''1''=''1';
EXECUTE stmt USING @u, @p;
DEALLOCATE PREPARE stmt;
```

Result: empty set — the injection string is just data.

| user_id | username | role |
|---|---|---|

### Node.js with mysql2 (`?` placeholders)

```js
const mysql = require('mysql2/promise');
const pool = mysql.createPool({ host: 'localhost', user: 'app_user', database: 'shop' });

async function findUser(username) {
  // execute() uses a server-side prepared statement; values are never parsed as SQL
  const [rows] = await pool.execute(
    'SELECT user_id, username, password_hash FROM users WHERE username = ?',
    [username]
  );
  return rows[0];
}
```

Then compare the password with `bcrypt.compare()` in code — never store or compare plain passwords in SQL.

### Java with PreparedStatement

```java
String sql = "SELECT user_id, username, password_hash FROM users WHERE username = ?";
try (PreparedStatement ps = conn.prepareStatement(sql)) {
    ps.setString(1, username);
    try (ResultSet rs = ps.executeQuery()) {
        if (rs.next()) {
            String hash = rs.getString("password_hash");
            // verify hash with BCrypt
        }
    }
}
```

> **Interview tip:** Placeholders work for **values** only. Table names, column names and `ORDER BY` direction cannot be parameters. For those, use a whitelist: `const col = ['name','salary'].includes(input) ? input : 'name';`.

> **Note:** Stored procedures are safe only if they do not build dynamic SQL with `CONCAT` inside. If they do, use `PREPARE ... USING` there too.

## Prevention 2: least privilege

Even if injection happens, limit the blast radius. The application user should have only what it needs:

```sql
CREATE USER 'app_user'@'10.0.%' IDENTIFIED BY 'Str0ng#Pass';
GRANT SELECT, INSERT, UPDATE ON shop.* TO 'app_user'@'10.0.%';
-- no DROP, no FILE, no GRANT OPTION, never root
```

Details in [Users and privileges](03-users-and-privileges.md).

## Prevention 3: input validation

- Validate type, length and format at the API boundary (age is an integer 0–150, email matches a pattern, id is numeric).
- Prefer **allow-lists** (only these values are valid) over block-lists (remove quotes) — attackers always find a bypass for block-lists.
- Validation is a second layer, not a replacement for parameters.

## Prevention 4: ORMs and query builders

Sequelize, Prisma, TypeORM, Hibernate and Knex parameterize automatically when you use their normal API:

```js
// Safe: Sequelize builds a parameterized query
await User.findOne({ where: { username } });

// Unsafe: raw query with string interpolation
await sequelize.query(`SELECT * FROM users WHERE username = '${username}'`);

// Safe raw query: use replacements
await sequelize.query('SELECT * FROM users WHERE username = ?', { replacements: [username] });
```

## Prevention 5: escaping (last resort)

Escaping turns `'` into `\'` so it stays inside the string. Use it only for legacy code you cannot convert yet (`mysql.escape(value)` in Node, `mysqli_real_escape_string` in PHP). It is easy to forget once, breaks with wrong character sets, and does nothing for numeric contexts like `WHERE id = 1 OR 1=1`.

## Defence in depth summary

| Layer | Stops / limits |
|---|---|
| Prepared statements | The injection itself — primary defence |
| Allow-list validation | Bad identifiers, wrong types |
| Least privilege | Damage after a successful injection |
| Generic error messages | Information leaks used by attackers |
| WAF and monitoring | Known attack patterns, alerts |
| Hashed passwords (bcrypt) | Usefulness of stolen data |

## Common mistakes

- Thinking "the frontend validates it" — attackers call the API directly.
- Using `query()` with template strings instead of placeholders.
- Escaping manually and missing one field.
- Showing raw MySQL error messages to users.
- Connecting the app as `root`.
- Trusting data already in the database (second-order injection) — parameterize everywhere.

## Interview questions

**Q1. What is SQL injection?**
An attack where untrusted input is concatenated into a SQL query and changes its logic, letting the attacker read, modify or delete data.

**Q2. How does `' OR '1'='1` bypass login?**
It closes the string and adds `OR '1'='1'`, which is always true, so the `WHERE` matches every row and the app logs the attacker in.

**Q3. How do you prevent SQL injection?**
Use prepared statements / parameterized queries everywhere; add allow-list validation, least-privilege DB users and generic error messages.

**Q4. Why do prepared statements work?**
The query structure is compiled before data is bound, so input is always treated as a value, never as SQL code.

**Q5. Can you parameterize a table or column name?**
No. Use a whitelist of allowed names in code.

**Q6. What is blind SQL injection?**
Injection where no data is shown; the attacker infers data through true/false page differences or time delays like `SLEEP()`.

## Quick recap

- Root cause: concatenating user input into SQL strings.
- Attacks: login bypass (`' OR '1'='1`, `--`), UNION-based data theft, blind (boolean/time).
- Fix: prepared statements — `PREPARE/EXECUTE`, mysql2 `?`, Java `PreparedStatement`.
- Whitelist identifiers; placeholders are only for values.
- Add least privilege, validation, ORMs, generic errors.
- Escaping is a last resort, not a defence.
