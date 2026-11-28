# INSERT, UPDATE और DELETE

INSERT rows जोड़ता है, UPDATE उन्हें बदलता है और DELETE हटाता है। हर रूप सीखें, upserts, safe updates mode और DELETE vs TRUNCATE के साथ।

## क्या और क्यों

वापस स्कूल register पर चलें। Register छप गया (table बन गई), अब रोज़ का काम है:

| Register का काम | SQL |
|---|---|
| नया student आया: नई line लिखें | INSERT |
| Student का section बदला: line सही करें | UPDATE |
| Student चला गया: line काट दें | DELETE |

ये तीनों DML commands हैं। Transaction के अंदर इन्हें rollback कर सकते हैं, इसलिए ये DDL से ज़्यादा सुरक्षित हैं (देखें [SQL command types](02-sql-command-types.md))।

इस page का setup:

```sql
CREATE TABLE products (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL UNIQUE,
  price      DECIMAL(10,2) NOT NULL,
  stock      INT DEFAULT 0
);
```

## INSERT

### एक row

```sql
-- column list के साथ (सुझाया गया)
INSERT INTO products (name, price, stock) VALUES ('Pen', 10.00, 100);

-- बिना column list: हर column की value, table के क्रम में
INSERT INTO products VALUES (NULL, 'Pencil', 5.00, 200);
```

AUTO_INCREMENT column के लिए `NULL` (या `DEFAULT`) देने पर MySQL अगला number खुद चुनता है। छूटे हुए columns को उनका DEFAULT या NULL मिलता है।

```sql
INSERT INTO products (name, price) VALUES ('Eraser', 3.00);
SELECT * FROM products;
```

| product_id | name | price | stock |
|---|---|---|---|
| 1 | Pen | 10.00 | 100 |
| 2 | Pencil | 5.00 | 200 |
| 3 | Eraser | 3.00 | 0 |

```sql
SELECT LAST_INSERT_ID();
```

| LAST_INSERT_ID() |
|---|
| 3 |

> **Tip:** Column list हमेशा लिखें। अगर बाद में कोई column जोड़े, तो बिना list का `INSERT INTO t VALUES (...)` टूट जाता है।

### कई rows

एक statement, कई rows: कई अकेले inserts से बहुत तेज़ (एक network round trip, एक commit)।

```sql
INSERT INTO products (name, price, stock) VALUES
  ('Notebook', 40.00, 50),
  ('Ruler',    15.00, 80),
  ('Marker',   25.00, 60);
```

| Result |
|---|
| Query OK, 3 rows affected. Records: 3  Duplicates: 0  Warnings: 0 |

### INSERT ... SELECT

Query की rows मौजूदा table में copy करें।

```sql
CREATE TABLE low_stock LIKE products;

INSERT INTO low_stock (product_id, name, price, stock)
SELECT product_id, name, price, stock
FROM products
WHERE stock < 60;

SELECT name, stock FROM low_stock;
```

| name | stock |
|---|---|
| Eraser | 0 |
| Notebook | 50 |

### INSERT IGNORE

Duplicate key जैसी errors को warnings में बदल देता है और पूरा statement fail करने की जगह खराब rows छोड़ देता है।

```sql
INSERT IGNORE INTO products (name, price) VALUES ('Pen', 12.00), ('Stapler', 90.00);
```

| Result |
|---|
| Query OK, 1 row affected, 1 warning. Records: 2  Duplicates: 1  Warnings: 1 |

'Pen' पहले से है (UNIQUE name), इसलिए सिर्फ 'Stapler' insert हुआ।

> **Note:** INSERT IGNORE दूसरी समस्याओं (जैसे कटे हुए values) को भी warnings में छिपा देता है। उसके बाद `SHOW WARNINGS;` चलाएँ।

### ON DUPLICATE KEY UPDATE (upsert)

अगर row PRIMARY KEY या UNIQUE key तोड़ती, तो मौजूदा row को update कर दें। "Stock में जोड़ो" या counters के लिए बढ़िया।

```sql
INSERT INTO products (name, price, stock)
VALUES ('Pen', 10.00, 50) AS new
ON DUPLICATE KEY UPDATE stock = products.stock + new.stock;

SELECT name, stock FROM products WHERE name = 'Pen';
```

| name | stock |
|---|---|
| Pen | 150 |

Rows affected: **1** = insert हुआ, **2** = मौजूदा row update हुई, **0** = मौजूदा row में पहले से वही values थीं।

