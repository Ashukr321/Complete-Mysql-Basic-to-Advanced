# WHERE aur Operators samjho

WHERE conditions ke basis par rows filter karta hai. Comparison, logical (AND, OR, NOT) aur arithmetic operators, unki precedence aur backticks ka use seekho.

## WHERE kya hai aur kyun zaroori hai

Socho ek bank clerk ke paas har account ka ledger hai. Customer bolta hai, "1 lakh se zyada balance wale accounts dikhao". Clerk har account nahi padhta, sirf matching wale. `WHERE` wahi filter hai: sirf wo rows rakhta hai jinke liye condition **TRUE** ho.

```sql
SELECT columns
FROM table
WHERE condition;
```

WHERE `UPDATE` aur `DELETE` ke saath bhi kaam karta hai ([INSERT, UPDATE, DELETE](../02_SQL_Basics/06-insert-update-delete.md) dekho). Wahan bhool gaye to har row badal jayegi.

Hum [SELECT and DISTINCT](01-select-and-distinct.md) wala hi `employees` table use karenge:

| emp_id | name | dept_id | salary | manager_id | hire_date |
|---|---|---|---|---|---|
| 1 | Amit | 10 | 60000 | NULL | 2019-04-01 |
| 2 | Priya | 20 | 75000 | 1 | 2020-07-15 |
| 3 | Rahul | 10 | 50000 | 1 | 2021-01-10 |
| 4 | Sneha | 30 | 90000 | 1 | 2018-11-20 |
| 5 | Vikram | 20 | 45000 | 2 | 2022-03-05 |
| 6 | Neha | NULL | 55000 | 2 | 2023-06-01 |

## Comparison operators

| Operator | Matlab | Example |
|---|---|---|
| `=` | barabar | `dept_id = 10` |
| `<>` ya `!=` | barabar nahi | `dept_id <> 10` |
| `>` / `<` | bada / chhota | `salary > 50000` |
| `>=` / `<=` | bada ya barabar / chhota ya barabar | `salary <= 60000` |
| `<=>` | NULL-safe equal | `manager_id <=> NULL` |

```sql
SELECT name, salary
FROM employees
WHERE salary > 55000;
```

| name | salary |
|---|---|
| Amit | 60000.00 |
| Priya | 75000.00 |
| Sneha | 90000.00 |

### Text aur dates compare karna

Strings aur dates single quotes mein likhe jaate hain. Dates `'YYYY-MM-DD'` format mein.

```sql
-- 2021 ya uske baad join karne wale employees
SELECT name, hire_date
FROM employees
WHERE hire_date >= '2021-01-01';
```

| name | hire_date |
|---|---|
| Rahul | 2021-01-10 |
| Vikram | 2022-03-05 |
| Neha | 2023-06-01 |

> **Note:** Default collation (`utf8mb4_0900_ai_ci`) mein string comparison case-insensitive hota hai: `WHERE name = 'amit'` bhi `Amit` ko match karega.

