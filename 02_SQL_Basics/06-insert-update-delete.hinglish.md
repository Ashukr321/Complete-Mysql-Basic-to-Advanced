# INSERT, UPDATE aur DELETE

INSERT rows jodta hai, UPDATE unhe badalta hai aur DELETE hatata hai. Har form seekho, upserts, safe updates mode aur DELETE vs TRUNCATE ke saath.

## Kya aur kyun

Wapas school register par chalo. Register print ho gaya (table ban gayi), ab roz ka kaam hai:

| Register ka kaam | SQL |
|---|---|
| Naya student aaya: nayi line likho | INSERT |
| Student ka section badla: line sahi karo | UPDATE |
| Student chala gaya: line kaat do | DELETE |

Yeh teeno DML commands hain. Transaction ke andar inhe rollback kar sakte ho, isliye yeh DDL se zyada safe hain (dekho [SQL command types](02-sql-command-types.md)).

Is page ka setup:

```sql
CREATE TABLE products (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL UNIQUE,
  price      DECIMAL(10,2) NOT NULL,
  stock      INT DEFAULT 0
);
```

## INSERT

### Single row

```sql
-- column list ke saath (recommended)
INSERT INTO products (name, price, stock) VALUES ('Pen', 10.00, 100);

-- bina column list: har column ki value, table ke order mein
INSERT INTO products VALUES (NULL, 'Pencil', 5.00, 200);
```

AUTO_INCREMENT column ke liye `NULL` (ya `DEFAULT`) dene par MySQL agla number khud chunta hai. Chhoote hue columns ko unka DEFAULT ya NULL milta hai.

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

> **Tip:** Column list hamesha likho. Agar baad mein koi column add kare, to bina list ka `INSERT INTO t VALUES (...)` toot jaata hai.

### Multi-row

Ek statement, kai rows: kai single inserts se bahut fast (ek network round trip, ek commit).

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

Query ki rows existing table mein copy karo.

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

Duplicate key jaise errors ko warnings mein badal deta hai aur poora statement fail karne ki jagah kharab rows skip kar deta hai.

```sql
INSERT IGNORE INTO products (name, price) VALUES ('Pen', 12.00), ('Stapler', 90.00);
```

| Result |
|---|
| Query OK, 1 row affected, 1 warning. Records: 2  Duplicates: 1  Warnings: 1 |

'Pen' pehle se hai (UNIQUE name), isliye sirf 'Stapler' insert hua.

> **Note:** INSERT IGNORE doosri problems (jaise truncated values) ko bhi warnings mein chhupa deta hai. Uske baad `SHOW WARNINGS;` chalao.

### ON DUPLICATE KEY UPDATE (upsert)

Agar row PRIMARY KEY ya UNIQUE key todti, to existing row ko update kar do. "Stock mein jodo" ya counters ke liye perfect.

```sql
INSERT INTO products (name, price, stock)
VALUES ('Pen', 10.00, 50) AS new
ON DUPLICATE KEY UPDATE stock = products.stock + new.stock;

SELECT name, stock FROM products WHERE name = 'Pen';
```

| name | stock |
|---|---|
| Pen | 150 |

Rows affected: **1** = insert hua, **2** = existing row update hui, **0** = existing row mein pehle se wahi values thi.

> **Note:** Row alias syntax (`AS new`, MySQL 8.0.19+) purane `VALUES(stock)` function ki jagah leta hai, jo 8.0.20 se deprecated hai par abhi bhi chalta hai.

### REPLACE

REPLACE INSERT ki tarah kaam karta hai, par key conflict par **purani row delete karke nayi insert karta hai**.

```sql
REPLACE INTO products (product_id, name, price) VALUES (1, 'Pen', 11.00);
SELECT * FROM products WHERE product_id = 1;
```

| product_id | name | price | stock |
|---|---|---|---|
| 1 | Pen | 11.00 | 0 |

