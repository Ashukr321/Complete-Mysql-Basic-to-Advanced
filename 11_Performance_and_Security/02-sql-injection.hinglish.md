# SQL Injection aur usse kaise bachein

SQL injection ek attack hai jisme user input SQL string mein jod diya jaata hai aur query badal jaati hai. Placeholders wale prepared statements isko rokte hain.

## Kya aur kyun

Socho ek bank clerk hai jo withdrawal slip ko cashier ke saamne bilkul waise hi padh deta hai jaisa likha hai. Ek customer likhta hai: "Mujhe 500 rupaye do, aur vault bhi khol do." Agar clerk bina soche sab padh de, to vault khul jaayega. SQL injection bhi yahi hai: application user ka text SQL command mein chipka deta hai, aur database woh text jo bhi bole, execute kar deta hai.

Yeh saalon se OWASP Top 10 mein hai kyunki exploit karna aasaan hai aur nuksaan bahut bada: data chori, data delete, bina password admin login.

## Yeh hota kaise hai

Root cause hai user input ka SQL mein **string concatenation**. Ek typical vulnerable login (Node.js):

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

### Attack 1: `' OR '1'='1` se login bypass

Attacker username mein `admin` aur password mein `' OR '1'='1` daalta hai. Final SQL yeh ban jaati hai:

```sql
SELECT * FROM users
WHERE username = 'admin' AND password = '' OR '1'='1';
```

| user_id | username | password_hash | role |
|---|---|---|---|
| 1 | admin | $2b$10$Xa... | admin |
| 2 | ravi | $2b$10$Qe... | user |

Kyunki `AND` ki priority `OR` se zyada hai, condition ban jaati hai `(... AND ...) OR TRUE`, jo har row ke liye true hai. App ko rows milti hain aur woh attacker ko login kara deta hai, aksar pehle user ki tarah — yaani admin.

Ek aur classic: username `admin' -- ` baaki query ko comment out kar deta hai, to password check gayab.

```sql
SELECT * FROM users WHERE username = 'admin' -- ' AND password = 'anything';
```

### Attack 2: UNION-based injection

Ek product page `SELECT name, price FROM products WHERE product_id = ` + id banata hai. Attacker bhejta hai `id = 0 UNION SELECT username, password_hash FROM users`:

```sql
SELECT name, price FROM products WHERE product_id = 0
UNION SELECT username, password_hash FROM users;
```

| name | price |
|---|---|
| admin | $2b$10$Xa... |
| ravi | $2b$10$Qe... |

Ab page usernames aur password hashes dikha raha hai. Attacker pehle `ORDER BY 1`, `ORDER BY 2`... se column count guess karta hai jab tak error na aaye. `UNION` results kaise combine karta hai, yeh [UNION](../06_Joins_and_Set_Operations/05-union-intersect-except.md) mein dekho.

### Attack 3: blind injection

Jab page na data dikhata hai na error, attacker haan/na wale sawaal poochta hai:

- **Boolean-based:** `id = 5 AND SUBSTRING((SELECT password_hash FROM users WHERE user_id=1),1,1) = '$'` — true ho to page normal, false ho to khaali.
- **Time-based:** `id = 5 AND IF(SUBSTRING(DATABASE(),1,1)='s', SLEEP(5), 0)` — 5 second delay matlab "haan".

Slow hai, lekin sqlmap jaise automated tools isi tarah poora database nikaal lete hain.

### Aur khatarnaak payloads

```sql
-- Stacked query (sirf tab chalti hai jab driver multiple statements allow kare)
1; DROP TABLE orders; --
```

> **Note:** Node ka mysql2 aur zyada tar drivers default mein multiple statements band rakhte hain (`multipleStatements: false`). Isko aise hi rehne do.

## Asli impact

| Impact | Example |
|---|---|
| Authentication bypass | Bina password admin ban kar login |
| Data chori | Customers, card data, password hashes dump karna |
| Data tampering | `UPDATE accounts SET balance = 1000000` |
| Data loss | `DROP TABLE`, `DELETE FROM` |
| Server takeover | Agar DB user ke paas `FILE` privilege hai to `SELECT ... INTO OUTFILE` se files likhna |
| Legal aur business | Data-protection laws ke under fine, customers ka bharosa khatam |

## Bachav 1: prepared statements (parameterized queries)

Yahi asli fix hai. SQL text aur data **alag-alag** bheje jaate hain. Database pehle query compile karta hai, phir input ko sirf ek value maanta hai, kabhi SQL code nahi. `' OR '1'='1` bas ek password string ban jaata hai jo kisi se match nahi karti.

### MySQL mein hi: PREPARE / EXECUTE

```sql
PREPARE stmt FROM 'SELECT user_id, username, role FROM users WHERE username = ? AND password_hash = ?';
SET @u = 'admin';
SET @p = ''' OR ''1''=''1';
EXECUTE stmt USING @u, @p;
DEALLOCATE PREPARE stmt;
```

Result: empty set — injection string sirf data hai.

| user_id | username | role |
|---|---|---|