> **Note:** Row alias syntax (`AS new`, MySQL 8.0.19+) पुराने `VALUES(stock)` function की जगह लेता है, जो 8.0.20 से deprecated है पर अभी भी चलता है।

### REPLACE

REPLACE, INSERT की तरह काम करता है, पर key टकराव पर **पुरानी row delete करके नई insert करता है**।

```sql
REPLACE INTO products (product_id, name, price) VALUES (1, 'Pen', 11.00);
SELECT * FROM products WHERE product_id = 1;
```

| product_id | name | price | stock |
|---|---|---|---|
| 1 | Pen | 11.00 | 0 |

Stock 0 हो गया क्योंकि पुरानी row delete हुई और नई row को DEFAULT मिला। यही REPLACE का classic जाल है।

| Statement | Duplicate key पर | बाकी columns | Triggers चलते हैं |
|---|---|---|---|
| INSERT | Error | - | INSERT |
| INSERT IGNORE | Row छोड़ें, warning | वैसे ही रहते हैं | छोड़ी गई row के लिए कोई नहीं |
| ON DUPLICATE KEY UPDATE | चुने हुए columns update | वैसे ही रहते हैं | INSERT या UPDATE |
| REPLACE | पुरानी row delete, नई insert | Defaults पर reset | DELETE + INSERT |

> **Interview tip:** REPLACE की जगह ON DUPLICATE KEY UPDATE को प्राथमिकता दें। REPLACE चुपचाप columns reset करता है और foreign key children तोड़ सकता है (ON DELETE CASCADE उन्हें हटा देता है)।

## UPDATE

### WHERE के साथ

```sql
UPDATE products
SET price = 12.00
WHERE name = 'Pen';
```

| Result |
|---|
| Query OK, 1 row affected. Rows matched: 1  Changed: 1  Warnings: 0 |

### कई columns और expressions

```sql
UPDATE products
SET price = price * 1.10,      -- 10% कीमत बढ़ाएँ
    stock = stock - 5
WHERE stock >= 60;

SELECT name, price, stock FROM products WHERE stock >= 55;
```

| name | price | stock |
|---|---|---|
| Pencil | 5.50 | 195 |
| Ruler | 16.50 | 75 |
| Marker | 27.50 | 55 |

CASE, subqueries और joins भी इस्तेमाल कर सकते हैं:

```sql
UPDATE products
SET stock = CASE WHEN stock = 0 THEN 10 ELSE stock END;

UPDATE employees e
JOIN departments d ON e.dept_id = d.dept_id
SET e.salary = e.salary + 5000
WHERE d.dept_name = 'IT';
```

CASE के बारे में और [CASE expression](../03_Querying_Data/06-case-expression.md) में।

### बिना WHERE के update

```sql
UPDATE products SET stock = 0;   -- हर row!
```

SQL की सबसे खतरनाक typo यही है। इसीलिए safe updates mode है।

### Safe updates mode

`sql_safe_updates` चालू हो तो MySQL ऐसे UPDATE या DELETE मना कर देता है जिनमें key column पर WHERE नहीं और LIMIT भी नहीं। MySQL Workbench इसे default चालू रखता है।

```sql
SET SQL_SAFE_UPDATES = 1;
UPDATE products SET stock = 0;
```

| Result |
|---|
| ERROR 1175 (HY000): You are using safe update mode and you tried to update a table without a WHERE that uses a KEY column. |

```sql
UPDATE products SET stock = 0 WHERE product_id = 3;   -- अनुमति है (key column)
SET SQL_SAFE_UPDATES = 0;   -- सिर्फ तभी बंद करें जब सच में पूरी table बदलनी हो
```

> **Tip:** किसी भी UPDATE या DELETE से पहले वही WHERE SELECT के साथ चलाएँ: `SELECT * FROM products WHERE stock >= 60;`। Rows सही लगें, तब SELECT को UPDATE में बदलें।

## DELETE

### WHERE के साथ

```sql
DELETE FROM products WHERE name = 'Stapler';
```

| Result |
|---|
| Query OK, 1 row affected |

ORDER BY और LIMIT के साथ delete (जैसे 2 सबसे सस्ते items):

```sql
DELETE FROM products ORDER BY price LIMIT 2;
```

Join इस्तेमाल करके delete:

```sql
DELETE e
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_name = 'Closed Branch';
```

### सारी rows delete

```sql
DELETE FROM products;
```