Stock 0 ho gaya kyunki purani row delete hui aur nayi row ko DEFAULT mila. Yahi REPLACE ka classic trap hai.

| Statement | Duplicate key par | Baaki columns | Triggers fire |
|---|---|---|---|
| INSERT | Error | - | INSERT |
| INSERT IGNORE | Row skip, warning | Wahi rehte hain | skipped row ke liye koi nahi |
| ON DUPLICATE KEY UPDATE | Chune hue columns update | Wahi rehte hain | INSERT ya UPDATE |
| REPLACE | Purani row delete, nayi insert | Defaults par reset | DELETE + INSERT |

> **Interview tip:** REPLACE ki jagah ON DUPLICATE KEY UPDATE prefer karo. REPLACE chupchaap columns reset karta hai aur foreign key children tod sakta hai (ON DELETE CASCADE unhe hata deta hai).

## UPDATE

### WHERE ke saath

```sql
UPDATE products
SET price = 12.00
WHERE name = 'Pen';
```

| Result |
|---|
| Query OK, 1 row affected. Rows matched: 1  Changed: 1  Warnings: 0 |

### Multiple columns aur expressions

```sql
UPDATE products
SET price = price * 1.10,      -- 10% price badhao
    stock = stock - 5
WHERE stock >= 60;

SELECT name, price, stock FROM products WHERE stock >= 55;
```

| name | price | stock |
|---|---|---|
| Pencil | 5.50 | 195 |
| Ruler | 16.50 | 75 |
| Marker | 27.50 | 55 |

CASE, subqueries aur joins bhi use kar sakte ho:

```sql
UPDATE products
SET stock = CASE WHEN stock = 0 THEN 10 ELSE stock END;

UPDATE employees e
JOIN departments d ON e.dept_id = d.dept_id
SET e.salary = e.salary + 5000
WHERE d.dept_name = 'IT';
```

CASE ke baare mein aur [CASE expression](../03_Querying_Data/06-case-expression.md) mein.

### Bina WHERE ke update

```sql
UPDATE products SET stock = 0;   -- har row!
```

SQL ki sabse khatarnak typo yahi hai. Isiliye safe updates mode hai.

### Safe updates mode

`sql_safe_updates` ON ho to MySQL aise UPDATE ya DELETE mana kar deta hai jismein key column par WHERE nahi aur LIMIT bhi nahi. MySQL Workbench ise default ON rakhta hai.

```sql
SET SQL_SAFE_UPDATES = 1;
UPDATE products SET stock = 0;
```

| Result |
|---|
| ERROR 1175 (HY000): You are using safe update mode and you tried to update a table without a WHERE that uses a KEY column. |

```sql
UPDATE products SET stock = 0 WHERE product_id = 3;   -- allowed (key column)
SET SQL_SAFE_UPDATES = 0;   -- sirf tab off karo jab sach mein poori table badalni ho
```

> **Tip:** Kisi bhi UPDATE ya DELETE se pehle wahi WHERE SELECT ke saath chalao: `SELECT * FROM products WHERE stock >= 60;`. Rows sahi lagein, tab SELECT ko UPDATE mein badlo.

## DELETE

### WHERE ke saath

```sql
DELETE FROM products WHERE name = 'Stapler';
```

| Result |
|---|
| Query OK, 1 row affected |

ORDER BY aur LIMIT ke saath delete (jaise 2 sabse saste items):

```sql
DELETE FROM products ORDER BY price LIMIT 2;
```

Join use karke delete:

```sql
DELETE e
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_name = 'Closed Branch';
```

### Saari rows delete

```sql
DELETE FROM products;
```

Saari rows chali jaati hain, par table rehti hai aur AUTO_INCREMENT wahin se aage chalta hai. Agla insert last used id ke baad se chalega, 1 se nahi.

### Transaction se undo

```sql
START TRANSACTION;
DELETE FROM products WHERE price < 10;
SELECT COUNT(*) FROM products;   -- asar check karo
ROLLBACK;                        -- oops, wapas lao
```