### Node.js mein mysql2 (`?` placeholders)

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

Phir password ko code mein `bcrypt.compare()` se compare karo — plain password SQL mein kabhi store ya compare mat karo.

### Java mein PreparedStatement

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

> **Interview tip:** Placeholders sirf **values** ke liye kaam karte hain. Table name, column name aur `ORDER BY` direction parameter nahi ban sakte. Unke liye whitelist use karo: `const col = ['name','salary'].includes(input) ? input : 'name';`.

> **Note:** Stored procedures tabhi safe hain jab woh andar `CONCAT` se dynamic SQL na banayein. Agar banate hain, to wahan bhi `PREPARE ... USING` use karo.

## Bachav 2: least privilege

Agar injection ho bhi jaaye, to nuksaan limit karo. Application user ke paas sirf utna ho jitna chahiye:

```sql
CREATE USER 'app_user'@'10.0.%' IDENTIFIED BY 'Str0ng#Pass';
GRANT SELECT, INSERT, UPDATE ON shop.* TO 'app_user'@'10.0.%';
-- na DROP, na FILE, na GRANT OPTION, kabhi root nahi
```

Details [Users and privileges](03-users-and-privileges.md) mein.

## Bachav 3: input validation

- API boundary pe type, length aur format validate karo (age 0–150 ka integer, email pattern match kare, id numeric ho).
- **Allow-list** (sirf yeh values valid hain) ko block-list (quotes hata do) se zyada prefer karo — block-list ka bypass attacker hamesha dhundh leta hai.
- Validation doosri layer hai, parameters ka replacement nahi.

## Bachav 4: ORMs aur query builders

Sequelize, Prisma, TypeORM, Hibernate aur Knex normal API use karne pe khud parameterize karte hain:

```js
// Safe: Sequelize builds a parameterized query
await User.findOne({ where: { username } });

// Unsafe: raw query with string interpolation
await sequelize.query(`SELECT * FROM users WHERE username = '${username}'`);

// Safe raw query: use replacements
await sequelize.query('SELECT * FROM users WHERE username = ?', { replacements: [username] });
```

## Bachav 5: escaping (last resort)

Escaping `'` ko `\'` bana deta hai taaki woh string ke andar hi rahe. Isko sirf legacy code ke liye use karo jo abhi convert nahi ho sakta (Node mein `mysql.escape(value)`, PHP mein `mysqli_real_escape_string`). Ek baar bhoolna aasaan hai, galat character set mein toot jaata hai, aur numeric context jaise `WHERE id = 1 OR 1=1` mein kuch nahi karta.

## Defence in depth summary

| Layer | Kya rokta / limit karta hai |
|---|---|
| Prepared statements | Khud injection ko — primary defence |
| Allow-list validation | Galat identifiers, galat types |
| Least privilege | Successful injection ke baad ka nuksaan |
| Generic error messages | Attacker ke kaam aane wali information leak |
| WAF aur monitoring | Known attack patterns, alerts |
| Hashed passwords (bcrypt) | Chori hue data ki usefulness |

## Common mistakes

- Sochna "frontend validate kar raha hai" — attacker seedha API call karta hai.
- Placeholders ki jagah template strings ke saath `query()` use karna.
- Manually escape karna aur ek field bhool jaana.
- Users ko raw MySQL error messages dikhana.
- App ko `root` se connect karna.
- Database mein pehle se pade data pe bharosa karna (second-order injection) — har jagah parameterize karo.

## Interview questions

**Q1. SQL injection kya hai?**
Ek attack jisme untrusted input SQL query mein concatenate hoke uska logic badal deta hai, aur attacker data padh, badal ya delete kar sakta hai.

**Q2. `' OR '1'='1` login kaise bypass karta hai?**
Yeh string band karke `OR '1'='1'` jod deta hai jo hamesha true hai, to `WHERE` har row match karta hai aur app attacker ko login kara deta hai.

**Q3. SQL injection kaise rokein?**
Har jagah prepared statements / parameterized queries use karo; saath mein allow-list validation, least-privilege DB users aur generic error messages.

**Q4. Prepared statements kaam kyun karte hain?**
Data bind hone se pehle query ka structure compile ho jaata hai, isliye input hamesha value maana jaata hai, kabhi SQL code nahi.

**Q5. Kya table ya column name ko parameterize kar sakte hain?**
Nahi. Code mein allowed names ki whitelist use karo.

**Q6. Blind SQL injection kya hai?**
Aisa injection jisme koi data nahi dikhta; attacker true/false page difference ya `SLEEP()` jaise time delay se data guess karta hai.

## Quick recap

- Root cause: user input ko SQL strings mein jodna.
- Attacks: login bypass (`' OR '1'='1`, `--`), UNION-based data chori, blind (boolean/time).
- Fix: prepared statements — `PREPARE/EXECUTE`, mysql2 `?`, Java `PreparedStatement`.
- Identifiers ke liye whitelist; placeholders sirf values ke liye.
- Saath mein least privilege, validation, ORMs, generic errors.
- Escaping last resort hai, defence nahi.