सारी rows चली जाती हैं, पर table रहती है और AUTO_INCREMENT वहीं से आगे चलता है। अगला insert आखिरी इस्तेमाल हुई id के बाद से चलेगा, 1 से नहीं।

### Transaction से undo

```sql
START TRANSACTION;
DELETE FROM products WHERE price < 10;
SELECT COUNT(*) FROM products;   -- असर जाँचें
ROLLBACK;                        -- अरे, वापस लाएँ
```

विवरण [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md) में।

## DELETE vs TRUNCATE

| बिंदु | DELETE | TRUNCATE |
|---|---|---|
| Command type | DML | DDL |
| WHERE | अनुमति है | अनुमति नहीं (हमेशा सारी rows) |
| कैसे | Row-by-row, हर एक logged | Table storage drop करके दोबारा बनाता है |
| लाखों rows पर speed | धीमा | बहुत तेज़ |
| Rollback | हाँ, transaction के अंदर | नहीं (implicit commit) |
| AUTO_INCREMENT | Reset नहीं | 1 पर reset |
| Triggers | ON DELETE triggers चलते हैं | नहीं चलते |
| Rows affected report | असली गिनती | 0 |
| Foreign key से referenced | चलता है अगर हटाई गई rows पर कोई child row point न करे | Fail |

```sql
TRUNCATE TABLE low_stock;
```

| Result |
|---|
| Query OK, 0 rows affected |

DROP के साथ पूरी तीन-तरफा तुलना [Table operations](05-table-operations.md) में है।

## आम गलतियाँ

- बिना WHERE के UPDATE या DELETE, पूरी table साफ।
- REPLACE को upsert की तरह इस्तेमाल करना और दूसरे columns की values खोना।
- बिना column list के `INSERT INTO t VALUES (...)`, जो table बदलने पर टूट जाता है।
- Loop में एक-एक row insert करना, एक multi-row INSERT की जगह।
- INSERT IGNORE इस्तेमाल करके warnings कभी न जाँचना।
- WHERE में `= NULL` से तुलना (हमेशा false); `IS NULL` इस्तेमाल करें। देखें [NULL handling](../03_Querying_Data/05-null-handling.md)।
- DELETE से AUTO_INCREMENT reset होने की उम्मीद।

## Interview questions

**Q1. Row insert करना या अगर पहले से हो तो update करना कैसे करते हैं?**
`INSERT ... ON DUPLICATE KEY UPDATE`, जिसे duplicate पहचानने के लिए PRIMARY KEY या UNIQUE index चाहिए।

**Q2. REPLACE vs ON DUPLICATE KEY UPDATE?**
REPLACE पुरानी row delete करके नई insert करता है, न बताए गए columns reset करता है और delete triggers चलाता है। ON DUPLICATE KEY UPDATE मौजूदा row के सिर्फ बताए गए columns बदलता है।

**Q3. INSERT IGNORE क्या है?**
ऐसा INSERT जो duplicate keys जैसी errors को warnings में बदलता है और उन rows को छोड़ देता है।

**Q4. Safe updates mode क्या है?**
एक setting (`sql_safe_updates`) जो key-based WHERE या LIMIT के बिना UPDATE/DELETE को रोकती है, error 1175।

**Q5. DELETE vs TRUNCATE?**
DELETE DML है, WHERE support करता है, हर row log करता है, rollback हो सकता है और AUTO_INCREMENT रखता है। TRUNCATE DDL है, सारी rows तेज़ी से हटाता है, rollback नहीं होता और AUTO_INCREMENT reset करता है।

**Q6. एक table से दूसरी में rows कैसे copy करते हैं?**
`INSERT INTO target (cols) SELECT cols FROM source WHERE ...;`

## Quick recap

- INSERT: हमेशा columns लिखें; speed के लिए multi-row INSERT; `LAST_INSERT_ID()` नई id देता है।
- INSERT ... SELECT query results को table में copy करता है।
- Duplicates: INSERT IGNORE छोड़ता है, ON DUPLICATE KEY UPDATE update करता है, REPLACE delete करके दोबारा insert करता है।
- UPDATE और DELETE को WHERE चाहिए; पहले SELECT से जाँचें।
- Safe updates mode (error 1175) छूटे WHERE से बचाता है।
- जोखिम वाले बदलाव transaction में रखें ताकि ROLLBACK कर सकें।
- DELETE DML है और id counter रखता है; TRUNCATE DDL है और उसे reset करता है।
