# SQL Injection और उससे बचाव

SQL injection एक attack है जिसमें user input को SQL string में जोड़ दिया जाता है और query बदल जाती है। Placeholders वाले prepared statements इसे रोकते हैं।

## क्या और क्यों

सोचिए एक bank clerk है जो withdrawal slip को cashier के सामने बिल्कुल वैसे ही पढ़ देता है जैसा लिखा है। एक customer लिखता है: "मुझे 500 रुपये दो, और vault भी खोल दो।" अगर clerk बिना सोचे सब पढ़ दे, तो vault खुल जाएगा। SQL injection भी यही है: application user का text SQL command में चिपका देता है, और database वह text जो भी कहे, execute कर देता है।

यह सालों से OWASP Top 10 में है क्योंकि इसे exploit करना आसान है और नुकसान बहुत बड़ा: data चोरी, data delete, बिना password admin login।

## यह होता कैसे है

मूल कारण है user input का SQL में **string concatenation**। एक typical vulnerable login (Node.js):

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

### Attack 1: `' OR '1'='1` से login bypass

Attacker username में `admin` और password में `' OR '1'='1` डालता है। Final SQL यह बन जाती है:

```sql
SELECT * FROM users
WHERE username = 'admin' AND password = '' OR '1'='1';
```

| user_id | username | password_hash | role |
|---|---|---|---|
| 1 | admin | $2b$10$Xa... | admin |
| 2 | ravi | $2b$10$Qe... | user |

क्योंकि `AND` की priority `OR` से ज़्यादा है, condition बन जाती है `(... AND ...) OR TRUE`, जो हर row के लिए true है। App को rows मिलती हैं और वह attacker को login करा देता है, अक्सर पहले user की तरह — यानी admin।

एक और classic: username `admin' -- ` बाकी query को comment out कर देता है, तो password check ग़ायब।

```sql
SELECT * FROM users WHERE username = 'admin' -- ' AND password = 'anything';
```

### Attack 2: UNION-based injection

एक product page `SELECT name, price FROM products WHERE product_id = ` + id बनाता है। Attacker भेजता है `id = 0 UNION SELECT username, password_hash FROM users`:

```sql
SELECT name, price FROM products WHERE product_id = 0
UNION SELECT username, password_hash FROM users;
```

| name | price |
|---|---|
| admin | $2b$10$Xa... |
| ravi | $2b$10$Qe... |

अब page usernames और password hashes दिखा रहा है। Attacker पहले `ORDER BY 1`, `ORDER BY 2`... से column count का अंदाज़ा लगाता है जब तक error न आए। `UNION` results कैसे जोड़ता है, यह [UNION](../06_Joins_and_Set_Operations/05-union-intersect-except.md) में देखें।

### Attack 3: blind injection

जब page न data दिखाता है न error, attacker हाँ/ना वाले सवाल पूछता है:

- **Boolean-based:** `id = 5 AND SUBSTRING((SELECT password_hash FROM users WHERE user_id=1),1,1) = '$'` — true हो तो page सामान्य, false हो तो ख़ाली।
- **Time-based:** `id = 5 AND IF(SUBSTRING(DATABASE(),1,1)='s', SLEEP(5), 0)` — 5 सेकंड की देरी मतलब "हाँ"।

धीमा है, लेकिन sqlmap जैसे automated tools इसी तरह पूरा database निकाल लेते हैं।

### और ख़तरनाक payloads

```sql
-- Stacked query (सिर्फ़ तब चलती है जब driver multiple statements की अनुमति दे)
1; DROP TABLE orders; --
```

> **Note:** Node का mysql2 और ज़्यादातर drivers default में multiple statements बंद रखते हैं (`multipleStatements: false`)। इसे ऐसे ही रहने दें।

## असली प्रभाव

| प्रभाव | उदाहरण |
|---|---|
| Authentication bypass | बिना password admin बनकर login |
| Data चोरी | Customers, card data, password hashes dump करना |
| Data tampering | `UPDATE accounts SET balance = 1000000` |
| Data loss | `DROP TABLE`, `DELETE FROM` |
| Server takeover | अगर DB user के पास `FILE` privilege है तो `SELECT ... INTO OUTFILE` से files लिखना |
| Legal और business | Data-protection कानूनों के तहत जुर्माना, customers का भरोसा ख़त्म |

## बचाव 1: prepared statements (parameterized queries)

यही असली समाधान है। SQL text और data **अलग-अलग** भेजे जाते हैं। Database पहले query compile करता है, फिर input को सिर्फ़ एक value मानता है, कभी SQL code नहीं। `' OR '1'='1` बस एक password string बन जाता है जो किसी से match नहीं करती।

### MySQL में ही: PREPARE / EXECUTE

```sql
PREPARE stmt FROM 'SELECT user_id, username, role FROM users WHERE username = ? AND password_hash = ?';
SET @u = 'admin';
SET @p = ''' OR ''1''=''1';
EXECUTE stmt USING @u, @p;
DEALLOCATE PREPARE stmt;
```

Result: empty set — injection string सिर्फ़ data है।

| user_id | username | role |
|---|---|---|

### Node.js में mysql2 (`?` placeholders)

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

फिर password को code में `bcrypt.compare()` से compare करें — plain password को SQL में कभी store या compare न करें।

