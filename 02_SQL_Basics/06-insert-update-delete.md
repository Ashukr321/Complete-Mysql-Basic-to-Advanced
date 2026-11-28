# INSERT, UPDATE and DELETE

INSERT adds rows, UPDATE changes them and DELETE removes them. Learn every form, including upserts, safe updates mode and DELETE vs TRUNCATE.

## What and why

Back to the school register. Once the register is printed (the table exists), the daily work is:

| Register work | SQL |
|---|---|
| A new student joins: write a new line | INSERT |
| A student changes section: correct the line | UPDATE |
| A student leaves: strike out the line | DELETE |

These three are DML commands. Inside a transaction they can be rolled back, which makes them safer than DDL (see [SQL command types](02-sql-command-types.md)).

Setup used in this page:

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
-- with a column list (recommended)
INSERT INTO products (name, price, stock) VALUES ('Pen', 10.00, 100);

-- without a column list: values for every column, in table order
INSERT INTO products VALUES (NULL, 'Pencil', 5.00, 200);
```

`NULL` (or `DEFAULT`) for an AUTO_INCREMENT column lets MySQL pick the next number. Skipped columns get their DEFAULT, or NULL.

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

> **Tip:** Always write the column list. If someone adds a column later, `INSERT INTO t VALUES (...)` without a list breaks.

### Multi-row

One statement, many rows: much faster than many single inserts (one network round trip, one commit).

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

Copy rows from a query into an existing table.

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

Turns errors such as duplicate keys into warnings and skips the bad rows instead of failing the whole statement.

```sql
INSERT IGNORE INTO products (name, price) VALUES ('Pen', 12.00), ('Stapler', 90.00);
```

| Result |
|---|
| Query OK, 1 row affected, 1 warning. Records: 2  Duplicates: 1  Warnings: 1 |

'Pen' already exists (UNIQUE name), so only 'Stapler' is inserted.

> **Note:** INSERT IGNORE also hides other problems (like truncated values) as warnings. Run `SHOW WARNINGS;` after it.

### ON DUPLICATE KEY UPDATE (upsert)

If the row would violate a PRIMARY KEY or UNIQUE key, update the existing row instead. Perfect for "add to stock" or counters.

```sql
INSERT INTO products (name, price, stock)
VALUES ('Pen', 10.00, 50) AS new
ON DUPLICATE KEY UPDATE stock = products.stock + new.stock;

SELECT name, stock FROM products WHERE name = 'Pen';
```

| name | stock |
|---|---|
| Pen | 150 |

Rows affected: **1** = inserted, **2** = existing row updated, **0** = existing row already had those values.

> **Note:** The row alias syntax (`AS new`, MySQL 8.0.19+) replaces the older `VALUES(stock)` function, which is deprecated since 8.0.20 but still works.

### REPLACE

REPLACE works like INSERT, but if a key conflict happens it **deletes the old row and inserts the new one**.

```sql
REPLACE INTO products (product_id, name, price) VALUES (1, 'Pen', 11.00);
SELECT * FROM products WHERE product_id = 1;
```

| product_id | name | price | stock |
|---|---|---|---|
| 1 | Pen | 11.00 | 0 |

Stock became 0 because the old row was deleted and the new row took the DEFAULT. That is the classic REPLACE trap.

| Statement | On duplicate key | Other columns | Fires triggers |
|---|---|---|---|
| INSERT | Error | - | INSERT |
| INSERT IGNORE | Skip row, warning | Unchanged | none for skipped row |
| ON DUPLICATE KEY UPDATE | Update chosen columns | Unchanged | INSERT or UPDATE |
| REPLACE | Delete old row, insert new | Reset to defaults | DELETE + INSERT |

> **Interview tip:** Prefer ON DUPLICATE KEY UPDATE over REPLACE. REPLACE silently resets columns and can break foreign key children (ON DELETE CASCADE removes them).

## UPDATE

### With WHERE

```sql
UPDATE products
SET price = 12.00
WHERE name = 'Pen';
```

| Result |
|---|
| Query OK, 1 row affected. Rows matched: 1  Changed: 1  Warnings: 0 |

### Multiple columns and expressions

```sql
UPDATE products
SET price = price * 1.10,      -- 10% price rise
    stock = stock - 5
WHERE stock >= 60;

SELECT name, price, stock FROM products WHERE stock >= 55;
```

| name | price | stock |
|---|---|---|
| Pencil | 5.50 | 195 |
| Ruler | 16.50 | 75 |
| Marker | 27.50 | 55 |

You can also use CASE, subqueries and joins:

```sql
UPDATE products
SET stock = CASE WHEN stock = 0 THEN 10 ELSE stock END;