### `<>` ke saath NULL ka surprise

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id <> 10;
```

| name | dept_id |
|---|---|
| Priya | 20 |
| Sneha | 30 |
| Vikram | 20 |

Neha (dept_id NULL) gayab hai. `NULL <> 10` TRUE nahi, UNKNOWN hota hai, aur WHERE sirf TRUE rows rakhta hai. Use include karne ke liye `IS NULL` lagao. Detail [NULL handling](05-null-handling.md) mein.

## Logical operators: AND, OR, NOT

| Operator | Row kab rakhi jati hai |
|---|---|
| `AND` (`&&`) | **dono** conditions TRUE hon |
| `OR` (`\|\|`) | **kam se kam ek** condition TRUE ho |
| `NOT` (`!`) | condition FALSE ho |

```sql
-- AND: Sales department AND salary 50000 se zyada
SELECT name FROM employees
WHERE dept_id = 20 AND salary > 50000;
```

| name |
|---|
| Priya |

```sql
-- OR: Engineering YA bahut high salary
SELECT name FROM employees
WHERE dept_id = 10 OR salary > 80000;
```

| name |
|---|
| Amit |
| Rahul |
| Sneha |

```sql
-- NOT: department 10 ke bahar sab (NULL phir se exclude)
SELECT name FROM employees
WHERE NOT dept_id = 10;
```

| name |
|---|
| Priya |
| Sneha |
| Vikram |

### NULL ke saath truth table (three-valued logic)

| A | B | A AND B | A OR B |
|---|---|---|---|
| TRUE | NULL | NULL | TRUE |
| FALSE | NULL | FALSE | NULL |
| NULL | NULL | NULL | NULL |

`NOT NULL` bhi NULL hi rehta hai.

## Operator precedence

MySQL operators ko is order mein evaluate karta hai (sabse upar pehle):

| Priority | Operators |
|---|---|
| 1 | `()` parentheses |
| 2 | unary `-`, `!` |
| 3 | `*`, `/`, `DIV`, `%`, `MOD` |
| 4 | `+`, `-` |
| 5 | comparisons `=`, `<>`, `<`, `>`, `IS`, `LIKE`, `IN`, `BETWEEN` |
| 6 | `NOT` |
| 7 | `AND` |
| 8 | `OR` |

**AND, OR se pehle evaluate hota hai.** Ye WHERE ka sabse common bug hai:

```sql
-- Chahte the: (dept 10 ya 20) jinki salary 70000 se zyada
SELECT name FROM employees
WHERE dept_id = 10 OR dept_id = 20 AND salary > 70000;
-- Asal mein aise padha gaya: dept_id = 10 OR (dept_id = 20 AND salary > 70000)
```

| name |
|---|
| Amit |
| Priya |
| Rahul |

```sql
-- Parentheses se fix
SELECT name FROM employees
WHERE (dept_id = 10 OR dept_id = 20) AND salary > 70000;
```

| name |
|---|
| Priya |

> **Tip:** Jab bhi AND aur OR mix karo, parentheses zaroor lagao. Inka koi cost nahi aur saara confusion khatam.

## Arithmetic operators

| Operator | Matlab | `SELECT` | Result |
|---|---|---|---|
| `+` | jodna | `7 + 2` | 9 |
| `-` | ghatana | `7 - 2` | 5 |
| `*` | guna | `7 * 2` | 14 |
| `/` | bhaag (decimal) | `7 / 2` | 3.5000 |
| `DIV` | integer bhaag | `7 DIV 2` | 3 |
| `%` / `MOD` | remainder | `7 % 2` | 1 |

```sql
-- WHERE mein arithmetic: 20% tax ke baad salary 50000 se zyada
SELECT name, salary * 0.8 AS after_tax
FROM employees
WHERE salary * 0.8 > 50000;
```

| name | after_tax |
|---|---|
| Priya | 60000.000 |
| Sneha | 72000.000 |

```sql
-- MOD se even emp_id
SELECT emp_id, name FROM employees WHERE emp_id % 2 = 0;
```

| emp_id | name |
|---|---|
| 2 | Priya |
| 4 | Sneha |
| 6 | Neha |

> **Note:** MySQL mein zero se divide karne par error nahi, NULL milta hai (warning ke saath), jaise `SELECT 10 / 0;` NULL deta hai. NULL ke saath koi bhi arithmetic bhi NULL deta hai.

## Identifiers ke liye backticks

Backticks `` ` `` **identifiers** (table aur column names) ko quote karte hain. Single quotes `'...'` **string values** ke liye hain.

Backticks tab chahiye jab naam reserved word ho ya usme spaces/special characters hon:

```sql
CREATE TABLE `order` (
  `order id` INT,
  `select`   VARCHAR(20)
);

SELECT `order id`, `select`
FROM `order`
WHERE `select` = 'express';
```

| Quote | Kiske liye | Example |
|---|---|---|
| `` `name` `` | identifiers | `` `order` `` |
| `'text'` | string literals | `'Amit'` |
| `"text"` | default mein strings (identifiers sirf `ANSI_QUOTES` mode mein) | `"Amit"` |

> **Tip:** Best practice: naamon mein reserved words aur spaces avoid karo (`orders`, `order_id`), taaki backticks ki zaroorat hi na pade.

## Common mistakes

- AND/OR ko bina parentheses mix karna.
- `WHERE dept_id = NULL` likhna (hamesha UNKNOWN); `IS NULL` use karo.
- Expect karna ki `<>` ya `NOT` NULL rows return karega.
- Column names ke liye single quotes: `WHERE 'name' = 'Amit'` do strings compare karta hai, column nahi.
- WHERE mein indexed column par function lagana (jaise `YEAR(hire_date) = 2021`), isse index use nahi hota; range use karo.

## Interview questions

**Q1. AND aur OR mein kiski precedence zyada hai?**
AND ki. `a OR b AND c` ko `a OR (b AND c)` padha jata hai. Clear rehne ke liye parentheses lagao.

**Q2. `WHERE col <> 5` NULL wali rows kyun nahi deta?**
NULL se comparison UNKNOWN deta hai, aur WHERE sirf TRUE rows rakhta hai.

**Q3. `/` aur `DIV` mein kya fark hai?**
`/` decimal result deta hai (7/2 = 3.5000), `DIV` integer part deta hai (7 DIV 2 = 3).

**Q4. Backticks kab chahiye?**
Jab identifier reserved word ho ya usme spaces/special characters hon, jaise `` `order` `` ya `` `order id` ``.

**Q5. MySQL mein zero se divide karne par kya hota hai?**
NULL return hota hai warning ke saath (strict mode mein INSERT/UPDATE ke andar error aa sakta hai).

## Quick recap

- WHERE wahi rows rakhta hai jinki condition TRUE ho.
- Comparison: `=`, `<>`/`!=`, `<`, `>`, `<=`, `>=`, `<=>`.
- AND ko dono chahiye, OR ko ek, NOT condition ulta karta hai.
- AND, OR se pehle evaluate hota hai: parentheses lagao.
- NULL comparison UNKNOWN deta hai, isliye wo rows filter ho jaati hain.
- Arithmetic: `+ - * /`, integer division ke liye `DIV`, remainder ke liye `%`/`MOD`.
- Backticks identifiers ko quote karte hain; single quotes strings ko.