### Java में PreparedStatement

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

> **Interview tip:** Placeholders सिर्फ़ **values** के लिए काम करते हैं। Table name, column name और `ORDER BY` direction parameter नहीं बन सकते। उनके लिए whitelist इस्तेमाल करें: `const col = ['name','salary'].includes(input) ? input : 'name';`।

> **Note:** Stored procedures तभी सुरक्षित हैं जब वे अंदर `CONCAT` से dynamic SQL न बनाएँ। अगर बनाते हैं, तो वहाँ भी `PREPARE ... USING` इस्तेमाल करें।

## बचाव 2: least privilege

अगर injection हो भी जाए, तो नुकसान सीमित करें। Application user के पास सिर्फ़ उतना हो जितना ज़रूरी है:

```sql
CREATE USER 'app_user'@'10.0.%' IDENTIFIED BY 'Str0ng#Pass';
GRANT SELECT, INSERT, UPDATE ON shop.* TO 'app_user'@'10.0.%';
-- न DROP, न FILE, न GRANT OPTION, कभी root नहीं
```

विस्तार [Users and privileges](03-users-and-privileges.md) में।

## बचाव 3: input validation

- API boundary पर type, length और format validate करें (age 0–150 का integer, email pattern से match करे, id numeric हो)।
- **Allow-list** (सिर्फ़ ये values valid हैं) को block-list (quotes हटा दो) से ज़्यादा प्राथमिकता दें — block-list का bypass attacker हमेशा ढूँढ लेता है।
- Validation दूसरी परत है, parameters का विकल्प नहीं।

## बचाव 4: ORMs और query builders

Sequelize, Prisma, TypeORM, Hibernate और Knex सामान्य API इस्तेमाल करने पर ख़ुद parameterize करते हैं:

```js
// Safe: Sequelize builds a parameterized query
await User.findOne({ where: { username } });

// Unsafe: raw query with string interpolation
await sequelize.query(`SELECT * FROM users WHERE username = '${username}'`);

// Safe raw query: use replacements
await sequelize.query('SELECT * FROM users WHERE username = ?', { replacements: [username] });
```

## बचाव 5: escaping (आख़िरी उपाय)

Escaping `'` को `\'` बना देता है ताकि वह string के अंदर ही रहे। इसे सिर्फ़ legacy code के लिए इस्तेमाल करें जो अभी convert नहीं हो सकता (Node में `mysql.escape(value)`, PHP में `mysqli_real_escape_string`)। एक बार भूलना आसान है, गलत character set में टूट जाता है, और numeric context जैसे `WHERE id = 1 OR 1=1` में कुछ नहीं करता।

## Defence in depth सारांश

| परत | क्या रोकती / सीमित करती है |
|---|---|
| Prepared statements | ख़ुद injection को — मुख्य बचाव |
| Allow-list validation | गलत identifiers, गलत types |
| Least privilege | सफल injection के बाद का नुकसान |
| Generic error messages | Attacker के काम आने वाली जानकारी का leak |
| WAF और monitoring | ज्ञात attack patterns, alerts |
| Hashed passwords (bcrypt) | चोरी हुए data की उपयोगिता |

## Common mistakes

- सोचना "frontend validate कर रहा है" — attacker सीधे API call करता है।
- Placeholders की जगह template strings के साथ `query()` इस्तेमाल करना।
- Manually escape करना और एक field भूल जाना।
- Users को raw MySQL error messages दिखाना।
- App को `root` से connect करना।
- Database में पहले से मौजूद data पर भरोसा करना (second-order injection) — हर जगह parameterize करें।

## Interview questions

**Q1. SQL injection क्या है?**
एक attack जिसमें untrusted input SQL query में concatenate होकर उसका logic बदल देता है, और attacker data पढ़, बदल या delete कर सकता है।

**Q2. `' OR '1'='1` login कैसे bypass करता है?**
यह string बंद करके `OR '1'='1'` जोड़ देता है जो हमेशा true है, तो `WHERE` हर row से match करता है और app attacker को login करा देता है।

**Q3. SQL injection कैसे रोकें?**
हर जगह prepared statements / parameterized queries इस्तेमाल करें; साथ में allow-list validation, least-privilege DB users और generic error messages।

**Q4. Prepared statements काम क्यों करते हैं?**
Data bind होने से पहले query का structure compile हो जाता है, इसलिए input हमेशा value माना जाता है, कभी SQL code नहीं।

**Q5. क्या table या column name को parameterize कर सकते हैं?**
नहीं। Code में allowed names की whitelist इस्तेमाल करें।

**Q6. Blind SQL injection क्या है?**
ऐसा injection जिसमें कोई data नहीं दिखता; attacker true/false page के अंतर या `SLEEP()` जैसी देरी से data का अनुमान लगाता है।

## Quick recap

- मूल कारण: user input को SQL strings में जोड़ना।
- Attacks: login bypass (`' OR '1'='1`, `--`), UNION-based data चोरी, blind (boolean/time)।
- समाधान: prepared statements — `PREPARE/EXECUTE`, mysql2 `?`, Java `PreparedStatement`।
- Identifiers के लिए whitelist; placeholders सिर्फ़ values के लिए।
- साथ में least privilege, validation, ORMs, generic errors।
- Escaping आख़िरी उपाय है, बचाव नहीं।