Details [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md) mein.

## DELETE vs TRUNCATE

| Point | DELETE | TRUNCATE |
|---|---|---|
| Command type | DML | DDL |
| WHERE | Allowed | Allowed nahi (hamesha saari rows) |
| Kaise | Row by row, har ek logged | Table storage drop karke recreate |
| Lakhon rows par speed | Slow | Bahut fast |
| Rollback | Haan, transaction ke andar | Nahi (implicit commit) |
| AUTO_INCREMENT | Reset nahi | 1 par reset |
| Triggers | ON DELETE triggers fire hote hain | Fire nahi hote |
| Rows affected report | Asli count | 0 |
| Foreign key se referenced | Chalta hai agar deleted rows par koi child row point na kare | Fail |

```sql
TRUNCATE TABLE low_stock;
```

| Result |
|---|
| Query OK, 0 rows affected |

DROP ke saath poora teen-tarfa comparison [Table operations](05-table-operations.md) mein hai.

## Common mistakes

- Bina WHERE ke UPDATE ya DELETE, poori table saaf.
- REPLACE ko upsert ki tarah use karna aur doosre columns ki values khona.
- Bina column list ke `INSERT INTO t VALUES (...)`, jo table badalne par toot jaata hai.
- Loop mein ek ek row insert karna ek multi-row INSERT ki jagah.
- INSERT IGNORE use karke warnings kabhi check na karna.
- WHERE mein `= NULL` se compare karna (hamesha false); `IS NULL` use karo. Dekho [NULL handling](../03_Querying_Data/05-null-handling.md).
- DELETE se AUTO_INCREMENT reset hone ki umeed.

## Interview questions

**Q1. Row insert karna ya agar pehle se ho to update karna kaise karte ho?**
`INSERT ... ON DUPLICATE KEY UPDATE`, jise duplicate pehchaanne ke liye PRIMARY KEY ya UNIQUE index chahiye.

**Q2. REPLACE vs ON DUPLICATE KEY UPDATE?**
REPLACE purani row delete karke nayi insert karta hai, unspecified columns reset karta hai aur delete triggers fire karta hai. ON DUPLICATE KEY UPDATE existing row ke sirf listed columns badalta hai.

**Q3. INSERT IGNORE kya hai?**
Aisa INSERT jo duplicate keys jaise errors ko warnings mein badalta hai aur un rows ko skip karta hai.

**Q4. Safe updates mode kya hai?**
Ek setting (`sql_safe_updates`) jo key-based WHERE ya LIMIT ke bina UPDATE/DELETE ko block karti hai, error 1175.

**Q5. DELETE vs TRUNCATE?**
DELETE DML hai, WHERE support karta hai, har row log karta hai, rollback ho sakta hai aur AUTO_INCREMENT rakhta hai. TRUNCATE DDL hai, saari rows fast hatata hai, rollback nahi hota aur AUTO_INCREMENT reset karta hai.

**Q6. Ek table se doosri mein rows kaise copy karte ho?**
`INSERT INTO target (cols) SELECT cols FROM source WHERE ...;`

## Quick recap

- INSERT: hamesha columns list karo; speed ke liye multi-row INSERT; `LAST_INSERT_ID()` nayi id deta hai.
- INSERT ... SELECT query results ko table mein copy karta hai.
- Duplicates: INSERT IGNORE skip karta hai, ON DUPLICATE KEY UPDATE update karta hai, REPLACE delete karke reinsert karta hai.
- UPDATE aur DELETE ko WHERE chahiye; pehle SELECT se test karo.
- Safe updates mode (error 1175) missing WHERE se bachata hai.
- Risky changes ko transaction mein rakho taaki ROLLBACK kar sako.
- DELETE DML hai aur id counter rakhta hai; TRUNCATE DDL hai aur use reset karta hai.