UPDATE employees e
JOIN departments d ON e.dept_id = d.dept_id
SET e.salary = e.salary + 5000
WHERE d.dept_name = 'IT';
```

More on CASE in [CASE expression](../03_Querying_Data/06-case-expression.md).

### Update without WHERE

```sql
UPDATE products SET stock = 0;   -- every row!
```

This is the most dangerous typo in SQL. That is why safe updates mode exists.

### Safe updates mode

With `sql_safe_updates` ON, MySQL refuses UPDATE or DELETE that has no WHERE on a key column and no LIMIT. MySQL Workbench turns it on by default.

```sql
SET SQL_SAFE_UPDATES = 1;
UPDATE products SET stock = 0;
```

| Result |
|---|
| ERROR 1175 (HY000): You are using safe update mode and you tried to update a table without a WHERE that uses a KEY column. |

```sql
UPDATE products SET stock = 0 WHERE product_id = 3;   -- allowed (key column)
SET SQL_SAFE_UPDATES = 0;   -- turn off only when you really mean a full-table change
```

> **Tip:** Before any UPDATE or DELETE, run the same WHERE as a SELECT first: `SELECT * FROM products WHERE stock >= 60;`. If the rows look right, then change SELECT to UPDATE.

## DELETE

### With WHERE

```sql
DELETE FROM products WHERE name = 'Stapler';
```

| Result |
|---|
| Query OK, 1 row affected |

Delete with ORDER BY and LIMIT (for example, the 2 cheapest items):

```sql
DELETE FROM products ORDER BY price LIMIT 2;
```

Delete using a join:

```sql
DELETE e
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_name = 'Closed Branch';
```

### Delete all rows

```sql
DELETE FROM products;
```

All rows go, but the table stays and AUTO_INCREMENT continues from where it was. The next insert continues after the last id used, not from 1.

### Undo with a transaction

```sql
START TRANSACTION;
DELETE FROM products WHERE price < 10;
SELECT COUNT(*) FROM products;   -- check the effect
ROLLBACK;                        -- oops, bring them back
```

Details in [TCL commands](../10_Transactions_and_Concurrency/02-tcl-commands.md).

## DELETE vs TRUNCATE

| Point | DELETE | TRUNCATE |
|---|---|---|
| Command type | DML | DDL |
| WHERE | Allowed | Not allowed (always all rows) |
| How | Row by row, each logged | Drops and recreates the table storage |
| Speed on millions of rows | Slow | Very fast |
| Rollback | Yes, inside a transaction | No (implicit commit) |
| AUTO_INCREMENT | Not reset | Reset to 1 |
| Triggers | ON DELETE triggers fire | Do not fire |
| Rows affected reported | Actual count | 0 |
| Referenced by a foreign key | Works if no child rows point to deleted rows | Fails |

```sql
TRUNCATE TABLE low_stock;
```

| Result |
|---|
| Query OK, 0 rows affected |

The full three-way comparison with DROP is in [Table operations](05-table-operations.md).

## Common mistakes

- UPDATE or DELETE without WHERE, wiping the whole table.
- Using REPLACE as an upsert and losing values in other columns.
- `INSERT INTO t VALUES (...)` without a column list, which breaks when the table changes.
- Inserting many rows one by one inside a loop instead of one multi-row INSERT.
- Using INSERT IGNORE and never checking the warnings.
- Comparing with `= NULL` in WHERE (always false); use `IS NULL`. See [NULL handling](../03_Querying_Data/05-null-handling.md).
- Expecting DELETE to reset AUTO_INCREMENT.

## Interview questions

**Q1. How do you insert a row or update it if it already exists?**
`INSERT ... ON DUPLICATE KEY UPDATE`, which needs a PRIMARY KEY or UNIQUE index to detect the duplicate.

**Q2. REPLACE vs ON DUPLICATE KEY UPDATE?**
REPLACE deletes the old row and inserts a new one, resetting unspecified columns and firing delete triggers. ON DUPLICATE KEY UPDATE changes only the listed columns of the existing row.

**Q3. What is INSERT IGNORE?**
An INSERT that converts errors like duplicate keys into warnings and skips those rows.

**Q4. What is safe updates mode?**
A setting (`sql_safe_updates`) that blocks UPDATE/DELETE without a key-based WHERE or LIMIT, error 1175.

**Q5. DELETE vs TRUNCATE?**
DELETE is DML, supports WHERE, logs each row, can roll back and keeps AUTO_INCREMENT. TRUNCATE is DDL, removes all rows fast, cannot roll back and resets AUTO_INCREMENT.

**Q6. How do you copy rows from one table to another?**
`INSERT INTO target (cols) SELECT cols FROM source WHERE ...;`

## Quick recap

- INSERT: always list columns; use multi-row INSERT for speed; `LAST_INSERT_ID()` gives the new id.
- INSERT ... SELECT copies query results into a table.
- Duplicates: INSERT IGNORE skips, ON DUPLICATE KEY UPDATE updates, REPLACE deletes and reinserts.
- UPDATE and DELETE need a WHERE; test it with SELECT first.
- Safe updates mode (error 1175) protects against missing WHERE.
- Wrap risky changes in a transaction so you can ROLLBACK.
- DELETE is DML and keeps the id counter; TRUNCATE is DDL and resets it.
